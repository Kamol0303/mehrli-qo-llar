import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  Baby,
  Building2,
  Check,
  CheckCircle2,
  ChevronRight,
  FileText,
  Globe,
  HeartHandshake,
  Home,
  MapPin,
  Menu,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { api } from '../lib/api';
import type { TariffRate, YandexServiceType } from '../types';
import { YANDEX_SERVICES } from '../constants/yandexServices';
import { normalizeLanguageCode } from '../lib/utils';
import UzbekistanNationalMap from '../components/map/UzbekistanNationalMap';
import {
  PORTAL_COPY,
  UZBEKISTAN_MAP_NODES,
  formatLiveImpactSummary,
  getServicePriceRangeLabel,
  type PortalLang,
  type PortalLiveStats,
} from '../lib/portalHomeData';
import civicCenterImg from '../assets/images/uzbekistan_civic_center_1796049180145.jpg';
import womenHubImg from '../assets/images/women_vocational_hub_1796049180711.jpg';

function ServiceCategoryIcon({ name }: { name: string }) {
  const cls = 'w-5 h-5 text-[#146373] shrink-0';
  switch (name) {
    case 'baby':
      return <Baby className={cls} />;
    case 'home':
      return <Home className={cls} />;
    case 'building':
      return <Building2 className={cls} />;
    case 'heart':
      return <HeartHandshake className={cls} />;
    case 'users':
      return <Users className={cls} />;
    default:
      return <Sparkles className={cls} />;
  }
}

function EditorialPhoto({
  src,
  alt,
  caption,
  aspectClass,
}: {
  src: string;
  alt: string;
  caption: string;
  aspectClass: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <figure className="overflow-hidden rounded-xl border border-[#dce4e8] bg-white">
      <div className={`relative w-full overflow-hidden bg-[#eaf0f3] ${aspectClass}`}>
        {!failed ? (
          <img
            src={src}
            alt={alt}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#eaf0f3] p-6 text-center text-[#0d2633]">
            <Building2 className="h-8 w-8 text-[#146373]" />
            <span className="text-xs font-semibold">{alt}</span>
          </div>
        )}
      </div>
      <figcaption className="border-t border-[#e8eef1] bg-white px-4 py-3 text-xs leading-relaxed text-[#475569]">
        {caption}
      </figcaption>
    </figure>
  );
}

