import React, { useEffect, useMemo, useState } from 'react';
import {
  Ban,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileSpreadsheet,
  KeyRound,
  Loader2,
  Pencil,
  RefreshCw,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import DashboardLayout from '../../components/DashboardLayout';
import AdminUserEditModal, { type EditableAdminUser } from '../../components/admin/AdminUserEditModal';
import AdminUserCreateModal from '../../components/admin/AdminUserCreateModal';
import { appConfirm } from '../../lib/appDialog';
import { api } from '../../lib/api';
import { formatSom } from '../../constants/yandexServices';

type WorkersApiResponse = Awaited<ReturnType<typeof api.adminYandex.workers>>;
type AdminWorkerRow = WorkersApiResponse['workers'][number];
type SverkaSummary = NonNullable<WorkersApiResponse['sverka']>;

type ListFilter = 'all' | 'contacts' | 'toyloq_women' | 'other';

const PAGE_SIZE = 50;

export default function SuperAdminWorkersPage() {
  const { t, i18n } = useTranslation();
  const [workers, setWorkers] = useState<AdminWorkerRow[]>([]);
  const [sverka, setSverka] = useState<SverkaSummary | null>(null);
  const [showSverka, setShowSverka] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [listFilter, setListFilter] = useState<ListFilter>('all');
  const [neighborhoodFilter, setNeighborhoodFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<EditableAdminUser | null>(null);
  const [creating, setCreating] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.adminYandex.workers();
      setWorkers(res.workers || []);
      setSverka(res.sverka ?? null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const stats = useMemo(() => {
    let contacts = 0;
    let toyloq = 0;
    let activated = 0;
    for (const w of workers) {
      if (w.listSource === 'contacts') contacts += 1;
      else if (w.listSource === 'toyloq_women') toyloq += 1;
      if (w.hasPassword) activated += 1;
    }
    return {
      total: workers.length,
      contacts,
      toyloq,
      activated,
    };
  }, [workers]);

  const neighborhoods = useMemo(() => {
    const set = new Set<string>();
    for (const w of workers) {
      if (listFilter !== 'all') {
        const src = w.listSource || 'other';
        if (listFilter === 'other' && (src === 'contacts' || src === 'toyloq_women')) continue;
        if (listFilter !== 'other' && src !== listFilter) continue;
      }
      if (w.neighborhood) set.add(w.neighborhood);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [workers, listFilter]);

  const filteredWorkers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workers.filter((w) => {
      if (listFilter !== 'all') {
        const src = w.listSource || 'other';
        if (listFilter === 'other') {
          if (src === 'contacts' || src === 'toyloq_women') return false;
        } else if (src !== listFilter) {
          return false;
        }
      }
      if (neighborhoodFilter !== 'all' && (w.neighborhood || '') !== neighborhoodFilter) {
        return false;
      }
      if (!q) return true;
      return (
        w.fullName.toLowerCase().includes(q) ||
        (w.phoneNumber || '').toLowerCase().includes(q) ||
        (w.jshshir || '').toLowerCase().includes(q) ||
        (w.neighborhood || '').toLowerCase().includes(q) ||
        (w.attachedOrg || '').toLowerCase().includes(q) ||
        (w.email || '').toLowerCase().includes(q) ||
        (w.district || '').toLowerCase().includes(q) ||
        w.uid.toLowerCase().includes(q)
      );
    });
  }, [workers, search, listFilter, neighborhoodFilter]);

  useEffect(() => {
    setPage(1);
  }, [search, listFilter, neighborhoodFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredWorkers.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedWorkers = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredWorkers.slice(start, start + PAGE_SIZE);
  }, [filteredWorkers, safePage]);

  const toggleBlock = async (row: AdminWorkerRow) => {
    setBusyId(row.uid);
    try {
      const next = !row.isBlocked;
      await api.adminYandex.setUserBlock(row.uid, next, next ? 'Admin moderation' : undefined);
      setWorkers((prev) => prev.map((w) => (w.uid === row.uid ? { ...w, isBlocked: next } : w)));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (row: AdminWorkerRow) => {
    const ok = await appConfirm(t('super_admin.confirm_delete_user_permanent', { name: row.fullName }));
    if (!ok) return;
    setBusyId(row.uid);
    try {
      await api.adminYandex.deleteUser(row.uid);
      setWorkers((prev) => prev.filter((w) => w.uid !== row.uid));
      setNotice({ type: 'success', text: t('super_admin.user_deleted') });
    } catch (err) {
      setNotice({ type: 'error', text: err instanceof Error ? err.message : t('super_admin.error_generic') });
    } finally {
      setBusyId(null);
    }
  };

  const handleExportExcel = async () => {
    setExportingExcel(true);
    setNotice(null);
    try {
      const { blob, filename, count } = await api.adminYandex.exportWorkersExcel({
        search: search.trim() || undefined,
        lang: i18n.language,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice({
        type: 'success',
        text: t('super_admin.export_workers_success', { count: count || filteredWorkers.length }),
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : t('super_admin.download_error'),
      });
    } finally {
      setExportingExcel(false);
    }
  };

  return (
    <DashboardLayout title={t('super_admin.nav_workers')}>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1a7c78] text-white">
              <Users className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-foreground tracking-tight">{t('super_admin.nav_workers')}</h1>
              <p className="text-xs text-muted-foreground tabular-nums">
                {t('super_admin.workers_showing_count', { shown: filteredWorkers.length, total: workers.length })}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-64 sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('super_admin.search_workers_extended')}
                className="w-full min-h-[40px] rounded-xl border border-border bg-card pl-9 pr-3 text-xs font-medium"
              />
            </div>
            {sverka && sverka.rows.length > 0 && (
              <button
                type="button"
                onClick={() => setShowSverka(true)}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#c6a15b]/60 bg-[#c6a15b]/15 px-3.5 text-xs font-extrabold text-foreground hover:bg-[#c6a15b]/25"
              >
                <ClipboardList className="h-3.5 w-3.5 text-[#102833] dark:text-[#c6a15b]" />
                {t('super_admin.sverka_btn')} ({sverka.totals?.womenCount ?? sverka.rows.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#1a7c78] px-4 text-xs font-extrabold text-white hover:bg-[#146460]"
            >
              <UserPlus className="h-3.5 w-3.5" />
              {t('super_admin.add_person')}
            </button>
            <button
              type="button"
              disabled={exportingExcel || loading || filteredWorkers.length === 0}
              onClick={() => void handleExportExcel()}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-emerald-700 px-4 text-xs font-extrabold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              {exportingExcel ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <FileSpreadsheet className="h-3.5 w-3.5" />
              )}
              {exportingExcel ? t('super_admin.exporting_excel') : t('super_admin.export_workers_excel')}
            </button>
            <button
              type="button"
              onClick={() => void load()}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-border bg-card px-4 text-xs font-bold"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              {t('onboarding.refresh_kyc')}
            </button>
          </div>
        </div>

        {/* Summary KPI cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl border border-border bg-card p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{t('super_admin.kpi_total_workers')}</p>
            <p className="mt-1 text-2xl font-black text-foreground tabular-nums">{stats.total}</p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{t('super_admin.kpi_contacts_list')}</p>
            <p className="mt-1 text-2xl font-black text-[#1a7c78] tabular-nums">{stats.contacts}</p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{t('super_admin.kpi_toyloq_list')}</p>
            <p className="mt-1 text-2xl font-black text-[#102833] dark:text-[#c6a15b] tabular-nums">{stats.toyloq}</p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{t('super_admin.kpi_activated_login')}</p>
            <p className="mt-1 text-2xl font-black text-emerald-600 tabular-nums">{stats.activated}</p>
          </div>
        </div>

        {/* Filter tabs & Neighborhood selector */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-secondary/60 p-1 border border-border">
            {(
              [
                ['all', t('super_admin.filter_all_workers'), stats.total],
                ['contacts', t('super_admin.filter_contacts_list'), stats.contacts],
                ['toyloq_women', t('super_admin.filter_toyloq_list'), stats.toyloq],
                ['other', t('super_admin.filter_other_workers'), Math.max(0, stats.total - stats.contacts - stats.toyloq)],
              ] as Array<[ListFilter, string, number]>
            ).map(([key, label, count]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setListFilter(key);
                  setNeighborhoodFilter('all');
                }}
                className={`min-h-[34px] rounded-lg px-3 text-xs font-bold transition-colors ${
                  listFilter === key
                    ? 'bg-[#102833] text-white shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {label} <span className="ml-1 opacity-75 tabular-nums">({count})</span>
              </button>
            ))}
          </div>

          {neighborhoods.length > 0 && (
            <select
              aria-label={t('super_admin.field_neighborhood')}
              value={neighborhoodFilter}
              onChange={(e) => setNeighborhoodFilter(e.target.value)}
              className="min-h-[38px] max-w-xs rounded-xl border border-border bg-card px-3 text-xs font-bold text-foreground"
            >
              <option value="all">{t('super_admin.all_neighborhoods')} ({neighborhoods.length})</option>
              {neighborhoods.map((mfy) => (
                <option key={mfy} value={mfy}>
                  {mfy}
                </option>
              ))}
            </select>
          )}
        </div>

        {notice && (
          <div
            className={`rounded-2xl border px-4 py-3 text-xs font-bold ${
              notice.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-rose-200 bg-rose-50 text-rose-800'
            }`}
          >
            {notice.text}
          </div>
        )}

        <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-sm">
          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-7 w-7 animate-spin text-[#1a7c78]" />
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-secondary/40 text-[11px] uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">{t('auth.full_name')}</th>
                  <th className="px-4 py-3">{t('super_admin.col_mfy_jshshir')}</th>
                  <th className="px-4 py-3">{t('super_admin.col_attached_org')}</th>
                  <th className="px-4 py-3">{t('super_admin.col_login_status')}</th>
                  <th className="px-4 py-3">KYC / {t('profile.rating')}</th>
                  <th className="px-4 py-3">{t('contract.status')}</th>
                  <th className="px-4 py-3 text-right">{t('super_admin.action_col')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {pagedWorkers.map((w) => (
                  <tr key={w.uid} className="hover:bg-secondary/20">
                    <td className="px-4 py-3">
                      <a
                        href={`/worker/${w.uid}`}
                        className="font-extrabold text-foreground hover:text-[#1a7c78] hover:underline"
                      >
                        {w.fullName}
                      </a>
                      <p className="text-[11px] text-muted-foreground tabular-nums">
                        {w.phoneNumber || '—'} · {w.district || '—'}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-foreground">{w.neighborhood || '—'}</p>
                      <p className="text-[11px] text-muted-foreground font-mono tabular-nums">
                        {w.jshshir ? `JSHSHIR: ${w.jshshir}` : w.listSource === 'contacts' ? t('super_admin.source_contacts_badge') : '—'}
                      </p>
                    </td>
                    <td className="px-4 py-3 max-w-[220px]">
                      <p className="truncate font-semibold text-foreground" title={w.attachedOrg || ''}>
                        {w.attachedOrg || '—'}
                      </p>
                      {w.employmentStatus && (
                        <p className="text-[11px] text-muted-foreground truncate" title={w.employmentStatus}>
                          {w.employmentStatus}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {w.hasPassword ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                          <CheckCircle className="h-3 w-3" />
                          {t('super_admin.login_active_badge')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-2 py-1 text-[11px] font-bold text-amber-700 dark:text-amber-300">
                          <KeyRound className="h-3 w-3" />
                          {t('super_admin.login_pending_badge')}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {w.isVerified ? (
                        <span className="inline-flex items-center gap-1 font-bold text-[#1a7c78]">
                          <ShieldCheck className="h-3.5 w-3.5" /> {t('yandex.verified_badge')}
                        </span>
                      ) : (
                        <span className="text-amber-600 font-bold">{w.verificationStatus}</span>
                      )}
                      <div className="mt-0.5 flex items-center gap-1 text-[11px] font-bold tabular-nums text-muted-foreground">
                        <Star className="h-3 w-3 fill-[#c6a15b] text-[#c6a15b]" />
                        {Number(w.rating || 0).toFixed(1)} · {formatSom(w.totalEarnings || 0, i18n.language)}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`font-bold ${w.isOnline ? 'text-emerald-600' : 'text-muted-foreground'}`}>
                        {w.isOnline ? t('super_admin.online_badge') : t('super_admin.offline_badge')}
                      </span>
                      {w.isBlocked && <span className="ml-2 font-bold text-rose-600">{t('super_admin.blocked_badge')}</span>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setEditing({
                              uid: w.uid,
                              fullName: w.fullName,
                              email: w.email,
                              phoneNumber: w.phoneNumber,
                              role: 'worker',
                              region: w.region,
                              district: w.district,
                              neighborhood: w.neighborhood,
                              jshshir: w.jshshir,
                              employmentStatus: w.employmentStatus,
                              attachedOrg: w.attachedOrg,
                              profession: w.profession,
                              skills: w.skills,
                              bio: w.bio,
                              isVerified: w.isVerified,
                              isBlocked: w.isBlocked,
                            })
                          }
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-border bg-background px-2.5 text-xs font-bold text-foreground hover:bg-secondary"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          {t('super_admin.edit_user')}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === w.uid}
                          onClick={() => void toggleBlock(w)}
                          className={`inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2.5 text-xs font-bold text-white ${
                            w.isBlocked ? 'bg-[#1a7c78]' : 'bg-amber-600'
                          }`}
                        >
                          {w.isBlocked ? <CheckCircle className="h-3.5 w-3.5" /> : <Ban className="h-3.5 w-3.5" />}
                          {w.isBlocked ? t('super_admin.unblock') : t('super_admin.block')}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === w.uid}
                          onClick={() => void handleDelete(w)}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-rose-600 px-2.5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          {t('super_admin.delete_user_permanent')}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {!loading && totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-xs font-bold">
            <span className="text-muted-foreground tabular-nums">
              {t('super_admin.pagination_info', {
                from: (safePage - 1) * PAGE_SIZE + 1,
                to: Math.min(safePage * PAGE_SIZE, filteredWorkers.length),
                total: filteredWorkers.length,
              })}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-border bg-background px-3 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
                {t('auth.back')}
              </button>
              <span className="tabular-nums px-2">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-border bg-background px-3 disabled:opacity-40"
              >
                {t('auth.continue')}
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Toyloq Sverka Modal */}
      {showSverka && sverka && (
        <div className="fixed inset-0 z-[170] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <div className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <div>
                <h2 className="text-lg font-black text-foreground">{t('super_admin.sverka_modal_title')}</h2>
                {sverka.totals && (
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {t('super_admin.sverka_totals_summary', {
                      total: sverka.totals.svodNeedy,
                      women: sverka.totals.womenCount,
                      men: sverka.totals.menCount,
                    })}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowSverka(false)}
                aria-label={t('common.close')}
                className="rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-4 sm:p-6">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-secondary/40 text-[11px] uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2.5">#</th>
                    <th className="px-3 py-2.5">{t('super_admin.field_neighborhood')}</th>
                    <th className="px-3 py-2.5 text-right">{t('super_admin.sverka_svod')}</th>
                    <th className="px-3 py-2.5 text-right">{t('super_admin.sverka_list')}</th>
                    <th className="px-3 py-2.5 text-right">{t('super_admin.sverka_women')}</th>
                    <th className="px-3 py-2.5 text-right">{t('super_admin.sverka_men')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border tabular-nums">
                  {sverka.rows.map((r) => (
                    <tr key={r.index} className="hover:bg-secondary/20">
                      <td className="px-3 py-2 text-muted-foreground">{r.index}</td>
                      <td className="px-3 py-2 font-bold text-foreground">
                        <button
                          type="button"
                          onClick={() => {
                            setListFilter('toyloq_women');
                            setNeighborhoodFilter(r.neighborhood);
                            setShowSverka(false);
                          }}
                          className="hover:text-[#1a7c78] hover:underline text-left"
                        >
                          {r.neighborhood}
                        </button>
                      </td>
                      <td className="px-3 py-2 text-right font-semibold">{r.svodNeedy}</td>
                      <td className="px-3 py-2 text-right font-semibold">{r.listNeedy}</td>
                      <td className="px-3 py-2 text-right font-bold text-[#1a7c78]">{r.womenCount}</td>
                      <td className="px-3 py-2 text-right text-muted-foreground">{r.menCount}</td>
                    </tr>
                  ))}
                </tbody>
                {sverka.totals && (
                  <tfoot className="border-t-2 border-border bg-secondary/40 font-black tabular-nums">
                    <tr>
                      <td className="px-3 py-2.5" colSpan={2}>{t('super_admin.sverka_total_label')}</td>
                      <td className="px-3 py-2.5 text-right">{sverka.totals.svodNeedy}</td>
                      <td className="px-3 py-2.5 text-right">{sverka.totals.listNeedy}</td>
                      <td className="px-3 py-2.5 text-right text-[#1a7c78]">{sverka.totals.womenCount}</td>
                      <td className="px-3 py-2.5 text-right">{sverka.totals.menCount}</td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        </div>
      )}

      {editing && (
        <AdminUserEditModal
          user={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            setNotice({ type: 'success', text: t('super_admin.user_updated') });
            void load();
          }}
        />
      )}

      {creating && (
        <AdminUserCreateModal
          defaultRole="worker"
          onClose={() => setCreating(false)}
          onCreated={(created) => {
            setCreating(false);
            setNotice({ type: 'success', text: t('super_admin.person_created', { name: created.fullName }) });
            void load();
          }}
        />
      )}
    </DashboardLayout>
  );
}
