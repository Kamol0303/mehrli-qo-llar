import React, { useEffect, useState } from 'react';
import { Loader2, UserPlus, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { api } from '../../lib/api';
import { SAMARKAND_DISTRICTS } from '../../constants/yandexServices';

interface AdminUserCreateModalProps {
  defaultRole?: 'worker' | 'employer';
  onClose: () => void;
  onCreated: (created: { uid: string; fullName: string; role: 'worker' | 'employer' }) => void;
}

function normalizeUzPhone(input: string): string {
  const digits = (input || '').replace(/\D/g, '');
  if (digits.length === 9) return `+998${digits}`;
  if (digits.startsWith('998') && digits.length === 12) return `+${digits}`;
  const trimmed = (input || '').trim();
  return trimmed.startsWith('+') ? `+${digits}` : trimmed;
}

export default function AdminUserCreateModal({
  defaultRole = 'worker',
  onClose,
  onCreated,
}: AdminUserCreateModalProps) {
  const { t } = useTranslation();
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [role, setRole] = useState<'worker' | 'employer'>(defaultRole);
  const [district, setDistrict] = useState('Samarqand shahar');
  const [profession, setProfession] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isVerified, setIsVerified] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setRole(defaultRole);
  }, [defaultRole]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanName = fullName.trim();
    if (cleanName.length < 2) {
      setError(t('admin_users.err_name'));
      return;
    }

    const normalizedPhone = normalizeUzPhone(phoneNumber);
    if (!/^\+998\d{9}$/.test(normalizedPhone)) {
      setError(t('admin_users.err_phone'));
      return;
    }

    if (password && password.length < 8) {
      setError(t('admin_users.err_password'));
      return;
    }

    setSaving(true);
    try {
      const skillsArray = skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await api.adminYandex.createPerson({
        fullName: cleanName,
        phoneNumber: normalizedPhone,
        role,
        region: 'Samarqand viloyati',
        district: district.trim() || 'Samarqand shahar',
        profession: role === 'worker' ? profession.trim() || null : null,
        companyName: role === 'employer' ? companyName.trim() || null : null,
        skills: role === 'worker' ? skillsArray : [],
        email: email.trim() || null,
        password: password || undefined,
        isVerified,
      });

      const u = res.user as Record<string, unknown>;
      onCreated({
        uid: String(u.uid || ''),
        fullName: String(u.fullName || cleanName),
        role: u.role === 'employer' ? 'employer' : 'worker',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : t('super_admin.error_generic'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[170] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-border bg-card shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1a7c78]/15 text-[#1a7c78]">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-foreground">{t('super_admin.add_person_modal_title')}</h2>
              <p className="text-xs text-muted-foreground">{t('super_admin.add_person_subtitle')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="create-fullName" className="mb-1 block text-xs font-bold text-muted-foreground">
                {t('auth.full_name')} *
              </label>
              <input
                id="create-fullName"
                type="text"
                required
                value={fullName}
                placeholder={t('auth.full_name_placeholder')}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-border bg-background px-3 text-sm font-medium text-foreground"
              />
            </div>

            <div>
              <label htmlFor="create-phone" className="mb-1 block text-xs font-bold text-muted-foreground">
                {t('auth.phone')} *
              </label>
              <input
                id="create-phone"
                type="tel"
                required
                value={phoneNumber}
                placeholder="+998 90 123 45 67"
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-border bg-background px-3 text-sm font-medium tabular-nums text-foreground"
              />
            </div>

            <div>
              <label htmlFor="create-role" className="mb-1 block text-xs font-bold text-muted-foreground">
                {t('super_admin.role_label')}
              </label>
              <select
                id="create-role"
                value={role}
                onChange={(e) => setRole(e.target.value as 'worker' | 'employer')}
                className="w-full min-h-[42px] rounded-xl border border-border bg-background px-3 text-sm font-bold text-foreground"
              >
                <option value="worker">{t('auth.worker')}</option>
                <option value="employer">{t('auth.employer')}</option>
              </select>
            </div>

            <div>
              <label htmlFor="create-district" className="mb-1 block text-xs font-bold text-muted-foreground">
                {t('super_admin.field_district')}
              </label>
              <select
                id="create-district"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-border bg-background px-3 text-sm font-medium text-foreground"
              >
                {SAMARKAND_DISTRICTS.map((d) => (
                  <option key={d.name} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            {role === 'worker' ? (
              <div>
                <label htmlFor="create-profession" className="mb-1 block text-xs font-bold text-muted-foreground">
                  {t('super_admin.field_profession')}
                </label>
                <input
                  id="create-profession"
                  type="text"
                  value={profession}
                  placeholder="Enaga, Uy tozalash, Dala ishlari..."
                  onChange={(e) => setProfession(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-border bg-background px-3 text-sm font-medium text-foreground"
                />
              </div>
            ) : (
              <div>
                <label htmlFor="create-company" className="mb-1 block text-xs font-bold text-muted-foreground">
                  {t('super_admin.field_company')}
                </label>
                <input
                  id="create-company"
                  type="text"
                  value={companyName}
                  placeholder={t('common.optional')}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-border bg-background px-3 text-sm font-medium text-foreground"
                />
              </div>
            )}

            <div>
              <label htmlFor="create-email" className="mb-1 block text-xs font-bold text-muted-foreground">
                {t('auth.email')} ({t('common.optional_label')})
              </label>
              <input
                id="create-email"
                type="email"
                value={email}
                placeholder="email@example.uz"
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-border bg-background px-3 text-sm font-medium text-foreground"
              />
            </div>
          </div>

          {role === 'worker' && (
            <div>
              <label htmlFor="create-skills" className="mb-1 block text-xs font-bold text-muted-foreground">
                {t('super_admin.field_skills_hint')}
              </label>
              <input
                id="create-skills"
                type="text"
                value={skillsText}
                placeholder="house_cleaning, childcare, dala_ishlari"
                onChange={(e) => setSkillsText(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-border bg-background px-3 text-sm font-medium text-foreground"
              />
            </div>
          )}

          <div>
            <label htmlFor="create-password" className="mb-1 block text-xs font-bold text-muted-foreground">
              {t('super_admin.field_password_optional')}
            </label>
            <input
              id="create-password"
              type="text"
              value={password}
              placeholder={t('admin_users.ph_password')}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              className="w-full min-h-[42px] rounded-xl border border-border bg-background px-3 text-sm font-medium text-foreground"
            />
          </div>

          <div className="flex flex-wrap items-center gap-5 rounded-xl border border-border bg-background p-3.5">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={isVerified}
                onChange={(e) => setIsVerified(e.target.checked)}
                className="h-4 w-4 accent-[#1a7c78]"
              />
              {t('super_admin.field_verified')}
            </label>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] rounded-xl border border-border bg-background px-4 text-xs font-bold text-foreground hover:bg-secondary"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#1a7c78] px-5 text-xs font-extrabold text-white hover:bg-[#146460] disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
              {t('super_admin.add_person')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