export default function GovernmentPortalHomePage() {
  const navigate = useNavigate();
  const { i18n } = useTranslation();
  const { user, profile } = useAuth();
  const lang = normalizeLanguageCode(i18n.resolvedLanguage || i18n.language) as PortalLang;
  const copy = PORTAL_COPY[lang] || PORTAL_COPY.uz;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [largeText, setLargeText] = useState<boolean>(() => {
    try {
      return localStorage.getItem('mq_portal_large_text') === '1';
    } catch {
      return false;
    }
  });
  const [liveStats, setLiveStats] = useState<PortalLiveStats | null>(null);
  const [liveRates, setLiveRates] = useState<TariffRate[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem('mq_portal_large_text', largeText ? '1' : '0');
    } catch {
      /* ignore storage errors */
    }
  }, [largeText]);

  useEffect(() => {
    let active = true;

    api.stats
      .counts()
      .then((res) => {
        if (!active) return;
        setLiveStats({
          workers: Number(res.workers || 0),
          employers: Number(res.employers || 0),
          activeJobs: Number(res.activeJobs || 0),
          activeContracts: Number(res.activeContracts || 0),
          completedContracts: Number(res.completedContracts || 0),
        });
      })
      .catch(() => undefined);

    api.tariffs
      .list()
      .then((res) => {
        if (!active) return;
        setLiveRates(res.rates || []);
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, []);

  const impact = formatLiveImpactSummary(liveStats, lang);
  const primaryAuthTarget = profile ? '/xarita' : '/auth';
  const registerTarget = profile ? '/xarita' : '/auth?mode=register';
  const primaryHeaderLabel = profile ? copy.nav.openMapCta : copy.nav.enterCta;
  const resolveTarget = (target: string) => {
    if (profile) return target;
    if (target === '/xarita' || target.startsWith('/xarita?')) return '/auth';
    return target;
  };

  return (
    <div
      className={`min-h-screen bg-white text-[#0d2633] antialiased selection:bg-[#146373]/15 selection:text-[#0d2633] ${
        largeText ? 'text-[17px]' : 'text-[15px]'
      }`}
    >
      {/* A. Top Information Bar */}
      <div className="bg-[#0d2633] text-white border-b border-white/10 pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 py-2.5 text-xs">
          <div className="flex items-center gap-2 min-w-0 text-slate-200">
            <MapPin className="h-3.5 w-3.5 text-[#c6a15b] shrink-0" aria-hidden="true" />
            <span className="truncate font-medium">{copy.topBar.identity}</span>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <a
              href="#platforma"
              className="hidden sm:inline-block text-slate-200 hover:text-white transition-colors whitespace-nowrap"
            >
              {copy.topBar.aboutLink}
            </a>

            <div className="flex items-center gap-1.5" role="group" aria-label="Language">
              <Globe className="h-3.5 w-3.5 text-slate-300 hidden sm:inline" aria-hidden="true" />
              <label htmlFor="portal-lang-select" className="sr-only">
                Language
              </label>
              <select
                id="portal-lang-select"
                value={lang}
                onChange={(e) => void i18n.changeLanguage(e.target.value)}
                className="bg-transparent text-xs font-semibold text-white outline-none cursor-pointer focus-visible:ring-2 focus-visible:ring-[#c6a15b] rounded px-1 py-0.5"
              >
                <option value="uz" className="bg-[#0d2633] text-white">
                  O‘zbek
                </option>
                <option value="ru" className="bg-[#0d2633] text-white">
                  Русский
                </option>
                <option value="en" className="bg-[#0d2633] text-white">
                  English
                </option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* B. Main Header — strict 3-zone top bar contract */}
      <header className="sticky top-0 z-40 border-b border-[#e2e8f0] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8 h-[72px]">
          {/* Zone 1: Brand lockup */}
          <Link
            to="/"
            className="flex items-center gap-3 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#146373] rounded-lg"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#dce4e8] bg-white p-1 shrink-0">
              <img
                src="/assets/brand/logo.png"
                alt="Mehrli Qöllar"
                referrerPolicy="no-referrer"
                className="h-full w-full object-contain"
              />
            </span>
            <span className="text-lg font-extrabold tracking-tight text-[#0d2633]">
              Mehrli Qo‘llar
            </span>
          </Link>

          {/* Zone 2: Single-line primary nav links */}
          <nav
            aria-label="Asosiy navigatsiya"
            className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#334155]"
          >
            <a
              href="#platforma"
              className="hover:text-[#0d2633] hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors"
            >
              {copy.nav.platform}
            </a>
            <a
              href="#xizmatlar"
              className="hover:text-[#0d2633] hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors"
            >
              {copy.nav.services}
            </a>
            <a
              href="#jarayon"
              className="hover:text-[#0d2633] hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors"
            >
              {copy.nav.process}
            </a>
            <a
              href="#hujjatlar"
              className="hover:text-[#0d2633] hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors"
            >
              {copy.nav.documents}
            </a>
            <a
              href="#xavfsizlik"
              className="hover:text-[#0d2633] hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors"
            >
              {copy.nav.safety}
            </a>
          </nav>

          {/* Zone 3: Accessibility + Single Primary Action (plus mobile menu button) */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setLargeText((v) => !v)}
              aria-pressed={largeText}
              aria-label={copy.topBar.fontScaleLabel}
              title={copy.topBar.fontScaleLabel}
              className={`hidden sm:inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border px-2.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                largeText
                  ? 'border-[#146373] bg-[#146373]/10 text-[#146373]'
                  : 'border-transparent text-[#475569] hover:bg-[#f1f5f9] hover:text-[#0d2633]'
              }`}
            >
              A+
            </button>

            <Link
              to={primaryAuthTarget}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#146373] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0f4f5c] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#146373] focus-visible:ring-offset-2"
            >
              <span>{primaryHeaderLabel}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label={copy.nav.menuLabel}
              className="lg:hidden inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#dce4e8] text-[#0d2633] hover:bg-[#f4f7f8] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Independent mobile navigation drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#e2e8f0] bg-white px-4 py-4 space-y-2">
            <nav className="flex flex-col space-y-1">
              {[
                { href: '#platforma', label: copy.nav.platform },
                { href: '#xizmatlar', label: copy.nav.services },
                { href: '#jarayon', label: copy.nav.process },
                { href: '#hujjatlar', label: copy.nav.documents },
                { href: '#xavfsizlik', label: copy.nav.safety },
              ].map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-semibold text-[#0d2633] hover:bg-[#f4f7f8]"
                >
                  {item.label}
                </a>
              ))}
            </nav>
            <div className="flex items-center justify-between gap-3 border-t border-[#e2e8f0] pt-3">
              <button
                type="button"
                onClick={() => setLargeText((v) => !v)}
                aria-pressed={largeText}
                className="min-h-[44px] rounded-lg border border-[#dce4e8] px-3 text-xs font-bold text-[#0d2633]"
              >
                {copy.topBar.fontScaleLabel} (A+)
              </button>
              <Link
                to={primaryAuthTarget}
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#0d2633] px-4 text-xs font-semibold text-white"
              >
                <span>{primaryHeaderLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        )}
      </header>

      <main>
        {/* C. Hero Section — First Impression */}
        <section className="relative overflow-hidden bg-gradient-to-b from-[#f8fbfc] to-white border-b border-[#e8eef1]">
          {/* Subtle architectural arcs (pure background lines, non-distracting) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 600 600"
            className="pointer-events-none absolute -right-24 -top-16 hidden lg:block h-[560px] w-[560px] text-[#dce7ec]"
            fill="none"
          >
            <circle cx="320" cy="280" r="240" stroke="currentColor" strokeWidth="1" />
            <circle cx="320" cy="280" r="175" stroke="currentColor" strokeWidth="1" />
          </svg>

          <div className="relative mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch gap-10 lg:gap-12">
              {/* Hero Copy */}
              <div className="lg:col-span-6 flex flex-col justify-center">
                <div className="flex items-center gap-3 mb-5">
                  <span className="h-[2px] w-7 bg-[#c6a15b] shrink-0" aria-hidden="true" />
                  <p className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.14em] text-[#475569]">
                    {copy.hero.eyebrow}
                  </p>
                </div>

                <h1 className="text-[clamp(2.2rem,4vw,3.5rem)] font-extrabold leading-[1.08] tracking-tight text-[#0d2633] text-balance max-w-xl">
                  {copy.hero.titleLead}
                  <span className="text-[#146373]">{copy.hero.titleAccent}</span>
                </h1>

                <p className="mt-5 text-base sm:text-[17px] leading-relaxed text-[#475569] max-w-lg">
                  {copy.hero.subtitle}
                </p>

                <div className="mt-8 flex flex-col sm:flex-row sm:items-center gap-3.5">
                  <Link
                    to={primaryAuthTarget}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-lg bg-[#146373] px-6 py-3 text-sm font-semibold text-white hover:bg-[#0f4f5c] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#146373] focus-visible:ring-offset-2"
                  >
                    <span>{copy.hero.primaryCta}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>

                  <Link
                    to={registerTarget}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-[#cbd5e1] bg-white px-6 py-3 text-sm font-semibold text-[#0d2633] hover:bg-[#f8fafc] hover:border-[#94a3b8] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#146373] focus-visible:ring-offset-2"
                  >
                    <span>{copy.hero.secondaryCta}</span>
                    <ArrowRight className="h-4 w-4 text-[#475569]" aria-hidden="true" />
                  </Link>
                </div>

                <div className="mt-6 flex items-center gap-2.5 text-xs text-[#64748b]">
                  <ShieldCheck className="h-4 w-4 text-[#146373] shrink-0" aria-hidden="true" />
                  <span>{copy.hero.trustLine}</span>
                </div>
              </div>

              {/* Hero Visual — Real Google Maps-style Open Map of Uzbekistan with all regions and locations */}
              <div className="lg:col-span-6 flex items-stretch">
                <div className="w-full rounded-2xl border border-[#dce4e8] bg-white p-2.5 sm:p-3 shadow-md flex flex-col justify-between">
                  <div className="relative flex-1 min-h-[380px] sm:min-h-[440px] rounded-xl overflow-hidden">
                    <UzbekistanNationalMap
                      lang={lang}
                      className="absolute inset-0 w-full h-full"
                      onNavigateToAuth={(regionId) => {
                        const target = profile
                          ? (regionId ? `/xarita?region=${encodeURIComponent(regionId)}` : '/xarita')
                          : (regionId ? `/auth?region=${encodeURIComponent(regionId)}` : '/auth');
                        navigate(target);
                      }}
                    />
                  </div>

                  {/* Nationwide Regional Coverage Indicator Strip */}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1">
                    <span className="text-xs font-semibold text-[#475569] flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#146373]" aria-hidden="true" />
                      <span>{copy.hero.mapAllActiveLabel}</span>
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-[#334155]">
                      {copy.hero.coverageStripRegions.map((reg) => (
                        <span key={reg} className="rounded-md bg-[#f1f5f9] px-2 py-0.5 text-[#334155]">
                          ✓ {reg}
                        </span>
                      ))}
                      <span className="rounded-md bg-[#0d2633] px-2 py-0.5 text-white font-bold text-[10px]">
                        {copy.hero.coverageStripMore}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* F. Institutional Trust & Real Live Statistics Strip */}
        <section
          aria-label="Platforma körsatkiçlari"
          className="bg-[#0d2633] text-white border-b border-white/10"
        >
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 py-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0 lg:divide-x lg:divide-white/15">
              <div className="lg:pr-6">
                <p className="text-xl font-extrabold tabular-nums text-white">
                  {impact.ready ? `${impact.workersDisplay} / ${impact.ordersDisplay}` : '—'}
                </p>
                <p className="mt-1 text-xs font-semibold text-slate-200">{copy.trustStrip.col1Label}</p>
                <p className="mt-0.5 text-xs text-slate-400">{copy.trustStrip.col1Sub}</p>
              </div>

              <div className="lg:px-6 flex items-start gap-3">
                <ShieldCheck className="h-5 w-5 text-[#c6a15b] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-sm font-bold text-white leading-snug">
                    {copy.trustStrip.col2Title}
                  </p>
                  <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                    {copy.trustStrip.col2Sub}
                  </p>
                </div>
              </div>

              <div className="lg:px-6 flex items-start gap-3">
                <HeartHandshake className="h-5 w-5 text-[#8cd3de] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-sm font-bold text-white leading-snug">
                    {copy.trustStrip.col3Title}
                  </p>
                  <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                    {copy.trustStrip.col3Sub}
                  </p>
                </div>
              </div>

              <div className="lg:pl-6 flex items-start gap-3">
                <MapPin className="h-5 w-5 text-[#c6a15b] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-sm font-bold text-white leading-snug">
                    {copy.trustStrip.col4Title}
                  </p>
                  <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                    {copy.trustStrip.col4Sub}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* D. Main Services — Real 6 Service Categories & Live Market Tariffs */}
        <section id="xizmatlar" className="bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-10">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#146373]">
                  {copy.servicesSection.kicker}
                </p>
                <h2 className="mt-2 text-[clamp(1.75rem,3vw,2.35rem)] font-extrabold tracking-tight text-[#0d2633]">
                  {copy.servicesSection.title}
                </h2>
              </div>
              <p className="text-sm leading-relaxed text-[#475569] max-w-md">
                {copy.servicesSection.aside}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {YANDEX_SERVICES.map((svc) => {
                const svcText = copy.servicesSection.items[svc.id as YandexServiceType];
                const rateRange = getServicePriceRangeLabel(svc.id as YandexServiceType, liveRates, lang);
                return (
                  <Link
                    key={svc.id}
                    to={profile ? `/xarita?service=${encodeURIComponent(svc.id)}` : `/auth?service=${encodeURIComponent(svc.id)}`}
                    className="group flex flex-col justify-between rounded-xl border border-[#dce4e8] bg-white p-6 hover:border-[#146373] hover:bg-[#f8fbfc] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#146373]"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-4 min-w-0">
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#e6f3f5] text-[#146373]">
                            <ServiceCategoryIcon name={svc.iconName} />
                          </span>
                          <div className="min-w-0">
                            <h3 className="text-base font-bold text-[#0d2633] group-hover:text-[#146373] transition-colors">
                              {svcText.title}
                            </h3>
                            <p className="mt-1 text-xs font-semibold tabular-nums text-[#146373]">
                              {copy.servicesSection.ratePrefix} {rateRange}
                            </p>
                          </div>
                        </div>
                        <ChevronRight
                          className="h-4 w-4 text-[#94a3b8] group-hover:text-[#146373] shrink-0 mt-1 transition-colors"
                          aria-hidden="true"
                        />
                      </div>
                      <p className="mt-4 text-sm leading-relaxed text-[#475569]">{svcText.desc}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* E. Platform Overview & National Context */}
        <section id="platforma" className="bg-[#f4f7f8] border-y border-[#e2e8f0] py-16 sm:py-20">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 space-y-14">
            {/* Editorial Visual Showcase (Uzbekistan civic infrastructure & women's employment hub) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-7">
                <EditorialPhoto
                  src={civicCenterImg}
                  alt={copy.overviewSection.civicCaption}
                  caption={copy.overviewSection.civicCaption}
                  aspectClass="aspect-[16/9]"
                />
              </div>
              <div className="lg:col-span-5">
                <EditorialPhoto
                  src={womenHubImg}
                  alt={copy.overviewSection.hubCaption}
                  caption={copy.overviewSection.hubCaption}
                  aspectClass="aspect-[4/3] lg:h-[calc(100%-58px)] lg:aspect-auto"
                />
              </div>
            </div>

            {/* Process Steps */}
            <div id="jarayon" className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start pt-2">
              <div className="lg:col-span-5">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#146373]">
                  {copy.overviewSection.kicker}
                </p>
                <h2 className="mt-2 text-[clamp(1.75rem,3vw,2.25rem)] font-extrabold tracking-tight text-[#0d2633] text-balance">
                  {copy.overviewSection.title}
                </h2>
                <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#475569]">
                  {copy.overviewSection.body}
                </p>
                <div className="mt-7">
                  <Link
                    to={primaryAuthTarget}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-[#146373] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0f4f5c] transition-colors whitespace-nowrap"
                  >
                    <span>{copy.overviewSection.cta}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-7 space-y-4">
                {copy.overviewSection.steps.map((step) => (
                  <div
                    key={step.num}
                    className="flex items-start gap-4 rounded-xl border border-[#dce4e8] bg-white p-5 sm:p-6"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#dce4e8] bg-[#f8fbfc] text-xs font-extrabold tabular-nums text-[#146373]">
                      {step.num}
                    </span>
                    <div>
                      <h3 className="text-base font-bold text-[#0d2633]">{step.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-[#475569]">{step.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Security & Privacy Band */}
        <section id="xavfsizlik" className="bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <div className="rounded-2xl bg-[#0d2633] px-6 py-10 sm:px-12 sm:py-14 text-white">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                <div className="lg:col-span-6">
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#c6a15b]">
                    {copy.safetySection.kicker}
                  </p>
                  <h2 className="mt-2 text-[clamp(1.75rem,3vw,2.25rem)] font-extrabold tracking-tight text-white text-balance">
                    {copy.safetySection.title}
                  </h2>
                  <p className="mt-4 text-sm sm:text-base leading-relaxed text-slate-300">
                    {copy.safetySection.body}
                  </p>
                </div>

                <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {copy.safetySection.points.map((point) => (
                    <div
                      key={point}
                      className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-4"
                    >
                      <Check className="h-4 w-4 text-[#8cd3de] shrink-0 mt-0.5" aria-hidden="true" />
                      <span className="text-sm font-medium leading-snug text-slate-100">{point}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* H. Documents & Operational Standards */}
        <section id="hujjatlar" className="bg-[#f4f7f8] border-t border-[#e2e8f0] py-16 sm:py-20">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-10">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#146373]">
                  {copy.documentsSection.kicker}
                </p>
                <h2 className="mt-2 text-[clamp(1.65rem,2.8vw,2.2rem)] font-extrabold tracking-tight text-[#0d2633]">
                  {copy.documentsSection.title}
                </h2>
              </div>
              <p className="text-sm leading-relaxed text-[#475569] max-w-md">
                {copy.documentsSection.aside}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {copy.documentsSection.cards.map((doc) => (
                <div
                  key={doc.title}
                  className="flex flex-col justify-between rounded-xl border border-[#dce4e8] bg-white p-6"
                >
                  <div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#e6f3f5] text-[#146373]">
                      <FileText className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="mt-4 text-base font-bold text-[#0d2633]">{doc.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#475569]">{doc.desc}</p>
                  </div>
                  <Link
                    to={resolveTarget(doc.to)}
                    className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#146373] hover:text-[#0f4f5c] transition-colors"
                  >
                    <span>{doc.linkLabel}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* I. Final CTA */}
        <section className="bg-white border-t border-[#e2e8f0] py-12 sm:py-14">
          <div className="mx-auto flex max-w-[1200px] flex-col sm:flex-row sm:items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-[#0d2633]">
                {copy.finalCta.title}
              </h2>
              <p className="mt-1.5 text-sm text-[#475569]">{copy.finalCta.subtitle}</p>
            </div>
            <Link
              to={primaryAuthTarget}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#146373] px-6 py-3 text-sm font-semibold text-white hover:bg-[#0f4f5c] transition-colors whitespace-nowrap shrink-0"
            >
              <span>{copy.finalCta.cta}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      {/* J. Footer */}
      <footer className="bg-[#0d2633] text-white">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 py-12 sm:py-14">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-white/10">
            <div className="md:col-span-5">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white p-1 shrink-0">
                  <img
                    src="/assets/brand/logo.png"
                    alt="Mehrli Qöllar"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-contain"
                  />
                </span>
                <span className="text-lg font-extrabold tracking-tight text-white">
                  Mehrli Qo‘llar
                </span>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-slate-300 max-w-sm">
                {copy.footer.tagline}
              </p>
            </div>

            <div className="md:col-span-3">
              <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-slate-300">
                {copy.footer.colPlatform}
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
                {copy.footer.linksPlatform.map((item) => (
                  <li key={item.href}>
                    <a href={item.href} className="hover:text-white transition-colors">
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-4">
              <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-slate-300">
                {copy.footer.colUsers}
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
                {copy.footer.linksUsers.map((item) => (
                  <li key={item.to + item.label}>
                    <Link to={resolveTarget(item.to)} className="hover:text-white transition-colors">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-400">
            <p>{copy.footer.copyright}</p>
            <p className="max-w-xl sm:text-right">{copy.footer.scopeNote}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
