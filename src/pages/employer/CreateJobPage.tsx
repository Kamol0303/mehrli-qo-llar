import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import DashboardLayout from '../../components/DashboardLayout';
import { useAuth } from '../../hooks/useAuth';
import { jobService } from '../../services/jobService';
import { SERVICE_DIRECTIONS } from '../../constants/categories';
import { REGIONS, DISTRICTS } from '../../constants/locations';
import { getDistrictKey } from '../../lib/utils';
import SafeSelect from '../../components/SafeSelect';
import { Briefcase, ArrowRight, ShieldCheck, Zap } from 'lucide-react';
import { formatSom } from '../../constants/yandexServices';
import { api } from '../../lib/api';

export default function CreateJobPage() {
  const { t, i18n } = useTranslation();
  const { profile } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState<'form' | 'payment'>('form');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    title: '',
    category: '',
    price: '50000',
    region: 'Samarqand viloyati',
    district: '',
    description: '',
  });

  const [selectedPromo, setSelectedPromo] = useState<'top' | 'highlight' | 'banner'>('top');

  const promoOptions = [
    { id: 'top' as const, name: '24 soat TOP', price: 10000, desc: 'E’lonni 24 soat davomida TOP qismga chiqarish va ustuvor ko‘rsatish.' },
    { id: 'highlight' as const, name: 'Hududiy Highlight', price: 20000, desc: 'E’lonni tegishli hududda alohida ajratib ko‘rsatish va ustuvor ko‘rinish.' },
    { id: 'banner' as const, name: 'Banner + Push Notification', price: 30000, desc: 'Banner reklama va hududiy foydalanuvchilarga tezkor Push-xabar yuborish.' },
  ];

  const currentPrice = promoOptions.find(p => p.id === selectedPromo)?.price || 10000;

  const handleNextToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.category || !formData.district) {
      setError(t('common.fill_all_fields') || 'Barcha maydonlarni to‘ldiring');
      return;
    }
    setError(null);
    setStep('payment');
  };

  const handleConfirmAndPay = async () => {
    if (!profile?.uid) return;
    setLoading(true);
    setError(null);
    try {
      const jobId = await jobService.create({
        employerId: profile.uid,
        title: formData.title.trim(),
        category: formData.category,
        price: Number(formData.price) || 0,
        region: formData.region,
        district: formData.district,
        description: formData.description.trim(),
        status: 'open',
        images: [],
      });

      if (!jobId) {
        throw new Error('E’lonni yaratishda xatolik yuz berdi');
      }

      await api.payments.create({
        userId: profile.uid,
        type: 'job_promotion',
        amount: currentPrice,
        promoType: selectedPromo,
        jobId,
      }).catch(() => {/* resilient logging */});

      navigate('/orders-history');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'To‘lovni amalga oshirishda xatolik');
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto py-8 px-4">
        <div className="bg-card border border-border rounded-3xl p-8 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
              <Briefcase size={26} />
            </div>
            <div>
              <h1 className="text-2xl font-black text-foreground">{t('employer.dashboard.post_job')}</h1>
              <p className="text-xs text-muted-foreground">
                {step === 'form' ? '1-bosqich: E’lon ma’lumotlarini kiritish' : '2-bosqich: E’lonni joylashtirish uchun to‘lov'}
              </p>
            </div>
          </div>

          {error && (
            <div className="mb-6 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-600 text-sm font-bold">
              {error}
            </div>
          )}

          {step === 'form' ? (
            <form onSubmit={handleNextToPayment} className="space-y-6">
              <div>
                <label className="block text-xs font-bold text-muted-foreground uppercase mb-2">{t('employer.dashboard.job_title')}</label>
                <input
                  required
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-border bg-background text-foreground text-sm font-medium focus:ring-2 focus:ring-primary outline-none"
                  placeholder="Masalan: Hovli tozalash va yig‘ishtirish"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-muted-foreground uppercase mb-2">{t('common.category')}</label>
                  <SafeSelect
                    required
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-border bg-background text-foreground text-sm font-medium focus:ring-2 focus:ring-primary outline-none"
                  >
                    <option value="">{t('common.select')}...</option>
                    {SERVICE_DIRECTIONS.map((item) => (
                      <option key={item.id} value={item.id}>{t(`jobs.directions.${item.id}`, { defaultValue: item.name })}</option>
                    ))}
                  </SafeSelect>
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted-foreground uppercase mb-2">{t('employer.dashboard.offered_price')} ({t('common.uzs')})</label>
                  <input
                    required
                    type="number"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-border bg-background text-foreground text-sm font-medium focus:ring-2 focus:ring-primary outline-none"
                    placeholder="100000"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-muted-foreground uppercase mb-2">{t('common.region')}</label>
                  <SafeSelect
                    required
                    value={formData.region}
                    onChange={(e) => setFormData({ ...formData, region: e.target.value, district: '' })}
                    className="w-full px-4 py-3 rounded-xl border border-border bg-background text-foreground text-sm font-medium focus:ring-2 focus:ring-primary outline-none"
                  >
                    {REGIONS.map(r => <option key={r} value={r}>{r}</option>)}
                  </SafeSelect>
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted-foreground uppercase mb-2">{t('common.district')}</label>
                  <SafeSelect
                    required
                    value={formData.district}
                    onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-border bg-background text-foreground text-sm font-medium focus:ring-2 focus:ring-primary outline-none"
                  >
                    <option value="">{t('common.select')}...</option>
                    {formData.region && DISTRICTS[getDistrictKey(formData.region)]?.map(d => <option key={d} value={d}>{t(`districts.${getDistrictKey(d)}`, { defaultValue: d })}</option>)}
                  </SafeSelect>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-muted-foreground uppercase mb-2">{t('common.description')}</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={4}
                  className="w-full px-4 py-3 rounded-xl border border-border bg-background text-foreground text-sm font-medium focus:ring-2 focus:ring-primary outline-none resize-none"
                  placeholder="Ish sharoitlari va talablar haqida qisqacha..."
                />
              </div>

              <button
                type="submit"
                className="w-full py-4 rounded-2xl bg-primary text-primary-foreground font-extrabold text-base flex items-center justify-center gap-2 shadow-lg hover:opacity-95 transition-all"
              >
                Keyingi: To‘lov va Tarifni tanlash <ArrowRight size={18} />
              </button>
            </form>
          ) : (
            <div className="space-y-6">
              <div className="rounded-2xl border border-border bg-secondary/30 p-5 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">E’lon nomi:</p>
                <p className="font-black text-foreground text-base">{formData.title}</p>
                <p className="text-xs text-muted-foreground">{formData.region}, {formData.district} • {formatSom(Number(formData.price), i18n.language)}</p>
              </div>

              <div>
                <h3 className="text-sm font-extrabold text-foreground mb-3 flex items-center gap-2">
                  <Zap className="text-amber-500" size={18} /> E’lonni joylashtirish va reklama paketini tanlang:
                </h3>
                <div className="grid grid-cols-1 gap-3">
                  {promoOptions.map((opt) => (
                    <label
                      key={opt.id}
                      className={`flex items-start gap-4 p-4 rounded-2xl border cursor-pointer transition-all ${
                        selectedPromo === opt.id
                          ? 'border-primary bg-primary/5 shadow-sm'
                          : 'border-border bg-card hover:border-primary/50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="promoType"
                        checked={selectedPromo === opt.id}
                        onChange={() => setSelectedPromo(opt.id)}
                        className="mt-1 h-4 w-4 text-primary accent-primary"
                      />
                      <div className="flex-1">
                        <div className="flex justify-between items-center">
                          <span className="font-extrabold text-foreground text-base">{opt.name}</span>
                          <span className="font-black text-primary text-base">{formatSom(opt.price, i18n.language)}</span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">{opt.desc}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-card p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-muted-foreground uppercase">Jami to‘lov summasi:</p>
                  <p className="text-2xl font-black text-foreground">{formatSom(currentPrice, i18n.language)}</p>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#1a7c78] bg-[#1a7c78]/10 px-3 py-1.5 rounded-xl">
                  <ShieldCheck size={16} /> Ish beruvchi to‘lovi
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep('form')}
                  className="px-6 py-4 rounded-2xl border border-border bg-card text-foreground font-bold text-sm"
                >
                  Orqaga
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void handleConfirmAndPay()}
                  className="flex-1 py-4 rounded-2xl bg-primary text-primary-foreground font-extrabold text-base flex items-center justify-center gap-2 shadow-lg disabled:opacity-50"
                >
                  {loading ? 'To‘lov qilinmoqda...' : `To‘lash (${formatSom(currentPrice, i18n.language)}) va E’lonni Berish`}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
