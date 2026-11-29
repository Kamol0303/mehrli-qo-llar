import { debugLogger } from '../../lib/debugLogger';
import React, { useEffect, useState, useCallback } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import { api } from '../../lib/api';
import { Profile } from '../../types';
import {
  Users, Search, UserX, CheckCircle, Mail, Phone,
  Clock, AlertTriangle, Eye, ShieldCheck, ShieldOff,
  X, Trash2, MapPin, Calendar, Loader, Download, Pencil, UserPlus
} from 'lucide-react';
import SafeSelect from '../../components/SafeSelect';
import AdminUserEditModal, { type EditableAdminUser } from '../../components/admin/AdminUserEditModal';
import AdminUserCreateModal from '../../components/admin/AdminUserCreateModal';
import { format, type Locale } from 'date-fns';
import { uz, ru, enUS } from 'date-fns/locale';
import { motion, AnimatePresence } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { performanceUtils } from '../../lib/performance';
import { getWorkerCompletion, getEmployerCompletion } from '../../lib/profileCompletion';
import { mediaUrl, avatarFallback } from '../../lib/mediaUrl';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { PersonalInfoCard } from '../../components/profile/PersonalInfoCard';
import { CoreIndicatorsCard } from '../../components/profile/CoreIndicatorsCard';
import { RiskSummaryAiCard } from '../../components/profile/RiskSummaryAiCard';

// Safe date parser
function safeDate(val: any): Date | null {
  if (!val) return null;
  try {
    if (typeof val.toDate === 'function') return val.toDate();
    if (typeof val.seconds === 'number') return new Date(val.seconds * 1000);
    const d = new Date(val);
    return isNaN(d.getTime()) ? null : d;
  } catch { return null; }
}

function formatDate(val: any, locale: Locale): string {
  const d = safeDate(val);
  if (!d) return '-';
  try { return format(d, 'dd MMM yyyy', { locale }); } catch { return '-'; }
}

function Toast({ msg, type, onClose }: { msg: string; type: 'success' | 'error'; onClose: () => void }) {
  useEffect(() => { const id = setTimeout(onClose, 3000); return () => clearTimeout(id); }, [onClose]);
  return (
    <div className={`fixed bottom-6 right-6 z-[200] px-5 py-3 rounded-2xl shadow-xl font-bold text-sm text-white flex items-center gap-2 ${type === 'success' ? 'bg-green-600' : 'bg-red-600'}`}>
      {type === 'success' ? <CheckCircle size={16} /> : <AlertTriangle size={16} />}
      {msg}
    </div>
  );
}

function ConfirmModal({ message, onConfirm, onCancel, loading }: {
  message: string; onConfirm: () => void; onCancel: () => void; loading?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-3xl p-8 shadow-2xl max-w-sm w-full mx-4">
        <p className="text-gray-900 font-bold text-center mb-6">{message}</p>
        <div className="flex gap-3">
          <button onClick={onCancel} disabled={loading} className="flex-1 py-3 rounded-xl border border-gray-200 font-bold text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-50">
            {t('common.cancel')}
          </button>
          <button onClick={onConfirm} disabled={loading} className="flex-1 py-3 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
            {loading && <Loader size={14} className="animate-spin" />}
            {t('common.confirm')}
          </button>
        </div>
      </div>
    </div>
  );
}

