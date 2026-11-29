import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  MapPin,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import DashboardLayout from '../../components/DashboardLayout';
import { api } from '../../lib/api';
import { appConfirm } from '../../lib/appDialog';
import { SAMARKAND_DISTRICTS, YANDEX_SERVICES } from '../../constants/yandexServices';
import type { Brigade, YandexServiceType } from '../../types';

type AdminWorkerRow = Awaited<ReturnType<typeof api.adminYandex.workers>>['workers'][number];

interface BrigadeFormState {
  name: string;
  leaderId: string;
  leaderName: string;
  leaderPhone: string;
  district: string;
  serviceType: YandexServiceType;
  specialtyNote: string;
  memberCount: number;
  isVerified: boolean;
  isActive: boolean;
}

const DEFAULT_FORM: BrigadeFormState = {
  name: '',
  leaderId: '',
  leaderName: '',
  leaderPhone: '+998',
  district: 'Samarqand shahar',
  serviceType: 'house_cleaning',
  specialtyNote: '',
  memberCount: 15,
  isVerified: true,
  isActive: true,
};

export default function SuperAdminBrigadesPage() {
  const { t } = useTranslation();
  const [brigades, setBrigades] = useState<Brigade[]>([]);
  const [workers, setWorkers] = useState<AdminWorkerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [serviceFilter, setServiceFilter] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<BrigadeFormState>(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const showFeedback = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.message === message ? null : prev));
    }, 4000);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [brigRes, workersRes] = await Promise.all([
        api.adminYandex.brigades.list(),
        api.adminYandex.workers(),
      ]);
      setBrigades(brigRes.brigades || []);
      setWorkers((workersRes.workers || []).filter((w) => !w.isBlocked));
    } catch (err) {
      showFeedback('error', err instanceof Error ? err.message : t('super_admin.error_generic'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const filteredBrigades = useMemo(() => {
    const q = search.trim().toLowerCase();
    return brigades.filter((b) => {
      if (serviceFilter && b.serviceType !== serviceFilter) return false;
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        b.leaderName.toLowerCase().includes(q) ||
        (b.leaderPhone || '').toLowerCase().includes(q) ||
        b.district.toLowerCase().includes(q) ||
        (b.specialtyNote || '').toLowerCase().includes(q)
      );
    });
  }, [brigades, search, serviceFilter]);

  const stats = useMemo(() => {
    const active = brigades.filter((b) => b.isActive).length;
    const members = brigades.reduce((sum, b) => sum + (b.memberCount || 0), 0);
    return { total: brigades.length, active, members };
  }, [brigades]);

  const openCreate = () => {
    setEditingId(null);
    setForm(DEFAULT_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (b: Brigade) => {
    setEditingId(b.id);
    setForm({
      name: b.name,
      leaderId: b.leaderId || '',
      leaderName: b.leaderName || '',
      leaderPhone: b.leaderPhone || '',
      district: b.district || 'Samarqand shahar',
      serviceType: b.serviceType || 'other',
      specialtyNote: b.specialtyNote || '',
      memberCount: b.memberCount || 15,
      isVerified: Boolean(b.isVerified),
      isActive: Boolean(b.isActive),
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleLeaderSelect = (leaderId: string) => {
    const w = workers.find((item) => item.uid === leaderId);
    setForm((prev) => ({
      ...prev,
      leaderId,
      leaderName: w ? w.fullName : prev.leaderName,
      leaderPhone: w?.phoneNumber ? w.phoneNumber : prev.leaderPhone,
      district: w?.district ? w.district : prev.district,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (form.name.trim().length < 2) {
      setFormError(t('super_admin.brigade_name'));
      return;
    }
    if (form.leaderName.trim().length < 2) {
      setFormError(t('super_admin.brigade_leader_name'));
      return;
    }

    const cleanPhone = form.leaderPhone.trim();
    const payload = {
      name: form.name.trim(),
      leaderId: form.leaderId || null,
      leaderName: form.leaderName.trim(),
      leaderPhone: cleanPhone === '+998' || cleanPhone === '' ? null : cleanPhone,
      district: form.district,
      serviceType: form.serviceType,
      specialtyNote: form.specialtyNote.trim() || null,
      memberCount: Math.max(2, Math.min(100, Math.round(Number(form.memberCount) || 15))),
      isVerified: form.isVerified,
      isActive: form.isActive,
    };

    setSaving(true);
    try {
      if (editingId) {
        const res = await api.adminYandex.brigades.update(editingId, payload);
        setBrigades((prev) => prev.map((item) => (item.id === editingId ? res.brigade : item)));
        showFeedback('success', t('super_admin.brigade_updated'));
      } else {
        const res = await api.adminYandex.brigades.create(payload);
        setBrigades((prev) => [res.brigade, ...prev]);
        showFeedback('success', t('super_admin.brigade_created'));
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : t('super_admin.error_generic'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (b: Brigade) => {
    setBusyId(b.id);
    try {
      const res = await api.adminYandex.brigades.update(b.id, { isActive: !b.isActive });
      setBrigades((prev) => prev.map((item) => (item.id === b.id ? res.brigade : item)));
      showFeedback('success', t('super_admin.brigade_updated'));
    } catch (err) {
      showFeedback('error', err instanceof Error ? err.message : t('super_admin.error_generic'));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (b: Brigade) => {
    const ok = await appConfirm(t('super_admin.confirm_delete_brigade', { name: b.name }));
    if (!ok) return;
    setBusyId(b.id);
    try {
      await api.adminYandex.brigades.remove(b.id);
      setBrigades((prev) => prev.filter((item) => item.id !== b.id));
      showFeedback('success', t('super_admin.brigade_deleted'));
    } catch (err) {
      showFeedback('error', err instanceof Error ? err.message : t('super_admin.error_generic'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardLayout title={t('super_admin.brigades_title')}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#102833] text-white">
              <Users className="h-6 w-6 text-[#c6a15b]" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-foreground tracking-tight">
                {t('super_admin.brigades_title')}
              </h1>
              <p className="text-xs text-muted-foreground">{t('super_admin.brigades_subtitle')}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#1a7c78] px-4 text-xs font-extrabold text-white hover:bg-[#146460]"
            >
              <Plus className="h-4 w-4" />
              {t('super_admin.add_brigade')}
            </button>
            <button
              type="button"
              onClick={() => void loadData()}
              disabled={loading}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-border bg-background px-4 text-xs font-bold text-foreground hover:bg-secondary"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              {t('onboarding.refresh_kyc')}
            </button>
          </div>
        </div>

        {feedback && (
          <div
            role="status"
            className={`rounded-2xl border px-4 py-3 text-xs font-bold ${
              feedback.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-rose-200 bg-rose-50 text-rose-800'
            }`}
          >
            {feedback.message}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="rounded-2xl border border-border border-l-4 border-l-[#102833] bg-card p-4">
            <p className="text-xs font-bold text-muted-foreground">{t('super_admin.total_brigades')}</p>
            <p className="mt-1 text-2xl font-black text-foreground tabular-nums">{stats.total}</p>
          </div>
          <div className="rounded-2xl border border-border border-l-4 border-l-[#1a7c78] bg-card p-4">
            <p className="text-xs font-bold text-muted-foreground">{t('super_admin.active_brigades')}</p>
            <p className="mt-1 text-2xl font-black text-foreground tabular-nums">{stats.active}</p>
          </div>
          <div className="rounded-2xl border border-border border-l-4 border-l-[#c6a15b] bg-card p-4">
            <p className="text-xs font-bold text-muted-foreground">{t('super_admin.total_brigade_members')}</p>
            <p className="mt-1 text-2xl font-black text-foreground tabular-nums">{stats.members}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card p-4">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('super_admin.search_orders_workers')}
              className="w-full min-h-[40px] rounded-xl border border-border bg-background pl-9 pr-3 text-xs font-medium"
            />
          </div>
          <select
            aria-label={t('yandex.select_service')}
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            className="min-h-[40px] rounded-xl border border-border bg-background px-3 text-xs font-bold"
          >
            <option value="">{t('common.all')}</option>
            {YANDEX_SERVICES.map((svc) => (
              <option key={svc.id} value={svc.id}>
                {t(svc.labelKey)}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-7 w-7 animate-spin text-[#1a7c78]" />
          </div>
        ) : filteredBrigades.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center text-xs font-semibold text-muted-foreground">
            {t('super_admin.no_brigades')}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredBrigades.map((b) => (
              <div
                key={b.id}
                className={`rounded-2xl border border-border border-l-4 ${
                  b.isActive ? 'border-l-[#1a7c78]' : 'border-l-slate-400 opacity-80'
                } bg-card p-5 shadow-sm flex flex-col justify-between gap-4`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-black text-foreground">{b.name}</h2>
                        {b.isVerified && <ShieldCheck className="h-4 w-4 text-[#1a7c78] shrink-0" />}
                      </div>
                      <p className="text-xs font-bold text-[#1a7c78] mt-0.5">
                        {t(`services.${b.serviceType}`)}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-xl bg-[#102833] px-3 py-1 text-xs font-extrabold text-white tabular-nums">
                      {t('yandex.brigade_workers_short', { count: b.memberCount })}
                    </span>
                  </div>

                  {b.specialtyNote && (
                    <p className="text-xs text-muted-foreground leading-relaxed">{b.specialtyNote}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                      <User className="h-3.5 w-3.5 text-[#1a7c78]" />
                      {b.leaderName}
                    </span>
                    {b.leaderPhone && (
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Phone className="h-3.5 w-3.5 text-[#1a7c78]" />
                        {b.leaderPhone}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-[#c6a15b]" />
                      {b.district}
                    </span>
                    <span className="inline-flex items-center gap-1 font-bold text-foreground tabular-nums">
                      <Star className="h-3.5 w-3.5 fill-[#c6a15b] text-[#c6a15b]" />
                      {b.rating.toFixed(1)} · {t('yandex.brigade_completed_jobs', { count: b.completedOrders })}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                  <button
                    type="button"
                    disabled={busyId === b.id}
                    onClick={() => void handleToggleActive(b)}
                    className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors ${
                      b.isActive
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-secondary text-muted-foreground border border-border'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {b.isActive ? t('super_admin.sub_status_active') : t('super_admin.brigade_inactive')}
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(b)}
                      aria-label={`${t('super_admin.edit_user')} ${b.name}`}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-border bg-background px-3 text-xs font-bold text-foreground hover:bg-secondary"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      {t('super_admin.edit_user')}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === b.id}
                      onClick={() => void handleDelete(b)}
                      aria-label={`${t('super_admin.delete_user_permanent')} ${b.name}`}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-rose-600 px-3 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {t('common.delete')}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl border border-border bg-card p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="text-lg font-black text-foreground">
                {editingId ? t('super_admin.edit_brigade') : t('super_admin.add_brigade')}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label={t('common.close')}
                className="rounded-xl p-2 hover:bg-secondary"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div role="alert" className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
                {formError}
              </div>
            )}

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
              <div>
                <label htmlFor="brigade-name" className="block text-xs font-bold text-foreground mb-1">
                  {t('super_admin.brigade_name')}
                </label>
                <input
                  id="brigade-name"
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder={t('super_admin.brigade_name_placeholder')}
                  className="w-full min-h-[42px] rounded-xl border border-border bg-background px-3 text-xs font-medium"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="brigade-service" className="block text-xs font-bold text-foreground mb-1">
                    {t('yandex.select_service')}
                  </label>
                  <select
                    id="brigade-service"
                    value={form.serviceType}
                    onChange={(e) => setForm((p) => ({ ...p, serviceType: e.target.value as YandexServiceType }))}
                    className="w-full min-h-[42px] rounded-xl border border-border bg-background px-3 text-xs font-bold"
                  >
                    {YANDEX_SERVICES.map((svc) => (
                      <option key={svc.id} value={svc.id}>
                        {t(svc.labelKey)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="brigade-district" className="block text-xs font-bold text-foreground mb-1">
                    {t('super_admin.field_district')}
                  </label>
                  <select
                    id="brigade-district"
                    value={form.district}
                    onChange={(e) => setForm((p) => ({ ...p, district: e.target.value }))}
                    className="w-full min-h-[42px] rounded-xl border border-border bg-background px-3 text-xs font-bold"
                  >
                    {SAMARKAND_DISTRICTS.map((d) => (
                      <option key={d.name} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="brigade-count" className="block text-xs font-bold text-foreground mb-1">
                  {t('super_admin.brigade_member_count')}
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {[10, 15, 20, 25].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, memberCount: preset }))}
                      className={`min-h-[38px] px-3 rounded-xl border text-xs font-extrabold tabular-nums ${
                        form.memberCount === preset
                          ? 'border-[#102833] bg-[#102833] text-white'
                          : 'border-border bg-secondary/40 text-foreground'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                  <input
                    id="brigade-count"
                    type="number"
                    min={2}
                    max={100}
                    required
                    value={form.memberCount}
                    onChange={(e) => setForm((p) => ({ ...p, memberCount: Number(e.target.value) }))}
                    className="w-24 min-h-[38px] rounded-xl border border-border bg-background px-3 text-xs font-bold tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="brigade-leader-id" className="block text-xs font-bold text-foreground mb-1">
                  {t('super_admin.brigade_leader_account')}
                </label>
                <select
                  id="brigade-leader-id"
                  value={form.leaderId}
                  onChange={(e) => handleLeaderSelect(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-border bg-background px-3 text-xs font-bold"
                >
                  <option value="">{t('super_admin.brigade_leader_manual')}</option>
                  {workers.map((w) => (
                    <option key={w.uid} value={w.uid}>
                      {w.fullName} {w.phoneNumber ? `(${w.phoneNumber})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="brigade-leader-name" className="block text-xs font-bold text-foreground mb-1">
                    {t('super_admin.brigade_leader_name')}
                  </label>
                  <input
                    id="brigade-leader-name"
                    type="text"
                    required
                    value={form.leaderName}
                    onChange={(e) => setForm((p) => ({ ...p, leaderName: e.target.value }))}
                    className="w-full min-h-[42px] rounded-xl border border-border bg-background px-3 text-xs font-medium"
                  />
                </div>
                <div>
                  <label htmlFor="brigade-leader-phone" className="block text-xs font-bold text-foreground mb-1">
                    {t('super_admin.brigade_leader_phone')}
                  </label>
                  <input
                    id="brigade-leader-phone"
                    type="tel"
                    value={form.leaderPhone}
                    onChange={(e) => setForm((p) => ({ ...p, leaderPhone: e.target.value }))}
                    placeholder="+998901234567"
                    className="w-full min-h-[42px] rounded-xl border border-border bg-background px-3 text-xs font-medium tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="brigade-specialty" className="block text-xs font-bold text-foreground mb-1">
                  {t('super_admin.brigade_specialty')}
                </label>
                <textarea
                  id="brigade-specialty"
                  rows={2}
                  value={form.specialtyNote}
                  onChange={(e) => setForm((p) => ({ ...p, specialtyNote: e.target.value }))}
                  placeholder={t('super_admin.brigade_specialty_placeholder')}
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs font-medium"
                />
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
                    className="h-4 w-4 rounded border-border accent-[#1a7c78]"
                  />
                  {t('super_admin.brigade_active')}
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-bold text-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isVerified}
                    onChange={(e) => setForm((p) => ({ ...p, isVerified: e.target.checked }))}
                    className="h-4 w-4 rounded border-border accent-[#1a7c78]"
                  />
                  {t('super_admin.field_verified')}
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[42px] rounded-xl border border-border px-4 text-xs font-bold"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#1a7c78] px-5 text-xs font-extrabold text-white hover:bg-[#146460] disabled:opacity-50"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {t('super_admin.save_rate')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
