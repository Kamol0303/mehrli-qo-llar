import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Capacitor } from '@capacitor/core';
import { getCurrentPosition as getDevicePosition } from '../lib/geolocation';
import {
  AlertTriangle,
  Baby,
  Banknote,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  CreditCard,
  FileSignature,
  HeartHandshake,
  Home,
  Loader2,
  LocateFixed,
  MapPin,
  Menu,
  MessageSquare,
  Minimize2,
  Minus,
  Navigation,
  Phone,
  Plus,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  User,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { api } from '../lib/api';
import type {
  Brigade,
  NearbyAnonWorker,
  OrderLifecycleStatus,
  OrderMode,
  TariffRate,
  WorkerLiveStatus,
  WorkerOffer,
  YandexDurationType,
  YandexOrder,
  YandexServiceType,
} from '../types';
import {
  MIN_ORDER_RATE_SOM,
  SAMARKAND_DEFAULT_COORDS,
  SAMARKAND_DISTRICTS,
  YANDEX_DURATIONS,
  YANDEX_SERVICES,
  formatSom,
  getDefaultTariffRate,
  parseCustomRateInput,
} from '../constants/yandexServices';
import YandexGoMap from '../components/map/YandexGoMap';
import YandexDrawer from '../components/YandexDrawer';
import { useRealtimeEvents } from '../hooks/useRealtimeEvents';
import { getDistrictKey } from '../lib/utils';
import { resolveInitialDistrictPreset, resolveInitialServiceParam } from '../lib/portalHomeData';

function ServiceIcon({ name, className = 'w-5 h-5' }: { name: string; className?: string }) {
  switch (name) {
    case 'baby':
      return <Baby className={className} />;
    case 'home':
      return <Home className={className} />;
    case 'building':
      return <Building2 className={className} />;
    case 'heart':
      return <HeartHandshake className={className} />;
    case 'users':
      return <Users className={className} />;
    default:
      return <Sparkles className={className} />;
  }
}

export default function YandexHomePage() {
  const { t, i18n } = useTranslation();
  const { user, profile, refreshProfile, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const searchParams = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const autostart = searchParams.get('autostart') === '1';
  const initialServicePreset = useMemo(
    () => resolveInitialServiceParam(searchParams.get('service')),
    [searchParams],
  );
  const initialDistrictPreset = useMemo(
    () => resolveInitialDistrictPreset(searchParams.get('district')),
    [searchParams],
  );
  const hasExplicitDistrictRef = useRef(Boolean(initialDistrictPreset));

  const isWorker = profile?.role === 'worker';
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  // Map & GPS coordinates
  const [mapCenter, setMapCenter] = useState<[number, number]>(() =>
    initialDistrictPreset ? [initialDistrictPreset.lat, initialDistrictPreset.lng] : SAMARKAND_DEFAULT_COORDS,
  );
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [selectedPin, setSelectedPin] = useState<[number, number]>(() =>
    initialDistrictPreset ? [initialDistrictPreset.lat, initialDistrictPreset.lng] : SAMARKAND_DEFAULT_COORDS,
  );
  const [selectedDistrict, setSelectedDistrict] = useState(() =>
    initialDistrictPreset ? initialDistrictPreset.name : 'Samarqand şahar',
  );
  const [gpsError, setGpsError] = useState(false);

  // Tariffs, Brigades & Nearby obfuscated workers
  const [rates, setRates] = useState<TariffRate[]>([]);
  const [brigades, setBrigades] = useState<Brigade[]>([]);
  const [nearbyWorkers, setNearbyWorkers] = useState<NearbyAnonWorker[]>([]);

  // Employer ordering form
  const [orderMode, setOrderMode] = useState<OrderMode>('single');
  const [workerCount, setWorkerCount] = useState<number>(15);
  const [selectedBrigadeId, setSelectedBrigadeId] = useState<string | null>(null);
  const [serviceType, setServiceType] = useState<YandexServiceType>(() => initialServicePreset ?? 'house_cleaning');
  const [durationType, setDurationType] = useState<YandexDurationType>('half_day');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card_soon'>('cash');
  const [addressText, setAddressText] = useState('');
  const [orderNote, setOrderNote] = useState('');
  const [noteError, setNoteError] = useState('');
  const [customRateInput, setCustomRateInput] = useState('');
  const [rateError, setRateError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [uiError, setUiError] = useState('');
  const [uiToast, setUiToast] = useState('');
  const otherNoteRef = useRef<HTMLTextAreaElement | null>(null);
  const customRateRef = useRef<HTMLInputElement | null>(null);

  // Active order & worker state
  const [activeOrder, setActiveOrder] = useState<YandexOrder | null>(null);
  const [ratingOrder, setRatingOrder] = useState<YandexOrder | null>(null);
  const [workerStatus, setWorkerStatus] = useState<WorkerLiveStatus | null>(null);
  const [activeOffer, setActiveOffer] = useState<WorkerOffer | null>(null);
  const [offerRemainingSec, setOfferRemainingSec] = useState(0);

  // Cancel & Rating & SOS states
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [stars, setStars] = useState(5);
  const [ratingComment, setRatingComment] = useState('');
  const [sosFeedback, setSosFeedback] = useState<string | null>(null);

  // Swipeable / collapsible bottom sheet state
  const [sheetSnap, setSheetSnap] = useState<'collapsed' | 'half' | 'expanded'>('half');
  const [sheetDragY, setSheetDragY] = useState(0);
  const sheetDragRef = useRef<{ startY: number; startSnap: 'collapsed' | 'half' | 'expanded'; pointerId: number } | null>(null);

  const lastOrderRef = useRef<YandexOrder | null>(null);
  lastOrderRef.current = activeOrder;

  const showToast = useCallback((msg: string) => {
    setUiToast(msg);
    window.setTimeout(() => {
      setUiToast((prev) => (prev === msg ? '' : prev));
    }, 3500);
  }, []);

  // Load tariffs and active brigades on mount
  useEffect(() => {
    api.tariffs
      .list()
      .then((res) => setRates(res.rates))
      .catch(() => undefined);
    api.brigades
      .list()
      .then((res) => setBrigades(res.brigades || []))
      .catch(() => undefined);
  }, []);

  const sortedBrigades = useMemo(() => {
    return [...brigades].sort((a, b) => {
      const aMatch = a.serviceType === serviceType ? 0 : a.serviceType === 'other' ? 1 : 2;
      const bMatch = b.serviceType === serviceType ? 0 : b.serviceType === 'other' ? 1 : 2;
      if (aMatch !== bMatch) return aMatch - bMatch;
      return b.rating - a.rating || b.memberCount - a.memberCount;
    });
  }, [brigades, serviceType]);

  const baseUnitPrice = useMemo(() => {
    const found = rates.find((r) => r.serviceType === serviceType && r.durationType === durationType);
    if (found) return Math.max(MIN_ORDER_RATE_SOM, found.rateSom);
    return getDefaultTariffRate(serviceType, durationType);
  }, [rates, serviceType, durationType]);

  const parsedCustomRate = useMemo(() => parseCustomRateInput(customRateInput), [customRateInput]);
  const currentUnitPrice =
    parsedCustomRate.ok && parsedCustomRate.value !== null ? parsedCustomRate.value : baseUnitPrice;

  const safeWorkerCount = Math.max(2, Math.min(100, Math.round(Number(workerCount) || 15)));
  const estimatedTotalPrice = orderMode === 'brigada' ? currentUnitPrice * safeWorkerCount : currentUnitPrice;

  // Locate current GPS position cleanly (shows Prominent Disclosure first)
  const locateMe = useCallback(async () => {
    setGpsError(false);
    try {
      const pos = await getDevicePosition({ highAccuracy: true });
      const next: [number, number] = [pos.latitude, pos.longitude];
      setUserLocation(next);
      setSelectedPin(next);
      setMapCenter(next);
    } catch {
      setGpsError(true);
    }
  }, []);

  useEffect(() => {
    if (initialServicePreset) {
      setServiceType(initialServicePreset);
    }
  }, [initialServicePreset]);

  useEffect(() => {
    if (initialDistrictPreset) {
      const next: [number, number] = [initialDistrictPreset.lat, initialDistrictPreset.lng];
      setSelectedDistrict(initialDistrictPreset.name);
      setSelectedPin(next);
      setMapCenter(next);
    }
  }, [initialDistrictPreset]);

  useEffect(() => {
    if (!hasExplicitDistrictRef.current) {
      void locateMe();
    }
  }, [locateMe]);

  // Load active order & worker status
  const syncOrderAndWorker = useCallback(async () => {
    if (!user) return;
    try {
      const { order } = await api.orders.getActive();
      const prev = lastOrderRef.current;
      if (!order && prev && prev.status !== 'bekor_qilindi' && prev.status !== 'yakunlandi') {
        // Check if previous active order finished so we can prompt mutual rating
        const fresh = await api.orders.get(prev.id).catch(() => null);
        if (fresh?.order && fresh.order.status === 'yakunlandi') {
          const alreadyRated = isWorker ? fresh.order.workerRated : fresh.order.employerRated;
          if (!alreadyRated) {
            setRatingOrder(fresh.order);
          }
        }
      }
      const cleanOrder =
        order && !['muddati_otdi', 'bekor_qilindi', 'yakunlandi'].includes(order.status)
          ? order
          : null;
      setActiveOrder(cleanOrder);

      if (isWorker) {
        const [st, off] = await Promise.all([
          api.workerLive.getStatus().catch(() => null),
          api.workerLive.getActiveOffer().catch(() => ({ offer: null })),
        ]);
        if (st) setWorkerStatus(st);
        setActiveOffer(off.offer);
      }
    } catch {
      /* ignore transient */
    }
  }, [user, isWorker]);

  useEffect(() => {
    void syncOrderAndWorker();
  }, [syncOrderAndWorker]);

  // Load obfuscated pre-accept nearby workers when Employer is idle
  useEffect(() => {
    if (!user || isWorker || activeOrder) {
      setNearbyWorkers([]);
      return;
    }
    let cancelled = false;
    api.map
      .nearbyWorkers({
        lat: selectedPin[0],
        lng: selectedPin[1],
        radiusKm: 15,
        serviceType,
      })
      .then((res) => {
        if (!cancelled) setNearbyWorkers(res.workers);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [user, isWorker, activeOrder, selectedPin, serviceType]);

  // SSE Realtime events + fallback 4s poll
  const { connected: sseConnected } = useRealtimeEvents(Boolean(user), (evt, payload) => {
    if (evt === 'worker_location' && payload.orderId && activeOrder?.id === payload.orderId) {
      const lat = Number(payload.lat);
      const lng = Number(payload.lng);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        setActiveOrder((prev) =>
          prev ? { ...prev, workerLocation: { lat, lng, updatedAt: String(payload.updatedAt || '') } } : prev,
        );
      }
      return;
    }
    if (
      evt === 'offer_received' ||
      evt === 'order_updated' ||
      evt === 'contract_updated' ||
      evt === 'verification_updated'
    ) {
      void syncOrderAndWorker();
      if (evt === 'verification_updated') void refreshProfile();
    }
  });

  useEffect(() => {
    if (!user) return;
    const ms = sseConnected ? 12000 : 4000;
    const id = window.setInterval(() => {
      void syncOrderAndWorker();
    }, ms);
    return () => window.clearInterval(id);
  }, [user, sseConnected, syncOrderAndWorker]);

  // Broadcast live worker coordinates during active accepted order (foreground only; clears on completion)
  useEffect(() => {
    if (!user || !isWorker || !activeOrder) return;
    if (!['qabul_qilindi', 'yolda', 'yetib_keldi', 'jarayonda'].includes(activeOrder.status)) return;

    const pushCurrentCoords = async () => {
      const coords = userLocation || selectedPin;
      if (!coords) return;
      await api.orders.updateLocation(activeOrder.id, { lat: coords[0], lng: coords[1] }).catch(() => undefined);
    };
    void pushCurrentCoords();
    const timer = window.setInterval(() => {
      void pushCurrentCoords();
    }, 6000);
    return () => window.clearInterval(timer);
  }, [user, isWorker, activeOrder?.id, activeOrder?.status, userLocation, selectedPin]);

  // Automatically bring sheet up from collapsed when incoming worker offer or rating arrives
  useEffect(() => {
    if (activeOffer || ratingOrder) {
      setSheetSnap((prev) => (prev === 'collapsed' ? 'half' : prev));
    }
  }, [activeOffer, ratingOrder]);

  // Countdown clock for incoming worker offer (skipped when offer stays open until accepted)
  useEffect(() => {
    if (!activeOffer?.expiresAt || activeOffer.noExpiry || activeOffer.expiresAt.startsWith('9999-')) {
      setOfferRemainingSec(0);
      return;
    }
    const tick = () => {
      const left = Math.max(0, Math.ceil((new Date(activeOffer.expiresAt).getTime() - Date.now()) / 1000));
      setOfferRemainingSec(left);
      if (left <= 0) {
        setActiveOffer(null);
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [activeOffer]);

  // District selector fallback handler
  const handleDistrictSelect = (name: string) => {
    setSelectedDistrict(name);
    const d = SAMARKAND_DISTRICTS.find((x) => x.name === name);
    if (d) {
      const coords: [number, number] = [d.lat, d.lng];
      setSelectedPin(coords);
      setMapCenter(coords);
    }
  };

  // --- EMPLOYER ACTIONS ---
  const handleCreateOrder = async () => {
    if (!user) {
      navigate('/auth?mode=register');
      return;
    }
    const trimmedNote = orderNote.trim();
    if (serviceType === 'other') {
      if (!trimmedNote) {
        const msg = t('yandex.other_service_note_required');
        setNoteError(msg);
        setUiError(msg);
        otherNoteRef.current?.focus();
        return;
      }
      if (trimmedNote.length < 3) {
        const msg = t('yandex.other_service_note_min');
        setNoteError(msg);
        setUiError(msg);
        otherNoteRef.current?.focus();
        return;
      }
    }
    if (!parsedCustomRate.ok) {
      const msg = t(`yandex.${parsedCustomRate.errorKey || 'custom_rate_min_error'}`);
      setRateError(msg);
      setUiError(msg);
      customRateRef.current?.focus();
      return;
    }
    setNoteError('');
    setRateError('');
    setUiError('');
    setSubmitting(true);
    try {
      const res = await api.orders.create({
        serviceType,
        durationType,
        paymentMethod,
        lat: selectedPin[0],
        lng: selectedPin[1],
        addressText: addressText.trim() || undefined,
        district: selectedDistrict,
        note: trimmedNote || undefined,
        orderMode,
        workerCount: orderMode === 'brigada' ? safeWorkerCount : 1,
        brigadeId: orderMode === 'brigada' && selectedBrigadeId ? selectedBrigadeId : undefined,
        customRateSom: parsedCustomRate.value ?? undefined,
      });
      setActiveOrder(res.order);
      setAddressText('');
      setOrderNote('');
      setNoteError('');
      setCustomRateInput('');
      setRateError('');
    } catch (err) {
      setUiError(err instanceof Error ? err.message : t('errors.unexpected'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleTransitionOrder = async (orderId: string, nextStatus: OrderLifecycleStatus, reason?: string) => {
    setUiError('');
    setSubmitting(true);
    try {
      const res = await api.orders.transition(orderId, nextStatus, reason);
      if (nextStatus === 'bekor_qilindi') {
        setActiveOrder(null);
        setCancelOpen(false);
        setCancelReason('');
        if ((res as { alreadyTerminal?: boolean })?.alreadyTerminal) {
          showToast(t('yandex.order_already_expired'));
        }
        await syncOrderAndWorker();
      } else if (nextStatus === 'yakunlandi') {
        setActiveOrder(null);
        setRatingOrder(res.order);
      } else {
        await syncOrderAndWorker();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : t('errors.unexpected');
      if (nextStatus === 'bekor_qilindi' && /muddati_otdi|bekor_qilindi/i.test(msg)) {
        setActiveOrder(null);
        setCancelOpen(false);
        setCancelReason('');
        showToast(t('yandex.order_already_expired'));
        await syncOrderAndWorker();
      } else {
        setUiError(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignContractInline = async (order: YandexOrder) => {
    if (!order.contractId || !profile) return;
    setSubmitting(true);
    setUiError('');
    try {
      const updates: Record<string, unknown> =
        profile.role === 'worker' ? { signedByWorker: true } : { signedByEmployer: true };
      await api.contracts.update(order.contractId, updates);
      await syncOrderAndWorker();
      showToast(t('yandex.both_signed'));
    } catch (err) {
      setUiError(err instanceof Error ? err.message : t('errors.unexpected'));
    } finally {
      setSubmitting(false);
    }
  };

  // --- WORKER ACTIONS ---
  const handleToggleOnline = async () => {
    if (!workerStatus) return;
    setUiError('');
    setSubmitting(true);
    try {
      const coords = userLocation || selectedPin;
      const updated = await api.workerLive.updateStatus({
        isOnline: !workerStatus.isOnline,
        lat: coords[0],
        lng: coords[1],
        backgroundConsent: true,
      });
      setWorkerStatus(updated);
    } catch (err) {
      setUiError(err instanceof Error ? err.message : t('errors.unexpected'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleWorkerService = async (srv: YandexServiceType) => {
    if (!workerStatus) return;
    const exists = workerStatus.serviceTypes.includes(srv);
    const next = exists
      ? workerStatus.serviceTypes.filter((s) => s !== srv)
      : [...workerStatus.serviceTypes, srv];
    const updated = await api.workerLive.updateStatus({ serviceTypes: next }).catch(() => null);
    if (updated) setWorkerStatus(updated);
  };

  const handleRadiusChange = async (radiusKm: number) => {
    const updated = await api.workerLive.updateStatus({ radiusKm }).catch(() => null);
    if (updated) setWorkerStatus(updated);
  };

  const handleAcceptOffer = async (offerId: string) => {
    setSubmitting(true);
    setUiError('');
    try {
      await api.workerLive.acceptOffer(offerId);
      setActiveOffer(null);
      await syncOrderAndWorker();
    } catch (err) {
      setUiError(err instanceof Error ? err.message : t('errors.unexpected'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRejectOffer = async (offerId: string) => {
    setSubmitting(true);
    try {
      await api.workerLive.rejectOffer(offerId);
      setActiveOffer(null);
    } finally {
      setSubmitting(false);
    }
  };

  // --- SAFETY: SOS & SHARE & RATING ---
  const handleSos = async () => {
    if (!user) return;
    try {
      const coords = userLocation || selectedPin;
      const res = await api.safety.triggerSos({
        orderId: activeOrder?.id || null,
        lat: coords?.[0] ?? null,
        lng: coords?.[1] ?? null,
        message: t('yandex.sos_default_msg'),
      });
      setSosFeedback(res.trustedSummary);
    } catch (err) {
      setUiError(err instanceof Error ? err.message : t('errors.unexpected'));
    }
  };

  const handleShareOrder = async () => {
    if (!activeOrder) return;
    try {
      const res = await api.orders.share(activeOrder.id);
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(res.shareText).catch(() => undefined);
      }
      showToast(t('yandex.share_copied'));
    } catch {
      /* ignore */
    }
  };

  const handleSubmitRating = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ratingOrder) return;
    setSubmitting(true);
    try {
      await api.orders.rate(ratingOrder.id, { rating: stars, comment: ratingComment.trim() || undefined });
      setRatingOrder(null);
      setRatingComment('');
      setStars(5);
      showToast(t('reviews.saved'));
    } catch (err) {
      setUiError(err instanceof Error ? err.message : t('errors.unexpected'));
    } finally {
      setSubmitting(false);
    }
  };

  const activeOrderDisplayPin: [number, number] | null = activeOrder?.lat && activeOrder?.lng
    ? [activeOrder.lat, activeOrder.lng]
    : !isWorker && !activeOrder
      ? selectedPin
      : null;

  const activeWorkerMapLoc: [number, number] | null = activeOrder?.workerLocation
    ? [activeOrder.workerLocation.lat, activeOrder.workerLocation.lng]
    : null;

  const hasAcceptedOrder =
    Boolean(activeOrder) &&
    ['qabul_qilindi', 'yolda', 'yetib_keldi', 'jarayonda'].includes(activeOrder!.status);

  const partnerInfo = isWorker ? activeOrder?.employer : activeOrder?.worker;
  const mySignedContract = isWorker
    ? Boolean(activeOrder?.contract?.signedByWorker)
    : Boolean(activeOrder?.contract?.signedByEmployer);
  const bothSigned = Boolean(
    activeOrder?.contractSigned ||
      (activeOrder?.contract?.signedByWorker && activeOrder?.contract?.signedByEmployer),
  );

  const sheetSummaryTitle = ratingOrder
    ? t('yandex.rate_partner_title')
    : isWorker && activeOffer
      ? t('yandex.incoming_offer')
      : activeOrder
        ? `${t(`yandex.status_${activeOrder.status}`)} · ${t(`services.${activeOrder.serviceType}`)}`
        : isWorker
          ? workerStatus?.isOnline
            ? t('yandex.worker_online')
            : t('yandex.worker_offline')
          : `${t(`services.${serviceType}`)} · ${formatSom(estimatedTotalPrice, i18n.language)}`;

  const handleSheetPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    sheetDragRef.current = { startY: e.clientY, startSnap: sheetSnap, pointerId: e.pointerId };
    setSheetDragY(0);
  };

  const handleSheetPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!sheetDragRef.current || sheetDragRef.current.pointerId !== e.pointerId) return;
    const deltaY = e.clientY - sheetDragRef.current.startY;
    setSheetDragY(Math.max(-56, Math.min(220, deltaY)));
  };

  const handleSheetPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!sheetDragRef.current || sheetDragRef.current.pointerId !== e.pointerId) return;
    const deltaY = e.clientY - sheetDragRef.current.startY;
    const startSnap = sheetDragRef.current.startSnap;
    sheetDragRef.current = null;
    setSheetDragY(0);

    if (deltaY > 130) {
      setSheetSnap('collapsed');
    } else if (deltaY > 40) {
      setSheetSnap(startSnap === 'expanded' ? 'half' : 'collapsed');
    } else if (deltaY < -40) {
      setSheetSnap(startSnap === 'collapsed' ? 'half' : 'expanded');
    }
  };

  return (
    <div className="relative w-full h-[100dvh] overflow-hidden bg-background text-foreground">
      {/* 1. Fullscreen Map */}
      <YandexGoMap
        center={
          hasAcceptedOrder && activeOrderDisplayPin
            ? activeOrderDisplayPin
            : mapCenter
        }
        selectedPin={activeOrderDisplayPin}
        interactivePin={!isWorker && !activeOrder}
        onPinChange={(coords) => {
          setSelectedPin(coords);
        }}
        nearbyWorkers={!isWorker && !activeOrder ? nearbyWorkers : []}
        workerLocation={activeWorkerMapLoc}
        orderStatus={activeOrder?.status || null}
        userLocation={userLocation}
        className="w-full h-full"
      />

      {/* 2. Floating Top Controls (Left Hamburger Menu + Right Locate Me / Safety) */}
      <div className="absolute top-[calc(env(safe-area-inset-top)+0.75rem)] left-4 right-4 z-[600] flex items-center justify-between pointer-events-none">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label={t('drawer.menu')}
          className="pointer-events-auto min-h-[46px] min-w-[46px] rounded-2xl bg-card/95 backdrop-blur-md border border-border shadow-lg flex items-center justify-center text-[#102833] dark:text-white hover:bg-card"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="pointer-events-auto flex items-center gap-2">
          {hasAcceptedOrder && (
            <>
              <button
                type="button"
                onClick={() => void handleShareOrder()}
                className="min-h-[44px] px-3.5 rounded-2xl bg-card/95 backdrop-blur-md border border-border shadow-lg inline-flex items-center gap-1.5 text-xs font-bold text-[#102833] dark:text-white"
              >
                <Share2 className="w-4 h-4 text-[#1a7c78]" />
                <span>{t('yandex.share_button')}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleSos()}
                className="min-h-[44px] px-3.5 rounded-2xl bg-rose-600 text-white shadow-lg shadow-rose-600/30 inline-flex items-center gap-1.5 text-xs font-extrabold"
              >
                <ShieldAlert className="w-4 h-4" />
                <span>{t('yandex.sos_button')}</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => void locateMe()}
            aria-label={t('yandex.locate_me')}
            className="min-h-[46px] min-w-[46px] rounded-2xl bg-card/95 backdrop-blur-md border border-border shadow-lg flex items-center justify-center text-[#1a7c78] hover:bg-card"
          >
            <LocateFixed className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Floating Feedback Toasts — positioned clearly below top bar and Assistant FAB */}
      {(uiToast || uiError || sosFeedback) && (
        <div className="absolute top-[calc(env(safe-area-inset-top)+7.75rem)] md:top-20 left-4 right-4 z-[750] max-w-md mx-auto space-y-2 pointer-events-none">
          {uiToast && (
            <div className="pointer-events-auto rounded-2xl bg-[#102833] text-white px-4 py-3 text-xs font-semibold shadow-xl flex items-center justify-between gap-2">
              <span>{uiToast}</span>
              <button type="button" onClick={() => setUiToast('')} aria-label={t('common.close')}>
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
          {uiError && (
            <div className="pointer-events-auto rounded-2xl bg-rose-600 text-white px-4 py-3 text-xs font-semibold shadow-xl flex items-center justify-between gap-2">
              <span>{uiError}</span>
              <button type="button" onClick={() => setUiError('')} aria-label={t('common.close')}>
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
          {sosFeedback && (
            <div className="pointer-events-auto rounded-2xl bg-rose-950 text-white border border-rose-500 px-4 py-3 text-xs shadow-xl space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-extrabold">{t('yandex.sos_sent_title')}</span>
                <button type="button" onClick={() => setSosFeedback(null)} aria-label={t('common.close')}>
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-rose-200">{t('yandex.sos_sent_desc')}</p>
              <p className="text-rose-300 text-[11px]">{sosFeedback}</p>
            </div>
          )}
        </div>
      )}

      {/* 3. Adaptive Swipeable & Collapsible Bottom Sheet */}
      <div
        style={sheetDragY !== 0 ? { transform: `translateY(${sheetDragY}px)` } : undefined}
        className={`absolute bottom-0 left-0 right-0 z-[600] md:left-4 md:bottom-4 md:right-auto md:w-[440px] flex flex-col ${
          sheetDragY === 0 ? 'transition-[max-height,transform] duration-200 ease-out' : ''
        } ${
          sheetSnap === 'collapsed'
            ? 'max-h-[calc(6rem+env(safe-area-inset-bottom))]'
            : sheetSnap === 'expanded'
              ? 'max-h-[calc(100dvh-8.25rem-env(safe-area-inset-top))] md:max-h-[calc(100dvh-5.5rem)]'
              : 'max-h-[58dvh] md:max-h-[calc(100dvh-5.5rem)]'
        }`}
      >
        <div className="bg-card/98 backdrop-blur-xl border-t md:border border-border rounded-t-3xl md:rounded-3xl shadow-2xl flex flex-col min-h-0 overflow-hidden">
          {/* Interactive Drag Handle + Collapse/Expand Controls */}
          <div
            onPointerDown={handleSheetPointerDown}
            onPointerMove={handleSheetPointerMove}
            onPointerUp={handleSheetPointerEnd}
            onPointerCancel={handleSheetPointerEnd}
            className={`shrink-0 select-none touch-none px-4 pt-2.5 ${
              sheetSnap === 'collapsed'
                ? 'pb-[max(0.85rem,env(safe-area-inset-bottom))] md:pb-3'
                : 'pb-2 border-b border-border/50'
            }`}
          >
            <div className="w-11 h-1.5 rounded-full bg-border mx-auto mb-2 cursor-grab active:cursor-grabbing" />
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setSheetSnap((prev) => (prev === 'collapsed' ? 'half' : prev))}
                className="min-w-0 text-left flex-1"
              >
                <p className="text-xs font-extrabold text-foreground truncate">{sheetSummaryTitle}</p>
              </button>
              <div className="flex items-center gap-1.5 shrink-0">
                {sheetSnap === 'collapsed' ? (
                  <button
                    type="button"
                    data-testid="sheet-expand-btn"
                    onClick={() => setSheetSnap('half')}
                    aria-label={t('yandex.sheet_expand_aria')}
                    className="min-h-[34px] px-3 rounded-xl bg-[#1a7c78] text-white text-xs font-extrabold inline-flex items-center gap-1 shadow-sm"
                  >
                    <ChevronUp className="w-4 h-4" />
                    <span>{t('yandex.sheet_open')}</span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      data-testid="sheet-resize-btn"
                      onClick={() => setSheetSnap((prev) => (prev === 'expanded' ? 'half' : 'expanded'))}
                      aria-label={sheetSnap === 'expanded' ? t('yandex.sheet_hide') : t('yandex.sheet_expand')}
                      title={sheetSnap === 'expanded' ? t('yandex.sheet_hide') : t('yandex.sheet_expand')}
                      className="min-h-[34px] min-w-[34px] px-2 rounded-xl border border-border bg-secondary/60 text-foreground text-xs font-bold inline-flex items-center justify-center hover:bg-secondary"
                    >
                      {sheetSnap === 'expanded' ? <Minimize2 className="w-3.5 h-3.5" /> : <ChevronUp className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      data-testid="sheet-collapse-btn"
                      onClick={() => setSheetSnap('collapsed')}
                      aria-label={t('yandex.sheet_collapse_aria')}
                      className="min-h-[34px] px-2.5 rounded-xl border border-border bg-secondary/60 text-foreground text-xs font-bold inline-flex items-center gap-1 hover:bg-secondary"
                    >
                      <ChevronDown className="w-4 h-4" />
                      <span>{t('yandex.sheet_hide')}</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          <div
            className={
              sheetSnap === 'collapsed'
                ? 'hidden'
                : 'flex-1 min-h-0 overflow-y-auto px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] md:p-5 space-y-3'
            }
          >

          {/* MUTUAL RATING SHEET AFTER COMPLETION */}
          {ratingOrder ? (
            <form onSubmit={handleSubmitRating} className="space-y-4">
              <div>
                <h2 className="text-lg font-extrabold text-foreground">{t('yandex.rate_partner_title')}</h2>
                <p className="text-xs text-muted-foreground mt-0.5">{t('yandex.rate_partner_desc')}</p>
              </div>

              <div className="flex items-center justify-center gap-2 py-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setStars(n)}
                    aria-label={t('yandex.star_aria', { count: n })}
                    className="p-2 rounded-xl hover:bg-secondary transition-colors"
                  >
                    <Star
                      className={`w-8 h-8 ${
                        n <= stars ? 'fill-[#c6a15b] text-[#c6a15b]' : 'text-muted-foreground'
                      }`}
                    />
                  </button>
                ))}
              </div>

              <textarea
                value={ratingComment}
                onChange={(e) => setRatingComment(e.target.value)}
                rows={2}
                placeholder={t('reviews.comment_placeholder')}
                className="w-full px-4 py-3 rounded-2xl border border-border bg-background text-sm"
              />

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 min-h-[48px] rounded-2xl bg-[#1a7c78] text-white font-bold text-sm"
                >
                  {t('yandex.submit_rating')}
                </button>
                <button
                  type="button"
                  onClick={() => setRatingOrder(null)}
                  className="min-h-[48px] px-4 rounded-2xl border border-border text-xs font-bold text-muted-foreground"
                >
                  {t('yandex.skip_rating')}
                </button>
              </div>
            </form>
          ) : isWorker ? (
            /* WORKER BOTTOM SHEET */
            activeOffer ? (
              /* INCOMING OFFER CARD */
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-xs font-bold text-[#1a7c78]">{t('yandex.incoming_offer')}</p>
                      {(activeOffer.orderMode === 'brigada' || (activeOffer.workerCount ?? 1) > 1) && (
                        <span className="rounded-md bg-[#102833] px-2 py-0.5 text-[10px] font-extrabold text-[#c6a15b]">
                          {t('yandex.brigade_badge', { count: activeOffer.workerCount || 15 })}
                        </span>
                      )}
                    </div>
                    <h2 className="text-lg font-extrabold text-foreground">
                      {t(`services.${activeOffer.serviceType}`)} · {t(`durations.${activeOffer.durationType}`)}
                    </h2>
                    {activeOffer.brigadeName && (
                      <p className="text-xs font-bold text-[#1a7c78]">{activeOffer.brigadeName}</p>
                    )}
                  </div>
                  <div className="text-right tabular-nums">
                    <span className="text-sm font-extrabold text-[#102833] dark:text-white">
                      {activeOffer.noExpiry || activeOffer.expiresAt?.startsWith('9999-')
                        ? t('yandex.offer_waiting_accept')
                        : t('yandex.offer_countdown', { sec: offerRemainingSec })}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground tabular-nums">
                  <span className="font-bold text-foreground">{formatSom(activeOffer.recommendedRate, i18n.language)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{t('yandex.distance_eta', { km: activeOffer.distanceKm.toFixed(1), min: activeOffer.etaMin })}</span>
                  <span aria-hidden="true">·</span>
                  <span>{t(`districts.${getDistrictKey(activeOffer.district || selectedDistrict)}`, { defaultValue: activeOffer.district || selectedDistrict })}</span>
                  <span aria-hidden="true">·</span>
                  <span>★ {(activeOffer.employerRating ?? 5).toFixed(1)}</span>
                </div>

                {activeOffer.note && (
                  <div className="rounded-xl border border-border bg-secondary/40 px-3 py-2 text-xs">
                    <span className="font-bold text-muted-foreground">{t('yandex.order_note_title')}: </span>
                    <span className="font-semibold text-foreground">{activeOffer.note}</span>
                  </div>
                )}

                <p className="text-[11px] text-muted-foreground">{t('yandex.penalty_free_note')}</p>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleRejectOffer(activeOffer.id)}
                    className="min-h-[50px] rounded-2xl border border-border bg-secondary text-foreground font-bold text-sm"
                  >
                    {t('yandex.reject_offer')}
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleAcceptOffer(activeOffer.id)}
                    className="min-h-[50px] rounded-2xl bg-[#1a7c78] text-white font-bold text-sm shadow-lg shadow-[#1a7c78]/25"
                  >
                    {t('yandex.accept_offer')}
                  </button>
                </div>
              </div>
            ) : activeOrder ? (
              /* WORKER ACTIVE ORDER LIFECYCLE SHEET */
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-xs font-bold text-[#1a7c78]">
                        {t(`yandex.status_${activeOrder.status}`)}
                      </p>
                      {(activeOrder.orderMode === 'brigada' || (activeOrder.workerCount ?? 1) > 1) && (
                        <span className="rounded-md bg-[#102833] px-2 py-0.5 text-[10px] font-extrabold text-[#c6a15b]">
                          {t('yandex.brigade_badge', { count: activeOrder.workerCount || 15 })}
                        </span>
                      )}
                    </div>
                    <h2 className="text-lg font-extrabold text-foreground">
                      {t(`services.${activeOrder.serviceType}`)} · {t(`durations.${activeOrder.durationType}`)}
                    </h2>
                    {activeOrder.brigadeName && (
                      <p className="text-xs font-bold text-[#1a7c78]">{activeOrder.brigadeName}</p>
                    )}
                    {activeOrder.note && (
                      <p className="mt-1 text-xs font-medium text-muted-foreground">
                        <span className="font-bold text-foreground">{t('yandex.order_note_title')}: </span>
                        {activeOrder.note}
                      </p>
                    )}
                  </div>
                  <p className="text-sm font-extrabold tabular-nums">{formatSom(activeOrder.agreedRate, i18n.language)}</p>
                </div>

                <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-secondary/45">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#102833] text-white flex items-center justify-center shrink-0">
                      <User className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-sm truncate">
                        {partnerInfo?.fullName || activeOrder.employerName || t('yandex.employer_fallback')}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {activeOrder.addressText ||
                          (activeOrder.district
                            ? t(`districts.${getDistrictKey(activeOrder.district)}`, { defaultValue: activeOrder.district })
                            : t('yandex.district_selected'))}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {partnerInfo?.phoneNumber && (
                      <a
                        href={`tel:${partnerInfo.phoneNumber}`}
                        aria-label={t('yandex.call')}
                        className="min-h-[42px] min-w-[42px] rounded-xl bg-card border border-border flex items-center justify-center text-[#1a7c78]"
                      >
                        <Phone className="w-4 h-4" />
                      </a>
                    )}
                    {partnerInfo?.id && (
                      <Link
                        to={`/chat?with=${partnerInfo.id}`}
                        aria-label={t('yandex.chat')}
                        className="min-h-[42px] min-w-[42px] rounded-xl bg-card border border-border flex items-center justify-center text-[#102833] dark:text-white"
                      >
                        <MessageSquare className="w-4 h-4" />
                      </Link>
                    )}
                  </div>
                </div>

                {activeOrder.lat != null && activeOrder.lng != null && (
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${activeOrder.lat}&mlon=${activeOrder.lng}#map=16/${activeOrder.lat}/${activeOrder.lng}`}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full min-h-[42px] rounded-xl border border-border bg-secondary/35 flex items-center justify-center gap-2 text-xs font-bold text-[#102833] dark:text-white"
                  >
                    <Navigation className="w-4 h-4 text-[#1a7c78]" />
                    <span>{t('yandex.open_external_map')}</span>
                  </a>
                )}

                {/* Digital Contract Step */}
                {activeOrder.contractId && (
                  <div className="p-3.5 rounded-2xl border border-[#c6a15b]/60 bg-secondary/30 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="flex items-center gap-1.5">
                        <FileSignature className="w-4 h-4 text-[#c6a15b]" />
                        {t('yandex.digital_contract')}
                      </span>
                      <span className={bothSigned ? 'text-emerald-600' : 'text-amber-600'}>
                        {bothSigned
                          ? t('yandex.both_signed')
                          : mySignedContract
                            ? t('yandex.waiting_partner_sign')
                            : t('yandex.sign_contract')}
                      </span>
                    </div>
                    {!mySignedContract && (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => void handleSignContractInline(activeOrder)}
                        className="w-full min-h-[44px] rounded-xl bg-[#102833] text-white text-xs font-bold"
                      >
                        {t('yandex.sign_contract')}
                      </button>
                    )}
                  </div>
                )}

                {/* Worker Progression Controls */}
                <div className="flex gap-2">
                  {activeOrder.status === 'qabul_qilindi' && (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void handleTransitionOrder(activeOrder.id, 'yolda')}
                      className="flex-1 min-h-[48px] rounded-2xl bg-[#1a7c78] text-white font-bold text-sm"
                    >
                      {t('yandex.on_the_way')}
                    </button>
                  )}
                  {activeOrder.status === 'yolda' && (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void handleTransitionOrder(activeOrder.id, 'yetib_keldi')}
                      className="flex-1 min-h-[48px] rounded-2xl bg-[#1a7c78] text-white font-bold text-sm"
                    >
                      {t('yandex.arrived')}
                    </button>
                  )}
                  {activeOrder.status === 'yetib_keldi' && (
                    <button
                      type="button"
                      disabled={submitting || !bothSigned}
                      onClick={() => void handleTransitionOrder(activeOrder.id, 'jarayonda')}
                      className="flex-1 min-h-[48px] rounded-2xl bg-[#1a7c78] text-white font-bold text-sm disabled:opacity-45"
                    >
                      {t('yandex.start_work')}
                    </button>
                  )}
                  {activeOrder.status === 'jarayonda' && (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void handleTransitionOrder(activeOrder.id, 'yakunlandi')}
                      className="flex-1 min-h-[48px] rounded-2xl bg-[#102833] text-white font-bold text-sm"
                    >
                      {t('yandex.finish_work')}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setCancelOpen(true)}
                    className="min-h-[48px] px-4 rounded-2xl border border-rose-300 text-rose-700 text-xs font-bold"
                  >
                    {t('common.cancel')}
                  </button>
                </div>
              </div>
            ) : (
              /* WORKER IDLE / GO ONLINE SHEET */
              <div className="space-y-4">
                {!workerStatus?.kycVerified && (
                  <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 flex items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                      <p className="text-xs font-semibold text-amber-950 dark:text-amber-200">
                        {t('yandex.kyc_required_banner')}
                      </p>
                    </div>
                    <Link
                      to="/verification"
                      className="shrink-0 min-h-[38px] px-3 inline-flex items-center rounded-xl bg-[#102833] text-white text-xs font-bold whitespace-nowrap"
                    >
                      KYC
                    </Link>
                  </div>
                )}

                <button
                  type="button"
                  disabled={submitting || !workerStatus?.kycVerified}
                  onClick={() => void handleToggleOnline()}
                  className={`w-full min-h-[54px] rounded-2xl font-extrabold text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-45 ${
                    workerStatus?.isOnline
                      ? 'bg-[#1a7c78] text-white shadow-lg shadow-[#1a7c78]/25'
                      : 'bg-[#102833] text-white'
                  }`}
                >
                  <span>
                    {workerStatus?.isOnline ? t('yandex.worker_online') : t('yandex.worker_online_toggle')}
                  </span>
                </button>

                <div>
                  <p className="text-xs font-bold text-muted-foreground mb-2">{t('yandex.service_filters')}</p>
                  <div className="grid grid-cols-2 gap-2">
                    {YANDEX_SERVICES.map((srv) => {
                      const active = workerStatus?.serviceTypes?.includes(srv.id) ?? false;
                      return (
                        <button
                          key={srv.id}
                          type="button"
                          onClick={() => void handleToggleWorkerService(srv.id)}
                          className={`min-h-[44px] px-3 py-2 rounded-xl border text-left text-xs font-bold flex items-center gap-2 transition-colors ${
                            active
                              ? 'border-[#1a7c78] bg-[#1a7c78]/10 text-[#102833] dark:text-white'
                              : 'border-border bg-secondary/35 text-muted-foreground'
                          }`}
                        >
                          <ServiceIcon name={srv.iconName} className="w-4 h-4 shrink-0 text-[#1a7c78]" />
                          <span className="truncate">{t(srv.labelKey)}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-muted-foreground">
                    {t('yandex.radius_label', { km: workerStatus?.radiusKm ?? 15 })}
                  </span>
                  <div className="flex items-center gap-1">
                    {[5, 10, 15, 25].map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => void handleRadiusChange(r)}
                        className={`min-h-[34px] px-2.5 rounded-lg text-xs font-bold tabular-nums ${
                          (workerStatus?.radiusKm ?? 15) === r
                            ? 'bg-[#102833] text-white'
                            : 'bg-secondary text-muted-foreground'
                        }`}
                      >
                        {r} km
                      </button>
                    ))}
                  </div>
                </div>

                <p className="text-[11px] text-muted-foreground">{t('yandex.background_gps_note')}</p>
              </div>
            )
          ) : /* EMPLOYER BOTTOM SHEET */
          activeOrder ? (
            /* ACTIVE ORDER TRACKING FOR EMPLOYER */
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="text-xs font-bold text-[#1a7c78]">
                      {t(`yandex.status_${activeOrder.status}`)}
                    </p>
                    {(activeOrder.orderMode === 'brigada' || (activeOrder.workerCount ?? 1) > 1) && (
                      <span className="rounded-md bg-[#102833] px-2 py-0.5 text-[10px] font-extrabold text-[#c6a15b]">
                        {t('yandex.brigade_badge', { count: activeOrder.workerCount || 15 })}
                      </span>
                    )}
                  </div>
                  <h2 className="text-lg font-extrabold text-foreground">
                    {t(`services.${activeOrder.serviceType}`)} · {t(`durations.${activeOrder.durationType}`)}
                  </h2>
                  {activeOrder.brigadeName && (
                    <p className="text-xs font-bold text-[#1a7c78]">{activeOrder.brigadeName}</p>
                  )}
                  {activeOrder.note && (
                    <p className="mt-1 text-xs font-medium text-muted-foreground">
                      <span className="font-bold text-foreground">{t('yandex.order_note_title')}: </span>
                      {activeOrder.note}
                    </p>
                  )}
                </div>
                <p className="text-sm font-extrabold tabular-nums">{formatSom(activeOrder.recommendedRate, i18n.language)}</p>
              </div>

              {activeOrder.status === 'qidirilmoqda' || activeOrder.status === 'taklif_yuborildi' ? (
                <div className="space-y-3">
                  <div className="p-4 rounded-2xl bg-secondary/45 flex items-center gap-3">
                    <Loader2 className="w-6 h-6 animate-spin text-[#1a7c78] shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-foreground">
                        {activeOrder.orderMode === 'brigada'
                          ? t('yandex.brigade_searching_title', { count: activeOrder.workerCount || 15 })
                          : t('yandex.searching_title')}
                      </p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {activeOrder.brigadeName
                          ? `${activeOrder.brigadeName} · `
                          : `${t('yandex.searching_radius', { radius: activeOrder.currentRadiusKm })}`}
                        {activeOrder.status === 'taklif_yuborildi' ? `${activeOrder.brigadeName ? '' : ' · '}${t('yandex.offer_sent_hint')}` : ''}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCancelOpen(true)}
                    className="w-full min-h-[46px] rounded-2xl border border-rose-300 text-rose-700 font-bold text-xs"
                  >
                    {t('yandex.cancel_order')}
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {activeOrder.worker && (
                    <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-secondary/45">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-2xl bg-[#102833] text-white flex items-center justify-center overflow-hidden shrink-0">
                          {activeOrder.worker.photoUrl ? (
                            <img
                              src={activeOrder.worker.photoUrl}
                              alt={activeOrder.worker.fullName}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <User className="w-5 h-5" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="font-extrabold text-sm truncate">{activeOrder.worker.fullName}</p>
                            {activeOrder.worker.isVerified && (
                              <ShieldCheck className="w-4 h-4 text-[#1a7c78] shrink-0" />
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground tabular-nums">
                            ★ {(activeOrder.worker.rating ?? 5).toFixed(1)}
                            {activeOrder.distanceKm != null && activeOrder.etaMin != null
                              ? ` · ${t('yandex.distance_eta', { km: activeOrder.distanceKm, min: activeOrder.etaMin })}`
                              : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {activeOrder.worker.phoneNumber && (
                          <a
                            href={`tel:${activeOrder.worker.phoneNumber}`}
                            aria-label={t('yandex.call')}
                            className="min-h-[42px] min-w-[42px] rounded-xl bg-card border border-border flex items-center justify-center text-[#1a7c78]"
                          >
                            <Phone className="w-4 h-4" />
                          </a>
                        )}
                        <Link
                          to={`/chat?with=${activeOrder.worker.id}`}
                          aria-label={t('yandex.chat')}
                          className="min-h-[42px] min-w-[42px] rounded-xl bg-card border border-border flex items-center justify-center text-[#102833] dark:text-white"
                        >
                          <MessageSquare className="w-4 h-4" />
                        </Link>
                      </div>
                    </div>
                  )}

                  {activeOrder.contractId && (
                    <div className="p-3.5 rounded-2xl border border-[#c6a15b]/60 bg-secondary/30 space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="flex items-center gap-1.5">
                          <FileSignature className="w-4 h-4 text-[#c6a15b]" />
                          {t('yandex.digital_contract')}
                        </span>
                        <span className={bothSigned ? 'text-emerald-600' : 'text-amber-600'}>
                          {bothSigned
                            ? t('yandex.both_signed')
                            : mySignedContract
                              ? t('yandex.waiting_partner_sign')
                              : t('yandex.contract_required_note')}
                        </span>
                      </div>
                      {!mySignedContract && (
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => void handleSignContractInline(activeOrder)}
                          className="w-full min-h-[44px] rounded-xl bg-[#102833] text-white text-xs font-bold"
                        >
                          {t('yandex.sign_contract')}
                        </button>
                      )}
                    </div>
                  )}

                  <div className="flex gap-2">
                    {activeOrder.status === 'yetib_keldi' && (
                      <button
                        type="button"
                        disabled={submitting || !bothSigned}
                        onClick={() => void handleTransitionOrder(activeOrder.id, 'jarayonda')}
                        className="flex-1 min-h-[46px] rounded-2xl bg-[#1a7c78] text-white font-bold text-xs disabled:opacity-45"
                      >
                        {t('yandex.start_work')}
                      </button>
                    )}
                    {activeOrder.status === 'jarayonda' && (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => void handleTransitionOrder(activeOrder.id, 'yakunlandi')}
                        className="flex-1 min-h-[46px] rounded-2xl bg-[#102833] text-white font-bold text-xs"
                      >
                        {t('yandex.finish_work')}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setCancelOpen(true)}
                      className="min-h-[46px] px-4 rounded-2xl border border-rose-300 text-rose-700 font-bold text-xs"
                    >
                      {t('yandex.cancel_order')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* EMPLOYER ORDER CREATION (3-4 TAPS) */
            <div className="space-y-3">
              {gpsError && (
                <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                  <span className="leading-snug">{t('yandex.manual_pin_hint')}</span>
                  <select
                    aria-label={t('yandex.district_select')}
                    value={selectedDistrict}
                    onChange={(e) => handleDistrictSelect(e.target.value)}
                    className="min-h-[34px] shrink-0 px-2.5 rounded-xl border border-border bg-background text-xs font-semibold text-foreground"
                  >
                    {SAMARKAND_DISTRICTS.map((d) => (
                      <option key={d.name} value={d.name}>
                        {t(`districts.${getDistrictKey(d.name)}`, { defaultValue: d.name })}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {nearbyWorkers.length > 0 && orderMode === 'single' && (
                <p className="text-[11px] font-medium text-muted-foreground tabular-nums">
                  {t('yandex.nearby_workers_count', { count: nearbyWorkers.length })}
                </p>
              )}

              {/* Order Mode Segmented Toggle: Single Worker vs Brigade (Team 15-20+) */}
              <div
                role="tablist"
                aria-label={t('yandex.mode_brigade')}
                className="grid grid-cols-2 gap-1.5 rounded-2xl bg-secondary/60 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={orderMode === 'single'}
                  onClick={() => setOrderMode('single')}
                  className={`min-h-[40px] rounded-xl px-3 text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${
                    orderMode === 'single'
                      ? 'bg-[#102833] text-white shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <User className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('yandex.mode_single')}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={orderMode === 'brigada'}
                  onClick={() => setOrderMode('brigada')}
                  className={`min-h-[40px] rounded-xl px-3 text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${
                    orderMode === 'brigada'
                      ? 'bg-[#1a7c78] text-white shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Users className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('yandex.mode_brigade')}</span>
                </button>
              </div>

              {/* Brigade Configuration Panel */}
              {orderMode === 'brigada' && (
                <div className="rounded-2xl border border-[#1a7c78]/35 bg-[#1a7c78]/5 p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-foreground">
                      {t('yandex.brigade_workers_count_label')}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label="-1"
                        onClick={() => setWorkerCount((c) => Math.max(2, (Number(c) || 15) - 1))}
                        className="h-7 w-7 rounded-lg border border-border bg-card flex items-center justify-center text-foreground hover:bg-secondary"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <input
                        type="number"
                        min={2}
                        max={100}
                        aria-label={t('yandex.brigade_workers_count_label')}
                        value={workerCount}
                        onChange={(e) => setWorkerCount(Number(e.target.value))}
                        className="w-14 h-7 rounded-lg border border-border bg-card text-center text-xs font-extrabold tabular-nums"
                      />
                      <button
                        type="button"
                        aria-label="+1"
                        onClick={() => setWorkerCount((c) => Math.min(100, (Number(c) || 15) + 1))}
                        className="h-7 w-7 rounded-lg border border-border bg-card flex items-center justify-center text-foreground hover:bg-secondary"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-1.5">
                    {[5, 10, 15, 20].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setWorkerCount(preset)}
                        className={`min-h-[34px] rounded-xl border text-xs font-extrabold tabular-nums transition-colors ${
                          safeWorkerCount === preset
                            ? 'border-[#102833] bg-[#102833] text-white'
                            : 'border-border bg-card text-foreground hover:bg-secondary'
                        }`}
                      >
                        {t('yandex.brigade_workers_short', { count: preset })}
                      </button>
                    ))}
                  </div>

                  {sortedBrigades.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-bold text-muted-foreground">
                        {t('yandex.brigade_select_label')}
                      </p>
                      <div className="max-h-36 overflow-y-auto space-y-1.5 pr-0.5">
                        <button
                          type="button"
                          onClick={() => setSelectedBrigadeId(null)}
                          className={`w-full rounded-xl border p-2 text-left transition-all ${
                            selectedBrigadeId === null
                              ? 'border-[#1a7c78] bg-card ring-1 ring-[#1a7c78]/40'
                              : 'border-border bg-card/70 hover:bg-card'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-extrabold text-foreground">
                              {t('yandex.brigade_any_option', { count: safeWorkerCount })}
                            </span>
                            {selectedBrigadeId === null && (
                              <CheckCircle2 className="w-4 h-4 text-[#1a7c78] shrink-0" />
                            )}
                          </div>
                          <p className="text-[10px] text-muted-foreground mt-0.5">
                            {t('yandex.brigade_any_desc')}
                          </p>
                        </button>

                        {sortedBrigades.map((b) => {
                          const active = selectedBrigadeId === b.id;
                          return (
                            <button
                              key={b.id}
                              type="button"
                              onClick={() => {
                                setSelectedBrigadeId(b.id);
                                setWorkerCount(b.memberCount);
                              }}
                              className={`w-full rounded-xl border p-2 text-left transition-all ${
                                active
                                  ? 'border-[#1a7c78] bg-card ring-1 ring-[#1a7c78]/40'
                                  : 'border-border bg-card/70 hover:bg-card'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-extrabold text-foreground truncate">
                                  {b.name}
                                </span>
                                <span className="shrink-0 rounded-md bg-[#102833] px-1.5 py-0.5 text-[10px] font-extrabold text-[#c6a15b] tabular-nums">
                                  {t('yandex.brigade_workers_short', { count: b.memberCount })}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-muted-foreground mt-0.5">
                                <span className="font-semibold text-[#1a7c78]">{t(`services.${b.serviceType}`)}</span>
                                <span>·</span>
                                <span>{b.district}</span>
                                <span>·</span>
                                <span className="tabular-nums font-bold text-foreground">★ {b.rating.toFixed(1)}</span>
                              </div>
                              {b.specialtyNote && (
                                <p className="text-[10px] text-muted-foreground truncate mt-0.5">{b.specialtyNote}</p>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Step 1: 6 Service Cards */}
              <div>
                <p className="text-[11px] font-bold text-muted-foreground mb-1.5">{t('yandex.select_service')}</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {YANDEX_SERVICES.map((srv) => {
                    const active = serviceType === srv.id;
                    return (
                      <button
                        key={srv.id}
                        type="button"
                        onClick={() => {
                          setServiceType(srv.id);
                          if (srv.id !== 'other') {
                            setNoteError('');
                          }
                        }}
                        className={`min-h-[44px] px-2.5 py-2 rounded-2xl border text-left transition-all flex items-center gap-2 ${
                          active
                            ? 'border-[#1a7c78] bg-[#1a7c78]/10 text-[#102833] dark:text-white'
                            : 'border-border bg-secondary/35 text-foreground hover:bg-secondary/60'
                        }`}
                      >
                        <div
                          className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${
                            active ? 'bg-[#1a7c78] text-white' : 'bg-card text-[#1a7c78]'
                          }`}
                        >
                          <ServiceIcon name={srv.iconName} className="w-4 h-4" />
                        </div>
                        <span className="text-xs font-bold leading-tight">{t(srv.labelKey)}</span>
                      </button>
                    );
                  })}
                </div>

                {serviceType === 'other' && (
                  <div className="mt-2.5 rounded-2xl border border-[#1a7c78]/35 bg-[#1a7c78]/5 p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="other-service-note"
                        className="text-[11px] font-extrabold text-foreground"
                      >
                        {t('yandex.other_service_note_label')} <span className="text-rose-600">*</span>
                      </label>
                      <span className="rounded-md bg-rose-100 px-1.5 py-0.5 text-[10px] font-extrabold text-rose-700">
                        {t('yandex.other_service_note_badge')}
                      </span>
                    </div>
                    <textarea
                      ref={otherNoteRef}
                      id="other-service-note"
                      rows={2}
                      required
                      maxLength={500}
                      value={orderNote}
                      onChange={(e) => {
                        setOrderNote(e.target.value);
                        if (noteError && e.target.value.trim().length >= 3) {
                          setNoteError('');
                        }
                      }}
                      placeholder={t('yandex.other_service_note_placeholder')}
                      aria-invalid={Boolean(noteError)}
                      className={`w-full rounded-xl border bg-background px-3 py-2 text-xs font-medium text-foreground resize-none focus:outline-none focus:ring-2 ${
                        noteError
                          ? 'border-rose-500 focus:ring-rose-500/30'
                          : 'border-border focus:border-[#1a7c78] focus:ring-[#1a7c78]/25'
                      }`}
                    />
                    <div className="flex items-center justify-between gap-2">
                      {noteError ? (
                        <p role="alert" className="text-[11px] font-bold text-rose-600">
                          {noteError}
                        </p>
                      ) : (
                        <span className="text-[10px] text-muted-foreground">
                          {t('yandex.other_service_note_min')}
                        </span>
                      )}
                      <span className="text-[10px] text-muted-foreground tabular-nums shrink-0">
                        {orderNote.trim().length}/500
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Step 2: 3 Durations with MHTEKM-based Tariff + Optional Custom Rate */}
              <div className="space-y-2">
                <p className="text-[11px] font-bold text-muted-foreground">{t('yandex.select_duration')}</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {YANDEX_DURATIONS.map((dur) => {
                    const active = durationType === dur.id;
                    const rowRate = rates.find(
                      (r) => r.serviceType === serviceType && r.durationType === dur.id,
                    )?.rateSom;
                    const price = Math.max(
                      MIN_ORDER_RATE_SOM,
                      rowRate ?? getDefaultTariffRate(serviceType, dur.id),
                    );
                    return (
                      <button
                        key={dur.id}
                        type="button"
                        onClick={() => setDurationType(dur.id)}
                        className={`min-h-[48px] px-2 py-1.5 rounded-2xl border text-center transition-all flex flex-col justify-center ${
                          active
                            ? 'border-[#102833] bg-[#102833] text-white'
                            : 'border-border bg-secondary/35 text-foreground'
                        }`}
                      >
                        <span className="text-xs font-bold whitespace-nowrap">{t(dur.labelKey)}</span>
                        <span
                          className={`text-[11px] font-semibold tabular-nums mt-0.5 ${
                            active ? 'text-[#c6a15b]' : 'text-muted-foreground'
                          }`}
                        >
                          {formatSom(price, i18n.language)}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-muted-foreground tabular-nums leading-snug">
                  {t('yandex.min_wage_hint')}
                </p>

                <div className="space-y-1">
                  <label
                    htmlFor="custom-order-rate"
                    className="block text-[11px] font-bold text-muted-foreground"
                  >
                    {t('yandex.custom_rate_label')}
                  </label>
                  <div className="relative flex items-center">
                    <Banknote className="w-4 h-4 text-muted-foreground absolute left-3.5 pointer-events-none" />
                    <input
                      ref={customRateRef}
                      id="custom-order-rate"
                      type="text"
                      inputMode="numeric"
                      value={customRateInput}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCustomRateInput(val);
                        const check = parseCustomRateInput(val);
                        if (check.ok) {
                          setRateError('');
                        } else {
                          setRateError(t(`yandex.${check.errorKey || 'custom_rate_min_error'}`));
                        }
                      }}
                      placeholder={t('yandex.custom_rate_placeholder')}
                      aria-invalid={Boolean(rateError)}
                      className={`w-full min-h-[42px] pl-10 pr-10 py-1.5 rounded-2xl border bg-background text-xs font-semibold tabular-nums focus:outline-none focus:ring-2 ${
                        rateError
                          ? 'border-rose-500 focus:ring-rose-500/30'
                          : 'border-border focus:border-[#1a7c78] focus:ring-[#1a7c78]/25'
                      }`}
                    />
                    {customRateInput && (
                      <button
                        type="button"
                        aria-label={t('yandex.custom_rate_reset')}
                        onClick={() => {
                          setCustomRateInput('');
                          setRateError('');
                        }}
                        className="absolute right-1.5 min-h-[36px] min-w-[36px] rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  {rateError && (
                    <p role="alert" className="text-[11px] font-bold text-rose-600">
                      {rateError}
                    </p>
                  )}
                </div>
              </div>

              {/* Step 3: Payment method & optional address */}
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('cash')}
                  className={`min-h-[38px] px-2.5 rounded-xl border text-xs font-bold whitespace-nowrap transition-colors ${
                    paymentMethod === 'cash'
                      ? 'border-[#1a7c78] bg-[#1a7c78]/10 text-[#102833] dark:text-white'
                      : 'border-border bg-secondary/30 text-muted-foreground'
                  }`}
                >
                  {t('yandex.payment_cash')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPaymentMethod('card_soon');
                    showToast(t('yandex.card_soon_note'));
                  }}
                  className={`min-h-[38px] px-2.5 rounded-xl border text-xs font-bold whitespace-nowrap inline-flex items-center justify-center gap-1.5 transition-colors ${
                    paymentMethod === 'card_soon'
                      ? 'border-[#c6a15b] bg-[#c6a15b]/15 text-[#102833] dark:text-white'
                      : 'border-border bg-secondary/30 text-muted-foreground'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>{t('yandex.payment_card_soon')}</span>
                </button>
              </div>

              <div className="relative">
                <MapPin className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={addressText}
                  onChange={(e) => setAddressText(e.target.value)}
                  placeholder={t('yandex.address_placeholder')}
                  className="w-full min-h-[40px] pl-10 pr-4 py-1.5 rounded-2xl border border-border bg-background text-xs font-medium"
                />
              </div>

              {/* Step 4: Sticky Primary CTA always pinned cleanly above safe-area */}
              <div className="sticky bottom-0 -mx-4 md:-mx-5 -mb-[max(1rem,env(safe-area-inset-bottom))] md:-mb-5 px-4 md:px-5 pt-2.5 pb-[max(0.85rem,env(safe-area-inset-bottom))] md:pb-5 bg-card/98 backdrop-blur-xl border-t border-border/60 space-y-1.5">
                {orderMode === 'brigada' ? (
                  <div className="flex items-center justify-between text-[11px] font-bold tabular-nums px-1">
                    <span className="text-muted-foreground">
                      {t('yandex.brigade_total_breakdown', {
                        count: safeWorkerCount,
                        unit: formatSom(currentUnitPrice, i18n.language),
                      })}
                    </span>
                    <span className="text-foreground font-extrabold">
                      {formatSom(estimatedTotalPrice, i18n.language)}
                    </span>
                  </div>
                ) : (
                  parsedCustomRate.ok &&
                  parsedCustomRate.value !== null && (
                    <div className="flex items-center justify-between text-[11px] font-bold tabular-nums px-1">
                      <span className="text-muted-foreground">{t('yandex.total_rate_label')}</span>
                      <span className="text-foreground font-extrabold">
                        {formatSom(estimatedTotalPrice, i18n.language)}
                      </span>
                    </div>
                  )
                )}
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleCreateOrder()}
                  className="w-full min-h-[50px] px-4 rounded-2xl bg-[#1a7c78] hover:bg-[#156865] text-white font-extrabold text-sm shadow-lg shadow-[#1a7c78]/25 flex items-center justify-center transition-all disabled:opacity-60"
                >
                  <span>
                    {!user
                      ? t('common.register')
                      : orderMode === 'brigada'
                        ? t('yandex.brigade_call_cta', { count: safeWorkerCount })
                        : t('yandex.find_worker')}
                  </span>
                </button>
              </div>
            </div>
          )}
          </div>
        </div>
      </div>

      {/* Cancel Order Reason Modal */}
      {cancelOpen && activeOrder && (
        <div className="fixed inset-0 z-[1300] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-3xl bg-card border border-border p-6 space-y-4 shadow-2xl">
            <h3 className="text-lg font-extrabold text-foreground">{t('yandex.cancel_confirm_title')}</h3>
            <textarea
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              rows={3}
              placeholder={t('yandex.cancel_reason_placeholder')}
              className="w-full px-4 py-3 rounded-2xl border border-border bg-background text-sm"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setCancelOpen(false)}
                className="flex-1 min-h-[44px] rounded-xl border border-border text-xs font-bold"
              >
                {t('common.back')}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() =>
                  void handleTransitionOrder(activeOrder.id, 'bekor_qilindi', cancelReason.trim() || undefined)
                }
                className="flex-1 min-h-[44px] rounded-xl bg-rose-600 text-white text-xs font-bold"
              >
                {t('yandex.cancel_order')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Help Slide-over Modal */}
      {helpOpen && (
        <div className="fixed inset-0 z-[1300] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-3xl bg-card border border-border p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-foreground">{t('drawer.help')}</h3>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                aria-label={t('common.close')}
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl hover:bg-secondary"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2.5 text-xs text-muted-foreground leading-relaxed">
              <p className="font-semibold text-foreground">{t('onboarding.privacy_note')}</p>
              <p>{t('yandex.contract_required_note')}</p>
              <p>{t('drawer.free_for_women_families')}</p>
            </div>
            <div className="flex gap-2">
              <Link
                to="/safety"
                onClick={() => setHelpOpen(false)}
                className="flex-1 min-h-[44px] rounded-xl bg-[#102833] text-white text-xs font-bold flex items-center justify-center"
              >
                {t('drawer.safety')}
              </Link>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="min-h-[44px] px-4 rounded-xl border border-border text-xs font-bold"
              >
                {t('common.close')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Drawer */}
      <YandexDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        profile={profile}
        hasActiveOrder={Boolean(activeOrder)}
        onSignOut={async () => {
          await signOut();
          navigate(autostart ? '/auth?autostart=1' : '/auth', { replace: true });
        }}
        onOpenHelp={() => setHelpOpen(true)}
      />
    </div>
  );
}