function UserModal({ user, onClose, onVerify, onBlock, onUnblock, onDelete, onEdit, actionLoading, canEditPersonalInfo }: {
  user: Profile;
  onClose: () => void;
  onVerify: (u: Profile) => void;
  onBlock: (u: Profile) => void;
  onUnblock: (u: Profile) => void;
  onDelete: (u: Profile) => void;
  onEdit?: (u: Profile) => void;
  actionLoading: boolean;
  canEditPersonalInfo?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'uz' ? uz : i18n.language === 'ru' ? ru : enUS;
  const completion =
    user.role === 'employer' ? getEmployerCompletion(user) : getWorkerCompletion(user);
  const showPersonal = Boolean(canEditPersonalInfo && user.role === 'worker');

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className={`bg-white rounded-3xl shadow-2xl w-full overflow-hidden ${showPersonal ? 'max-w-3xl max-h-[90vh] overflow-y-auto' : 'max-w-md'}`}
      >
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h3 className="text-lg font-black text-gray-900">{t('admin.users.view_details')}</h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
            <X size={20} className="text-gray-500" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {user.coverUrl && (
            <img src={mediaUrl(user.coverUrl)} alt="" className="h-24 w-full rounded-2xl object-cover" />
          )}
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-blue-50 flex items-center justify-center overflow-hidden border border-blue-100">
              <img
                src={mediaUrl(user.photoUrl) || avatarFallback(user.fullName)}
                alt={user.fullName}
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <p className="font-black text-gray-900 text-lg">
                {user.role === 'employer' ? user.companyName || user.fullName : user.fullName}
              </p>
              <span className="inline-block px-3 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700">
                {t(`auth.${user.role}`)}
              </span>
              <p className="mt-1 text-xs text-gray-500">UID: {user.uid}</p>
              <p className="text-xs font-semibold text-emerald-700">{t('admin.users.profile_percent', { percent: completion.percent })}</p>
            </div>
          </div>

          <div className="space-y-3 text-sm">
            {user.email && (
              <div className="flex items-center gap-3 text-gray-600">
                <Mail size={16} className="text-gray-400 shrink-0" />
                <span>{user.email}</span>
              </div>
            )}
            {user.phoneNumber && (
              <div className="flex items-center gap-3 text-gray-600">
                <Phone size={16} className="text-gray-400 shrink-0" />
                <span>{user.phoneNumber}</span>
              </div>
            )}
            {user.region && (
              <div className="flex items-center gap-3 text-gray-600">
                <MapPin size={16} className="text-gray-400 shrink-0" />
                <span>{user.region}{user.district ? `, ${user.district}` : ''}</span>
              </div>
            )}
            {user.createdAt && (
              <div className="flex items-center gap-3 text-gray-600">
                <Calendar size={16} className="text-gray-400 shrink-0" />
                <span>{formatDate(user.createdAt, locale)}</span>
              </div>
            )}
          </div>

          {/* Status badges — live from current user prop */}
          <div className="flex gap-2 flex-wrap">
            <span className={`px-3 py-1 rounded-full text-xs font-bold ${
              user.isBlocked ? 'bg-red-50 text-red-700' :
              user.isVerified ? 'bg-green-50 text-green-700' : 'bg-yellow-50 text-yellow-700'
            }`}>
              {user.isBlocked
                ? t('common.blocked')
                : user.isVerified
                  ? t('admin.users.verified_status')
                  : t('admin.users.pending_status')}
            </span>
            {user.verificationStatus && (
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-gray-50 text-gray-600">
                {t(`verification.status_${user.verificationStatus}_label`, { defaultValue: user.verificationStatus })}
              </span>
            )}
            {(user.skills?.length ?? 0) > 0 && (
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-50 text-slate-600">
                {t('admin.users.skills_count', { count: user.skills?.length })}
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to={window.location.pathname.startsWith('/super-admin')
                ? `/super-admin/messages?with=${user.uid}`
                : `/chat?with=${user.uid}`}
              className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100"
              onClick={onClose}
            >
              {t('admin.users.write_message')}
            </Link>
            <Link
              to={user.role === 'employer' ? `/profile/${user.uid}` : `/worker/${user.uid}`}
              className="rounded-xl border border-gray-200 px-3 py-2 text-xs font-bold text-gray-700 hover:bg-gray-50"
              onClick={onClose}
            >
              {t('admin.users.open_profile')}
            </Link>
          </div>

          {showPersonal && (
            <div className="space-y-5 pt-2">
              <PersonalInfoCard
                userId={user.uid}
                editable
                seedFullName={user.fullName}
                seedPhone={user.phoneNumber}
                seedEmail={user.email}
              />
              <CoreIndicatorsCard
                userId={user.uid}
                value={user.coreIndicators}
                editable
              />
              <RiskSummaryAiCard userId={user.uid} />
            </div>
          )}
        </div>

        <div className="p-6 border-t border-gray-100 space-y-3">
          {canEditPersonalInfo && onEdit && (
            <button
              onClick={() => onEdit(user)}
              disabled={actionLoading}
              className="w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 bg-slate-100 text-slate-900 hover:bg-slate-200 border border-slate-200 transition-colors disabled:opacity-50"
            >
              <Pencil size={16} />
              {t('super_admin.edit_user')}
            </button>
          )}

          {/* Verify / Unverify */}
          {!user.isBlocked && (
            <button
              onClick={() => onVerify(user)}
              disabled={actionLoading}
              className={`w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50 ${
                user.isVerified
                  ? 'bg-yellow-50 text-yellow-700 hover:bg-yellow-100 border border-yellow-200'
                  : 'bg-green-50 text-green-700 hover:bg-green-100 border border-green-200'
              }`}
            >
              {actionLoading ? <Loader size={16} className="animate-spin" /> : <ShieldCheck size={16} />}
              {user.isVerified ? t('admin.users.unverify') : t('admin.users.verify')}
            </button>
          )}

          {/* Block / Unblock */}
          {user.isBlocked ? (
            <button
              onClick={() => onUnblock(user)}
              disabled={actionLoading}
              className="w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 transition-colors disabled:opacity-50"
            >
              {actionLoading ? <Loader size={16} className="animate-spin" /> : <ShieldOff size={16} />}
              {t('admin.users.unblock')}
            </button>
          ) : (
            <button
              onClick={() => onBlock(user)}
              disabled={actionLoading}
              className="w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 bg-orange-50 text-orange-700 hover:bg-orange-100 border border-orange-200 transition-colors disabled:opacity-50"
            >
              {actionLoading ? <Loader size={16} className="animate-spin" /> : <UserX size={16} />}
              {t('admin.users.block')}
            </button>
          )}

          {/* Delete */}
          <button
            onClick={() => onDelete(user)}
            disabled={actionLoading}
            className="w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 bg-red-50 text-red-700 hover:bg-red-100 border border-red-200 transition-colors disabled:opacity-50"
          >
            {actionLoading ? <Loader size={16} className="animate-spin" /> : <Trash2 size={16} />}
            {canEditPersonalInfo ? t('super_admin.delete_user_permanent') : t('common.delete')}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

export default function UsersManagement() {
  const { t, i18n } = useTranslation();
  const { profile: authProfile } = useAuth();
  const canEditPersonalInfo = authProfile?.role === 'super_admin';
  const [users, setUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [verificationFilter, setVerificationFilter] = useState<string>('all');
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const pageSize = 10;

  const [selectedUser, setSelectedUser] = useState<Profile | null>(null);
  const [editingUser, setEditingUser] = useState<EditableAdminUser | null>(null);
  const [creatingPerson, setCreatingPerson] = useState(false);
  const [confirm, setConfirm] = useState<{ message: string; action: () => Promise<void> } | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [exporting, setExporting] = useState(false);

  const showToast = (msg: string, type: 'success' | 'error') => setToast({ msg, type });

  async function handleExport() {
    if (exporting) return;
    setExporting(true);
    try {
      await api.admin.exportUsersXlsx({
        role: roleFilter !== 'all' ? roleFilter : undefined,
        verificationStatus:
          verificationFilter === 'verified'
            ? 'verified'
            : undefined,
        search: search.trim() || undefined,
      });
      showToast(t('admin.users.excel_downloaded'), 'success');
    } catch (error) {
      showToast(error instanceof Error ? error.message : t('admin.users.export_error'), 'error');
    } finally {
      setExporting(false);
    }
  }

  // Keep a ref to current users so applyUserPatch can read it without stale closure
  const usersRef = React.useRef<Profile[]>([]);
  useEffect(() => { usersRef.current = users; }, [users]);

  const locale = i18n.language === 'uz' ? uz : i18n.language === 'ru' ? ru : enUS;

  useEffect(() => { fetchUsers(true); }, [roleFilter, verificationFilter]);

  async function fetchUsers(reset = false) {
    setLoading(true);
    try {
      const nextPage = reset ? 0 : page;
      const params: Record<string, string> = {};
      if (roleFilter !== 'all') params.role = roleFilter;

      let fetched = await api.users.list(params);
      if (verificationFilter === 'verified') fetched = fetched.filter(u => u.isVerified);
      if (verificationFilter === 'unverified') fetched = fetched.filter(u => !u.isVerified);

      const sorted = performanceUtils.sortByCreatedAtDesc(fetched);
      const { items, hasMore: more } = performanceUtils.paginate(sorted, pageSize, nextPage);

      const merged = reset ? items : [...users, ...items];
      setUsers(merged as Profile[]);
      setHasMore(more);
      if (!reset) setPage(nextPage + 1);
      else setPage(1);
    } catch (error) {
      debugLogger.error('Error fetching users:', error);
      if (reset) setUsers([]);
      setHasMore(false);
    } finally {
      setLoading(false);
    }
  }

  /** Apply a patch via API and optimistic local state (no local-only store). */
  const applyUserPatch = useCallback(async (uid: string, patch: Partial<Profile> & Record<string, any>) => {
    const now = new Date().toISOString();
    const patchWithTime = { ...patch, updatedAt: now };

    setUsers(prev => prev.map(u => u.uid === uid ? { ...u, ...patchWithTime } : u));
    setSelectedUser(prev => prev?.uid === uid ? { ...prev, ...patchWithTime } as Profile : prev);

    await api.users.update(uid, patchWithTime as Parameters<typeof api.users.update>[1]);
  }, []);

  async function handleVerify(user: Profile) {
    const newVal = !user.isVerified;
    setActionLoading(true);
    try {
      await applyUserPatch(user.uid, {
        isVerified: newVal,
        verificationStatus: newVal ? 'verified' : 'none',
        status: newVal ? 'active' : (user as any).status,
      });
      showToast(newVal ? t('admin.users.verified_toast') : t('admin.users.unverified_toast'), 'success');
    } catch {
      showToast(t('errors.unexpected'), 'error');
    } finally {
      setActionLoading(false);
      setConfirm(null);
    }
  }

  async function handleBlock(user: Profile) {
    setActionLoading(true);
    try {
      await applyUserPatch(user.uid, {
        isBlocked: true,
        status: 'blocked',
        blockedAt: new Date().toISOString(),
      });
      showToast(t('admin.users.blocked_toast'), 'success');
    } catch {
      showToast(t('errors.unexpected'), 'error');
    } finally {
      setActionLoading(false);
      setConfirm(null);
    }
  }

  async function handleUnblock(user: Profile) {
    setActionLoading(true);
    try {
      await applyUserPatch(user.uid, {
        isBlocked: false,
        status: 'active',
        unblockedAt: new Date().toISOString(),
      });
      showToast(t('admin.users.unblocked_toast'), 'success');
    } catch {
      showToast(t('errors.unexpected'), 'error');
    } finally {
      setActionLoading(false);
      setConfirm(null);
    }
  }

  async function handleDelete(user: Profile) {
    setActionLoading(true);
    try {
      if (canEditPersonalInfo) {
        await api.adminYandex.deleteUser(user.uid);
      } else {
        await applyUserPatch(user.uid, { status: 'deleted', isBlocked: true });
      }
      setUsers(prev => prev.filter(u => u.uid !== user.uid));
      setSelectedUser(null);
      showToast(canEditPersonalInfo ? t('super_admin.user_deleted') : t('admin.users.deleted_toast'), 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : t('errors.unexpected'), 'error');
    } finally {
      setActionLoading(false);
      setConfirm(null);
    }
  }

  const filteredUsers = users
    .filter(u => u && u.uid)
    .filter(u =>
      !search ||
      u.fullName?.toLowerCase().includes(search.toLowerCase()) ||
      u.email?.toLowerCase().includes(search.toLowerCase()) ||
      u.phoneNumber?.includes(search)
    );

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-black text-gray-900 tracking-tight">{t('admin.users.title')}</h1>
            <p className="text-gray-600 text-sm mt-1">{t('admin.users.subtitle')}</p>
          </div>
          {canEditPersonalInfo && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setCreatingPerson(true)}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#1a7c78] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#146460]"
              >
                <UserPlus size={16} />
                {t('super_admin.add_person')}
              </button>
              <button
                onClick={handleExport}
                disabled={exporting}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
              >
                {exporting ? <Loader size={16} className="animate-spin" /> : <Download size={16} />}
                {t('admin.users.export_excel')}
              </button>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-4 space-y-4">
          <div className="flex items-center gap-3 px-4 py-3 bg-gray-50 rounded-xl">
            <Search size={18} className="text-gray-400" />
            <input
              type="text"
              placeholder={t('admin.users.search_placeholder')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1 bg-transparent outline-none text-gray-900 placeholder-gray-400"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <SafeSelect
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl outline-none text-sm font-medium"
            >
              <option value="all">{t('admin.users.all')}</option>
              <option value="worker">{t('auth.worker')}</option>
              <option value="employer">{t('auth.employer')}</option>
              <option value="admin">{t('auth.admin')}</option>
              <option value="super_admin">{t('auth.super_admin')}</option>
            </SafeSelect>
            <SafeSelect
              value={verificationFilter}
              onChange={(e) => setVerificationFilter(e.target.value)}
              className="px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl outline-none text-sm font-medium"
            >
              <option value="all">{t('admin.users.all')}</option>
              <option value="verified">{t('admin.users.verified')}</option>
              <option value="unverified">{t('admin.users.unverified')}</option>
            </SafeSelect>
          </div>
        </div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
          {loading && filteredUsers.length === 0 ? (
            <div className="flex items-center justify-center h-64">
              <Clock className="w-10 h-10 text-gray-400 animate-spin" />
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="flex items-center justify-center h-64">
              <div className="text-center">
                <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500 font-medium">{t('admin.users.not_found')}</p>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-4 text-left font-bold text-gray-700">{t('admin.users.table.user')}</th>
                    <th className="px-6 py-4 text-left font-bold text-gray-700">{t('admin.users.table.role_region')}</th>
                    <th className="px-6 py-4 text-left font-bold text-gray-700">{t('admin.users.table.contact')}</th>
                    <th className="px-6 py-4 text-left font-bold text-gray-700">{t('admin.users.table.status')}</th>
                    <th className="px-6 py-4 text-left font-bold text-gray-700">{t('admin.users.table.date')}</th>
                    <th className="px-6 py-4 text-right font-bold text-gray-700">{t('admin.users.table.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  <AnimatePresence>
                    {filteredUsers.map((user) => (
                      <motion.tr
                        key={user.uid}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="border-b border-gray-100 hover:bg-gray-50 transition-colors"
                      >
                        <td className="px-6 py-4">
                          <div>
                            <p className="font-semibold text-gray-900">{user.fullName}</p>
                            <p className="text-xs text-gray-500">{user.region}</p>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700">
                            {t(`auth.${user.role}`)}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="space-y-1 text-xs">
                            {user.email && <div className="flex items-center gap-2 text-gray-600"><Mail size={14} />{user.email}</div>}
                            {user.phoneNumber && <div className="flex items-center gap-2 text-gray-600"><Phone size={14} />{user.phoneNumber}</div>}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold ${
                            user.isBlocked ? 'bg-red-50 text-red-700' :
                            user.isVerified ? 'bg-green-50 text-green-700' : 'bg-yellow-50 text-yellow-700'
                          }`}>
                            {user.isBlocked
                              ? <><UserX size={12} />{t('common.blocked')}</>
                              : user.isVerified
                                ? <><CheckCircle size={12} />{t('admin.users.verified_status')}</>
                                : <><AlertTriangle size={12} />{t('admin.users.pending_status')}</>}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-xs text-gray-600">
                          {formatDate(user.createdAt, locale)}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => setSelectedUser(user)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors"
                          >
                            <Eye size={14} />
                            {t('admin.users.view_details')}
                          </button>
                        </td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
          )}
          {hasMore ? (
            <div className="p-4 border-t border-gray-200 flex justify-center">
              <button
                onClick={() => fetchUsers(false)}
                disabled={loading}
                className="px-6 py-2 bg-blue-500 text-white rounded-xl font-semibold hover:bg-blue-600 transition-colors disabled:opacity-50"
              >
                {loading ? t('common.loading') : t('common.view')}
              </button>
            </div>
          ) : users.length > 0 ? (
            <div className="p-4 border-t border-gray-200 flex justify-center">
              <button
                onClick={() => showToast(t('admin.users.all_shown_toast'), 'success')}
                className="px-6 py-2 bg-gray-100 text-gray-500 rounded-xl font-semibold hover:bg-gray-200 transition-colors"
              >
                {t('common.view')}
              </button>
            </div>
          ) : null}
        </motion.div>
      </div>

      {/* User detail modal */}
      <AnimatePresence>
        {selectedUser && (
          <UserModal
            user={selectedUser}
            onClose={() => setSelectedUser(null)}
            actionLoading={actionLoading}
            canEditPersonalInfo={canEditPersonalInfo}
            onEdit={(u) =>
              setEditingUser({
                uid: u.uid,
                fullName: u.fullName,
                email: u.email,
                phoneNumber: u.phoneNumber,
                role: u.role,
                region: u.region,
                district: u.district,
                profession: u.profession,
                skills: u.skills,
                companyName: u.companyName,
                bio: u.bio,
                isVerified: u.isVerified,
                isBlocked: u.isBlocked,
              })
            }
            onVerify={(u) => setConfirm({
              message: u.isVerified ? t('admin.users.confirm_unverify') : t('admin.users.confirm_verify'),
              action: () => handleVerify(u)
            })}
            onBlock={(u) => setConfirm({
              message: t('admin.users.confirm_block'),
              action: () => handleBlock(u)
            })}
            onUnblock={(u) => setConfirm({
              message: t('super_admin.confirm_unblock_user'),
              action: () => handleUnblock(u)
            })}
            onDelete={(u) => setConfirm({
              message: canEditPersonalInfo
                ? t('super_admin.confirm_delete_user_permanent', { name: u.fullName })
                : t('admin.users.confirm_delete'),
              action: () => handleDelete(u)
            })}
          />
        )}
      </AnimatePresence>

      {editingUser && (
        <AdminUserEditModal
          user={editingUser}
          onClose={() => setEditingUser(null)}
          onSaved={(updated) => {
            setEditingUser(null);
            setSelectedUser((prev) =>
              prev && prev.uid === updated.uid
                ? {
                    ...prev,
                    fullName: updated.fullName,
                    email: updated.email ?? prev.email,
                    phoneNumber: updated.phoneNumber ?? undefined,
                    role: updated.role,
                    region: updated.region ?? prev.region,
                    district: updated.district ?? undefined,
                    profession: updated.profession ?? undefined,
                    skills: updated.skills ?? prev.skills,
                    companyName: updated.companyName ?? undefined,
                    bio: updated.bio ?? undefined,
                    isVerified: Boolean(updated.isVerified),
                    isBlocked: Boolean(updated.isBlocked),
                  }
                : prev,
            );
            showToast(t('super_admin.user_updated'), 'success');
            void fetchUsers(true);
          }}
        />
      )}

      {creatingPerson && (
        <AdminUserCreateModal
          defaultRole="worker"
          onClose={() => setCreatingPerson(false)}
          onCreated={(created) => {
            setCreatingPerson(false);
            showToast(t('super_admin.person_created', { name: created.fullName }), 'success');
            void fetchUsers(true);
          }}
        />
      )}

      {/* Confirm modal */}
      {confirm && (
        <ConfirmModal
          message={confirm.message}
          loading={actionLoading}
          onConfirm={() => confirm.action()}
          onCancel={() => !actionLoading && setConfirm(null)}
        />
      )}

      {toast && <Toast msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </DashboardLayout>
  );
}
