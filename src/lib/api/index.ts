import { apiRequest, setAccessToken, clearAccessToken, toQuery, API_BASE, getAccessToken } from './client';
import { normalizePublicStats } from '../statsCounts';
import { ensureArray } from './errors';
import type {
  Profile,
  Job,
  Application,
  Contract,
  Notification,
  ChatMessage,
  ChatThread,
  Dispute,
  VerificationRequest,
  Review,
  ServicePost,
  WorkerPersonalInfo,
  WorkerCoreIndicators,
  YandexServiceType,
  YandexDurationType,
  OrderMode,
  Brigade,
  OrderLifecycleStatus,
  TariffRate,
  NearbyAnonWorker,
  YandexOrder,
  WorkerOffer,
  WorkerLiveStatus,
  TrustedContact,
  SosIncident,
  MatchingSettings,
  OrgSubscription,
  AdminAuditLog,
  AdminDashboardKpi,
  AdminAnalyticsData,
} from '../../types';

export interface AuthResponse {
  accessToken: string;
  user: Profile & { id?: string };
}

export interface EmployerWorker {
  uid: string;
  firstName: string | null;
  lastName: string | null;
  fullName: string;
  photoUrl: string | null;
  phoneNumber: string | null;
  region: string;
  district: string | null;
  profession?: string | null;
  skills: string[];
  availability: string | null;
  experienceLevel: string | null;
  isVerified: boolean;
  rating: number;
  lookingForWork: boolean;
  distanceKm?: number;
  distanceLabel?: string;
  matchScore?: number;
  latitude?: number | null;
  longitude?: number | null;
}

export interface AiMatchWorker {
  uid: string;
  firstName: string | null;
  lastName: string | null;
  fullName: string;
  photoUrl: string | null;
  phoneNumber: string | null;
  region: string;
  district: string | null;
  skills: string[];
  experienceLevel: string | null;
  isVerified: boolean;
  rating: number;
  matchScore: number;
  matchedSkills: string[];
  distanceKm?: number;
  distanceLabel?: string;
}

export type SubscriptionStatusValue = 'active' | 'expired';

export interface SubscriptionStatusResponse {
  status: SubscriptionStatusValue;
  freeUntil: string | null;
  paidUntil: string | null;
  effectiveUntil: string | null;
  lastPaymentAt: string | null;
  priceSom: number;
  daysRemaining: number;
  inWarningWindow: boolean;
  blocked: boolean;
  priceRange: { min: number; max: number };
  warningDays: number;
  blockedPaths: string[];
}

export interface EmployerWorkersResponse {
  data: EmployerWorker[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  radiusKm?: number;
}

export interface AdminStaffUser {
  uid: string;
  fullName: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phoneNumber: string | null;
  role: 'admin' | 'super_admin';
  isVerified: boolean;
  isBlocked: boolean;
  createdAt: string;
}

export interface JobsNearbyResponse {
  data: Job[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  radiusKm?: number;
}

function stringifyParams(
  params?: Record<string, string | number | undefined> | null,
): Record<string, string | undefined> {
  const out: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(params ?? {})) {
    out[k] = v === undefined ? undefined : String(v);
  }
  return out;
}

function asJsonArray<T>(value: unknown): T[] {
  if (!Array.isArray(value)) return [];
  return value as T[];
}

function mapUser(u: Record<string, unknown> | null | undefined): Profile | null {
  if (!u || typeof u !== 'object') return null;
  return {
    uid: String(u.id ?? ''),
    fullName: String(u.fullName ?? ''),
    firstName: (u.firstName as string | undefined) ?? undefined,
    lastName: (u.lastName as string | undefined) ?? undefined,
    email: String(u.email ?? ''),
    phoneNumber: u.phoneNumber as string | undefined,
    hasPin: Boolean(u.hasPin),
    role: u.role as Profile['role'],
    region: String(u.region ?? ''),
    district: u.district as string | undefined,
    neighborhood: u.neighborhood as string | undefined,
    jshshir: (u.jshshir as string | undefined) ?? undefined,
    employmentStatus: (u.employmentStatus as string | undefined) ?? undefined,
    attachedOrg: (u.attachedOrg as string | undefined) ?? undefined,
    listSource: (u.listSource as string | undefined) ?? undefined,
    bio: u.bio as string | undefined,
    personalInfo: u.personalInfo
      ? (u.personalInfo as WorkerPersonalInfo)
      : undefined,
    coreIndicators: u.coreIndicators
      ? (u.coreIndicators as WorkerCoreIndicators)
      : undefined,
    skills: Array.isArray(u.skills) ? (u.skills as string[]) : [],
    profession: u.profession as string | undefined,
    educationLevel: u.educationLevel as string | undefined,
    photoUrl: u.photoUrl as string | undefined,
    coverUrl: u.coverUrl as string | undefined,
    telegram: u.telegram as string | undefined,
    languages: asJsonArray<string>(u.languages),
    availability: (u.availability as Profile['availability']) || 'available',
    lookingForWork: u.lookingForWork !== false,
    professionalSummary: u.professionalSummary as string | undefined,
    preferredContact: u.preferredContact as Profile['preferredContact'],
    experienceLevel: u.experienceLevel as string | undefined,
    isPremium: Boolean(u.isPremium),
    isVerified: Boolean(u.isVerified),
    verificationStatus: u.verificationStatus as Profile['verificationStatus'],
    rating: Number(u.rating ?? 0),
    reviewCount: Number(u.reviewCount ?? 0),
    completedJobs: Number(u.completedJobs ?? 0),
    totalEarnings: Number(u.totalEarnings ?? 0),
    monthlyEarnings: Number(u.monthlyEarnings ?? u.totalEarnings ?? 0),
    avgPerJob: Number(u.avgPerJob ?? 0),
    education: asJsonArray(u.education),
    experience: asJsonArray(u.experience),
    certificates: asJsonArray(u.certificates),
    portfolio: asJsonArray(u.portfolio),
    resumeTemplate: (u.resumeTemplate as Profile['resumeTemplate']) || 'professional',
    companyName: u.companyName as string | undefined,
    businessType: u.businessType as string | undefined,
    industry: u.industry as string | undefined,
    registrationNumber: u.registrationNumber as string | undefined,
    tin: u.tin as string | undefined,
    website: u.website as string | undefined,
    foundedYear: u.foundedYear as string | undefined,
    employeeCount: u.employeeCount as string | undefined,
    officeAddress: u.officeAddress as string | undefined,
    companyGallery: asJsonArray(u.companyGallery),
    companyDocuments: asJsonArray(u.companyDocuments),
    recruiterContacts: asJsonArray(u.recruiterContacts),
    violationCount: Number(u.violationCount ?? 0),
    riskScore: Number(u.riskScore ?? 0),
    isBlocked: Boolean(u.isBlocked),
    blockReason: u.blockReason as string | undefined,
    trustScore: Number(u.trustScore ?? 100),
    behaviorFlags: Array.isArray(u.behaviorFlags) ? (u.behaviorFlags as string[]) : [],
    createdAt: u.createdAt as string | Date | undefined,
    updatedAt: u.updatedAt as string | Date | undefined,
    lastActive: u.lastActive as string | Date | undefined,
    latitude: typeof u.latitude === 'number' ? u.latitude : undefined,
    longitude: typeof u.longitude === 'number' ? u.longitude : undefined,
    locationUpdatedAt: u.locationUpdatedAt as string | Date | undefined,
    locationSharingEnabled: Boolean(u.locationSharingEnabled),
    hasTelegram: Boolean(u.hasTelegram || u.telegramId || u.telegram),
    onboardingCompleted: Boolean(
      u.onboardingCompleted ??
        ((u.personalInfo as Record<string, unknown> | undefined)?.onboardingCompleted),
    ),
    permissionsAcknowledged: Boolean(
      u.permissionsAcknowledged ??
        ((u.personalInfo as Record<string, unknown> | undefined)?.permissionsAcknowledged),
    ),
  };
}

function mapUsers(rows: unknown): Profile[] {
  return ensureArray<Record<string, unknown>>(rows)
    .map((row) => mapUser(row))
    .filter((user): user is Profile => Boolean(user?.uid));
}

function mapJob(j: Record<string, unknown> | null | undefined): Job | null {
  if (!j || typeof j !== 'object' || j.id == null) return null;
  return { ...(j as unknown as Job), id: String(j.id) };
}

function mapJobs(rows: unknown): Job[] {
  return ensureArray<Record<string, unknown>>(rows)
    .map((row) => mapJob(row))
    .filter((job): job is Job => Boolean(job?.id));
}

export interface AuthProvidersResponse {
  telegram: {
    enabled: boolean;
    widgetEnabled: boolean;
    clientId: string | null;
    botUsername: string | null;
  };
  password: {
    enabled: boolean;
  };
}

export interface PasswordlessRegistrationMeta {
  firstName?: string;
  lastName?: string;
  fullName?: string;
  role?: 'worker' | 'employer';
  profession?: string;
  educationLevel?: string;
  district?: string;
}

export const api = {
  auth: {
    providers() {
      return apiRequest<AuthProvidersResponse>('/auth/providers', {}, false);
    },
    telegramNonce() {
      return apiRequest<{ nonce: string; clientId: string | null }>('/auth/nonce', {}, false);
    },
    telegramStart(meta?: PasswordlessRegistrationMeta) {
      return apiRequest<{ authUrl: string; state: string; nonce: string; redirectUri: string }>(
        '/auth/telegram/start',
        {
          method: 'POST',
          body: JSON.stringify(meta ?? {}),
        },
        false,
      );
    },
    async telegramVerify(params: { id_token: string; nonce: string } & PasswordlessRegistrationMeta) {
      const res = await apiRequest<AuthResponse & { ok?: boolean; isNew?: boolean }>(
        '/auth/telegram',
        {
          method: 'POST',
          body: JSON.stringify(params),
        },
        false,
      );
      setAccessToken(res.accessToken);
      const user = mapUser(res.user as unknown as Record<string, unknown>);
      if (!user) throw new Error('Invalid auth response');
      return { ...res, user };
    },
    hydrateSessionFromPopup(accessToken: string, rawUser: Record<string, unknown>) {
      setAccessToken(accessToken);
      const user = mapUser(rawUser);
      if (!user) throw new Error('Invalid auth response');
      return { accessToken, user };
    },
    async login(identifier: string, password: string) {
      const res = await apiRequest<AuthResponse>(
        '/auth/login',
        {
          method: 'POST',
          body: JSON.stringify({ identifier, emailOrPhone: identifier, password }),
        },
        false,
      );
      setAccessToken(res.accessToken);
      const user = mapUser(res.user as unknown as Record<string, unknown>);
      if (!user) throw new Error('Invalid auth response');
      return { ...res, user };
    },
    workerLookup(identifier: string) {
      return apiRequest<{
        found: boolean;
        needsActivation?: boolean;
        isBlocked?: boolean;
        fullName?: string;
        hasPhone?: boolean;
        district?: string | null;
        neighborhood?: string | null;
        attachedOrg?: string | null;
        listSource?: string | null;
        message?: string;
      }>(
        '/auth/worker-lookup',
        {
          method: 'POST',
          body: JSON.stringify({ identifier }),
        },
        false,
      );
    },
    async activateWorker(params: { identifier: string; password: string; phoneNumber?: string }) {
      const res = await apiRequest<AuthResponse>(
        '/auth/activate-worker',
        {
          method: 'POST',
          body: JSON.stringify(params),
        },
        false,
      );
      setAccessToken(res.accessToken);
      const user = mapUser(res.user as unknown as Record<string, unknown>);
      if (!user) throw new Error('Invalid auth response');
      return { ...res, user };
    },
    async register(params: {
      identifier?: string;
      phone?: string;
      email?: string;
      password: string;
      fullName?: string;
      firstName?: string;
      lastName?: string;
      role?: 'worker' | 'employer';
      profession?: string;
      educationLevel?: string;
      district?: string;
    }) {
      const identifier = (params.identifier || params.email || params.phone || '').trim();
      const res = await apiRequest<AuthResponse>(
        '/auth/register',
        {
          method: 'POST',
          body: JSON.stringify({
            identifier,
            phone: params.phone,
            phoneNumber: params.phone,
            email: params.email,
            password: params.password,
            fullName: params.fullName,
            firstName: params.firstName,
            lastName: params.lastName,
            role: params.role ?? 'worker',
            profession: params.profession,
            educationLevel: params.educationLevel,
            district: params.district,
          }),
        },
        false,
      );
      setAccessToken(res.accessToken);
      const user = mapUser(res.user as unknown as Record<string, unknown>);
      if (!user) throw new Error('Invalid auth response');
      return { ...res, user };
    },
    async setupPin(pin: string) {
      const res = await apiRequest<{ hasPin: boolean; user: Record<string, unknown> }>(
        '/auth/pin/setup',
        {
          method: 'POST',
          body: JSON.stringify({ pin }),
        },
      );
      const user = mapUser(res.user);
      if (!user) throw new Error('Invalid user response');
      return { hasPin: res.hasPin, user };
    },
    async verifyPin(params: { pin: string; userId?: string; identifier?: string }) {
      const res = await apiRequest<AuthResponse>(
        '/auth/pin/verify',
        {
          method: 'POST',
          body: JSON.stringify(params),
        },
        false,
      );
      setAccessToken(res.accessToken);
      const user = mapUser(res.user as unknown as Record<string, unknown>);
      if (!user) throw new Error('Invalid auth response');
      return { ...res, user };
    },
    async removePin() {
      const res = await apiRequest<{ hasPin: boolean; user: Record<string, unknown> }>(
        '/auth/pin',
        { method: 'DELETE' },
      );
      const user = mapUser(res.user);
      if (!user) throw new Error('Invalid user response');
      return { hasPin: res.hasPin, user };
    },
    superAdminStatus() {
      return apiRequest<{ configuredByEnv: boolean; needsSetup: boolean }>(
        '/auth/super-admin/status',
        {},
        false,
      );
    },
    async superAdminSetup(login: string, password: string) {
      const res = await apiRequest<AuthResponse>(
        '/auth/super-admin/setup',
        {
          method: 'POST',
          body: JSON.stringify({ login, password }),
        },
        false,
      );
      setAccessToken(res.accessToken);
      const user = mapUser(res.user as unknown as Record<string, unknown>);
      if (!user) throw new Error('Invalid auth response');
      return { ...res, user };
    },
    async superAdminLogin(login: string, password: string) {
      const res = await apiRequest<AuthResponse>(
        '/auth/super-admin/login',
        {
          method: 'POST',
          body: JSON.stringify({ login, password }),
        },
        false,
      );
      setAccessToken(res.accessToken);
      const user = mapUser(res.user as unknown as Record<string, unknown>);
      if (!user) throw new Error('Invalid auth response');
      return { ...res, user };
    },
    async me() {
      const u = await apiRequest<Record<string, unknown>>('/auth/me');
      const user = mapUser(u);
      if (!user) throw new Error('Invalid profile response');
      return user;
    },
    async session() {
      const res = await apiRequest<{
        authenticated: boolean;
        accessToken?: string;
        user: Record<string, unknown> | null;
      }>('/auth/session');
      if (!res.authenticated || !res.user) return null;
      if (res.accessToken) setAccessToken(res.accessToken);
      return mapUser(res.user);
    },
    /**
     * Slide the session forward using HttpOnly cookie or active token so users stay
     * signed in across page reloads and app restarts without re-entering credentials.
     */
    async refresh() {
      const res = await apiRequest<AuthResponse>('/auth/refresh', { method: 'POST' });
      if (res.accessToken) setAccessToken(res.accessToken);
      const user = res.user ? mapUser(res.user as unknown as Record<string, unknown>) : null;
      return user;
    },
    async logout() {
      try {
        await apiRequest('/auth/logout', { method: 'POST' });
      } catch {
        /* Network errors should never block clearing client state. */
      }
      clearAccessToken();
    },
    changePassword(currentPassword: string, newPassword: string) {
      return apiRequest<{ success: true }>('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
    },
    deleteAccount() {
      return apiRequest<{ success: true }>('/auth/delete-account', { method: 'POST' });
    },
    async completeOnboarding(body: {
      role?: 'worker' | 'employer';
      fullName?: string;
      phoneNumber?: string;
      isOrganization?: boolean;
      companyName?: string;
      registrationNumber?: string;
      tin?: string;
      companyDocuments?: unknown[];
      permissionsAcknowledged?: boolean;
    }) {
      const res = await apiRequest<{ success: true; user: Record<string, unknown> }>(
        '/auth/complete-onboarding',
        { method: 'PATCH', body: JSON.stringify(body) },
      );
      return { success: true, user: mapUser(res.user) };
    },
    registerPushToken(token: string, platform: 'web' | 'android' | 'ios' = 'web') {
      return apiRequest<{ success: true }>('/push/register', {
        method: 'POST',
        body: JSON.stringify({ token, platform }),
      });
    },
  },

  users: {
    list(params?: { role?: string; region?: string; district?: string }) {
      return apiRequest<unknown>(`/users${toQuery(params ?? {})}`).then(mapUsers);
    },
    get(id: string) {
      return apiRequest<Record<string, unknown>>(`/users/${id}`).then((u) => {
        const user = mapUser(u);
        if (!user) throw new Error('User not found');
        return user;
      });
    },
    update(id: string, data: Partial<Profile>) {
      // Never send personalInfo / coreIndicators through generic profile patch
      const { personalInfo: _pi, coreIndicators: _ci, ...safe } = data;
      return apiRequest<Record<string, unknown>>(`/users/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(safe),
      }).then((u) => {
        const user = mapUser(u);
        if (!user) throw new Error('User not found');
        return user;
      });
    },
    getPersonalInfo(id: string) {
      return apiRequest<{ personalInfo: WorkerPersonalInfo | null }>(
        `/users/${id}/personal-info`,
      );
    },
    updatePersonalInfo(id: string, personalInfo: WorkerPersonalInfo) {
      return apiRequest<{ personalInfo: WorkerPersonalInfo | null }>(
        `/users/${id}/personal-info`,
        {
          method: 'PUT',
          body: JSON.stringify({ personalInfo }),
        },
      );
    },
    getCoreIndicators(id: string) {
      return apiRequest<{ coreIndicators: WorkerCoreIndicators | null }>(
        `/users/${id}/core-indicators`,
      );
    },
    updateCoreIndicators(id: string, coreIndicators: WorkerCoreIndicators) {
      return apiRequest<{ coreIndicators: WorkerCoreIndicators | null }>(
        `/users/${id}/core-indicators`,
        {
          method: 'PUT',
          body: JSON.stringify({ coreIndicators }),
        },
      );
    },
    updateLocation(id: string, body: { latitude?: number; longitude?: number; enabled?: boolean }) {
      return apiRequest<{ locationSharingEnabled: boolean; locationUpdatedAt: string | null }>(
        `/users/${id}/location`,
        { method: 'PUT', body: JSON.stringify(body) },
      );
    },
    clearLocation(id: string) {
      return apiRequest<{ locationSharingEnabled: boolean }>(`/users/${id}/location`, {
        method: 'DELETE',
      });
    },
  },

  ai: {
    status() {
      return apiRequest<{
        ok: boolean;
        engines: {
          xgboost: { engine: string; version?: string; trained: boolean; meta?: Record<string, unknown> | null };
          prophet: { engine: string; version?: string; available: boolean };
          lstm: { engine: string; version?: string; available: boolean };
          tesseract: { engine: string; version?: string; available: boolean; languages?: string };
          local_llama: {
            engine: string;
            model_path?: string;
            model_name?: string;
            model_exists: boolean;
            loaded: boolean;
            calls_served?: number;
          };
        };
        dbStats?: {
          ocrScans: number;
          assistantMessages: number;
          recentRuns: Array<{
            id: string;
            modelType: string;
            status: string;
            summary: Record<string, unknown>;
            createdBy: string | null;
            createdAt: string;
          }>;
        };
      }>('/ai/status');
    },
    trainMatching() {
      return apiRequest<{
        engine: string;
        xgboost_version: string;
        trained_at: string;
        samples: Record<string, number>;
        validation_rmse: number;
        validation_r2: number;
        feature_importances: Record<string, number>;
      }>('/ai/matching/train', {
        method: 'POST',
        body: JSON.stringify({}),
      });
    },
    predictMatching(body: {
      serviceType: string;
      lat?: number;
      lng?: number;
      orderMode?: 'single' | 'brigade';
      limit?: number;
    }) {
      return apiRequest<{
        engine: string;
        xgboost_version: string;
        model_meta: Record<string, unknown>;
        query: Record<string, unknown>;
        recommendations: Array<{
          worker_id: string;
          full_name: string;
          district: string;
          rating: number;
          completed_jobs: number;
          is_verified: boolean;
          is_online: boolean;
          distance_km: number;
          service_types: string[];
          brigade_size: number;
          match_score: number;
          xgb_raw_prediction: number;
          reasons: string[];
        }>;
      }>('/ai/matching/predict', {
        method: 'POST',
        body: JSON.stringify(body),
      });
    },
    forecastDemand(params?: { horizonDays?: number; serviceType?: string; district?: string }) {
      const q = toQuery(
        stringifyParams({
          horizonDays: params?.horizonDays ?? 14,
          serviceType: params?.serviceType && params.serviceType !== 'all' ? params.serviceType : undefined,
          district: params?.district && params.district !== 'all' ? params.district : undefined,
        }),
      );
      return apiRequest<{
        engines: string[];
        generated_at: string;
        filters: { horizon_days: number; service_type: string | null; district: string | null };
        source_orders_count: number;
        total_database_orders: number;
        history: Array<{ date: string; actual: number }>;
        forecast: Array<{
          date: string;
          prophet: number;
          prophet_lower: number;
          prophet_upper: number;
          lstm: number;
          ensemble: number;
        }>;
        summary: {
          prophet_total: number;
          lstm_total: number;
          ensemble_total: number;
          peak_day: { date: string; ensemble: number; prophet: number; lstm: number } | null;
          avg_daily_forecast: number;
        };
        by_service: Array<{
          service_type: string;
          historical_count: number;
          forecast_next_period: number;
          share_percent: number;
        }>;
        by_district: Array<{
          district: string;
          historical_count: number;
          forecast_next_period: number;
          share_percent: number;
        }>;
        lstm_meta: {
          engine: string;
          torch_version: string;
          architecture: string;
          sequence_length: number;
          epochs: number;
          training_windows: number;
          initial_mse_loss: number;
          final_mse_loss: number;
        };
      }>(`/ai/forecast/demand${q}`);
    },
    runKycOcr(body: {
      verificationId?: string;
      uploadUrl?: string;
      imageBase64?: string;
      expectedName?: string;
      expectedPassport?: string;
      expectedPinfl?: string;
    }) {
      return apiRequest<{
        id: string;
        verificationId: string | null;
        userId: string;
        documentUrl: string | null;
        engine: string;
        tesseract_version: string;
        languages_used: string;
        processed_at: string;
        confidence: number;
        word_count: number;
        extracted: {
          document_type: string;
          full_name: string | null;
          first_name: string | null;
          last_name: string | null;
          passport_series: string | null;
          passport_number: string | null;
          pinfl: string | null;
          dates: string[];
          issue_date: string | null;
          expiry_date: string | null;
        };
        raw_text: string;
        cross_check: Array<{ field: string; matched: boolean; detail: string }>;
        recommendation: string;
      }>('/ai/kyc/ocr', {
        method: 'POST',
        body: JSON.stringify(body),
      });
    },
    listKycOcr(params?: { verificationId?: string; limit?: number }) {
      const q = toQuery(
        stringifyParams({
          verificationId: params?.verificationId,
          limit: params?.limit,
        }),
      );
      return apiRequest<{
        items: Array<{
          id: string;
          verificationId: string | null;
          userId: string;
          documentUrl: string | null;
          engine: string;
          tesseractVersion: string | null;
          confidence: number;
          extracted: Record<string, unknown>;
          rawText: string;
          crossCheck: Array<{ field: string; matched: boolean; detail: string }>;
          recommendation: string;
          createdAt: string;
        }>;
      }>(`/ai/kyc/ocr${q}`);
    },
    chatAssistant(body: {
      message: string;
      lang?: string;
      history?: Array<{ role: 'user' | 'assistant'; content: string }>;
    }) {
      return apiRequest<{
        engine: string;
        model: string;
        lang: string;
        reply: string;
        latency_ms: number;
        usage: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
        grounded_stats: Record<string, unknown>;
        generated_at: string;
      }>('/ai/assistant/chat', {
        method: 'POST',
        body: JSON.stringify(body),
      });
    },
    listAssistantLogs(limit = 30) {
      return apiRequest<{
        summary: { totalConversations: number; avgLatencyMs: number; totalTokens: number };
        items: Array<{
          id: string;
          userId: string | null;
          userRole: string | null;
          lang: string;
          userMessage: string;
          assistantReply: string;
          modelName: string;
          latencyMs: number;
          totalTokens: number;
          createdAt: string;
        }>;
      }>(`/ai/assistant/logs?limit=${limit}`);
    },
    analyzeSafety(body?: { customText?: string; sourceType?: string }) {
      return apiRequest<{
        engines: string[];
        analyzed_at: string;
        summary: { total: number; xavfli: number; shubhali: number; normal: number };
        items: Array<{
          source_type: string;
          record_id: string;
          actor: string;
          text: string;
          created_at: string;
          risk_level: 'xavfli' | 'shubhali' | 'normal';
          risk_score: number;
          xgb_probabilities: { normal: number; shubhali: number; xavfli: number };
          isolation_anomaly: boolean;
          anomaly_score: number;
          matched_keywords: string[];
        }>;
      }>('/ai/safety/analyze', {
        method: 'POST',
        body: JSON.stringify(body ?? {}),
      });
    },
    vacancy(body: {
      title?: string;
      category?: string;
      description?: string;
      requirements?: string[];
      region?: string;
      salary?: number | string;
      language?: string;
    }) {
      return apiRequest<{ text: string; provider: string }>('/ai/employer/vacancy', {
        method: 'POST',
        body: JSON.stringify(body),
      });
    },
    match(body: {
      profession?: string;
      skills?: string[];
      region?: string;
      lat?: number;
      lng?: number;
      radiusKm?: number;
      limit?: number;
    }) {
      return apiRequest<{ data: AiMatchWorker[]; total: number; aiProvider: string }>(
        '/ai/employer/match',
        { method: 'POST', body: JSON.stringify(body) },
      );
    },
    resume(body?: { userId?: string; language?: string }) {
      return apiRequest<{ text: string; provider: string }>('/ai/worker/resume', {
        method: 'POST',
        body: JSON.stringify(body ?? {}),
      });
    },
    riskSummary(userId: string, language?: string) {
      return apiRequest<{ text: string; provider: string; advisory: boolean }>(
        `/ai/admin/risk-summary/${userId}`,
        { method: 'POST', body: JSON.stringify({ language }) },
      );
    },
  },

  subscription: {
    status() {
      return apiRequest<SubscriptionStatusResponse>('/admin/subscription/status');
    },
    setPrice(priceSom: number) {
      return apiRequest<SubscriptionStatusResponse>('/admin/subscription/price', {
        method: 'POST',
        body: JSON.stringify({ priceSom }),
      });
    },
    pay() {
      return apiRequest<{ cardNumber: string; amount: number }>('/admin/subscription/pay', {
        method: 'POST',
        body: JSON.stringify({}),
      });
    },
    confirmPayment() {
      return apiRequest<SubscriptionStatusResponse>('/admin/subscription/confirm', {
        method: 'POST',
        body: JSON.stringify({}),
      });
    },
  },

  admin: {
    /** Streams a server-generated .xlsx of users and triggers a browser download. */
    async exportUsersXlsx(params?: {
      role?: string;
      region?: string;
      district?: string;
      verificationStatus?: string;
      search?: string;
      ids?: string[];
    }) {
      const query = stringifyParams({
        role: params?.role,
        region: params?.region,
        district: params?.district,
        verificationStatus: params?.verificationStatus,
        search: params?.search,
        ids: params?.ids?.length ? params.ids.join(',') : undefined,
      });
      const token = getAccessToken();
      const res = await fetch(`${API_BASE}/admin/export/users${toQuery(query)}`, {
        method: 'GET',
        credentials: 'include',
        headers: {
          'X-Requested-With': 'XMLHttpRequest',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      if (!res.ok) {
        const raw = await res.text();
        let message = raw.trim() || `Export ${res.status}`;
        try {
          const body = JSON.parse(raw) as { message?: unknown };
          if (body?.message) message = Array.isArray(body.message) ? body.message.join(', ') : String(body.message);
        } catch {
          /* plain-text error body */
        }
        throw new Error(message);
      }
      const blob = await res.blob();
      const disposition = res.headers.get('Content-Disposition') || '';
      const match = disposition.match(/filename="?([^"]+)"?/i);
      const filename = match?.[1] || `users-export-${new Date().toISOString().slice(0, 10)}.xlsx`;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      return { filename };
    },
    liveMapData() {
      return apiRequest<{
        workers: Array<{
          uid: string;
          fullName: string;
          role: 'worker';
          profession: string;
          skills: string[];
          photoUrl: string | null;
          phoneNumber: string | null;
          availability: string;
          rating: number;
          completedJobs: number;
          isVerified: boolean;
          district: string | null;
          region: string;
          latitude: number;
          longitude: number;
        }>;
        employers: Array<{
          uid: string;
          fullName: string;
          companyName: string | null;
          role: 'employer';
          photoUrl: string | null;
          phoneNumber: string | null;
          rating: number;
          isVerified: boolean;
          district: string | null;
          region: string;
          latitude: number;
          longitude: number;
        }>;
        activeJobs: Array<{
          id: string;
          title: string;
          employerId: string;
          employerName: string | null;
          category: string | null;
          price: number | null;
          workType: string | null;
          district: string | null;
          region: string | null;
          status: string;
          latitude: number;
          longitude: number;
        }>;
        disputes: Array<{
          id: string;
          contractId: string;
          openedById: string;
          openedByName?: string;
          reason: string;
          status: string;
          latitude: number;
          longitude: number;
        }>;
      }>('/super-admin/live-map-data');
    },
  },

  employer: {
    workers(params?: {
      search?: string;
      region?: string;
      district?: string;
      skill?: string;
      page?: number;
      pageSize?: number;
      nearDistrict?: string;
    }) {
      return apiRequest<EmployerWorkersResponse>(`/employer/workers${toQuery(stringifyParams(params))}`);
    },
    workersNearby(params: {
      lat: number;
      lng: number;
      radius_km?: number;
      skill?: string;
      region?: string;
      page?: number;
      pageSize?: number;
      jobId?: string;
    }) {
      return apiRequest<EmployerWorkersResponse>(`/employer/workers/nearby${toQuery(stringifyParams(params))}`);
    },
    inviteWorker(data: { workerId: string; jobId?: string; title?: string; price?: number; message?: string }) {
      return apiRequest<{ success: boolean; application: Application; job: Job }>('/employer/invite-worker', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    recommendedWorkers() {
      return apiRequest<{ data: EmployerWorker[] }>('/employer/recommended-workers');
    },
  },

  worker: {
    recommendedJobs() {
      return apiRequest<{ data: Job[] }>('/worker/recommended-jobs');
    },
  },

  uploads: {
    async upload(
      file: File,
      kind:
        | 'photo'
        | 'cover'
        | 'certificate'
        | 'portfolio'
        | 'document'
        | 'file'
        | 'verification'
        | 'verification_id'
        | 'verification_selfie'
        | 'verification_address'
        | 'verification_extra' = 'file',
    ) {
      const form = new FormData();
      form.append('file', file);
      form.append('kind', kind);
      const token = getAccessToken();
      const base = API_BASE;
      const res = await fetch(`${base}/uploads`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'X-Requested-With': 'XMLHttpRequest',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: form,
      });
      const raw = await res.text();
      let body: unknown = null;
      if (raw) {
        try {
          body = JSON.parse(raw);
        } catch {
          body = raw;
        }
      }
      if (!res.ok) {
        const record = body && typeof body === 'object' ? (body as Record<string, unknown>) : null;
        const msg = record?.message;
        const message = Array.isArray(msg)
          ? msg.map(String).join(', ')
          : typeof msg === 'string'
            ? msg
            : typeof body === 'string' && body
              ? body
              : `Upload ${res.status}`;
        throw new Error(message);
      }
      return body as {
        success: true;
        url: string;
        filename: string;
        originalName: string;
        mimeType: string;
        size: number;
        kind: string;
      };
    },
  },

  jobs: {
    list(params?: Record<string, string>) {
      return apiRequest<unknown>(`/jobs${toQuery(params ?? {})}`).then(mapJobs);
    },
    nearby(params: {
      lat: number;
      lng: number;
      radius_km?: number;
      category?: string;
      region?: string;
      page?: number;
      pageSize?: number;
    }) {
      return apiRequest<JobsNearbyResponse>(`/jobs/nearby${toQuery(stringifyParams(params))}`).then(
        (res) => ({ ...res, data: mapJobs(res.data) }),
      );
    },
    get(id: string) {
      return apiRequest<Job>(`/jobs/${id}`);
    },
    create(data: Partial<Job>) {
      return apiRequest<Job>('/jobs', { method: 'POST', body: JSON.stringify(data) });
    },
    update(id: string, data: Partial<Job>) {
      return apiRequest<Job>(`/jobs/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
    },
  },

  applications: {
    list(params?: Record<string, string>) {
      return apiRequest<Application[]>(`/applications${toQuery(params ?? {})}`).then((rows) => ensureArray<Application>(rows));
    },
    get(id: string) {
      return apiRequest<Application>(`/applications/${id}`);
    },
    create(data: Partial<Application>) {
      return apiRequest<Application>('/applications', { method: 'POST', body: JSON.stringify(data) });
    },
    update(id: string, data: Partial<Application>) {
      return apiRequest<Application>(`/applications/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
    },
    complete(id: string) {
      return apiRequest<Application>(`/applications/${id}/complete`, { method: 'POST' });
    },
  },

  contracts: {
    list(params?: Record<string, string>) {
      return apiRequest<Contract[]>(`/contracts${toQuery(params ?? {})}`).then((rows) => ensureArray<Contract>(rows));
    },
    get(id: string) {
      return apiRequest<Contract>(`/contracts/${id}`);
    },
    create(data: Partial<Contract>) {
      return apiRequest<Contract>('/contracts', { method: 'POST', body: JSON.stringify(data) });
    },
    sendToWorker(workerId: string, data?: { amount?: number }) {
      return apiRequest<Contract>(`/contracts/to-worker/${workerId}`, {
        method: 'POST',
        body: JSON.stringify(data ?? {}),
      });
    },
    createFromApplication(
      applicationId: string,
      data: { amount?: number; terms?: string; startDate?: string; endDate?: string },
    ) {
      return apiRequest<Contract>(`/contracts/from-application/${applicationId}`, {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    update(id: string, data: Partial<Contract>) {
      return apiRequest<Contract>(`/contracts/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
    },
  },

  notifications: {
    list(userId: string) {
      return apiRequest<Notification[]>(`/notifications${toQuery({ userId })}`).then((rows) => ensureArray<Notification>(rows));
    },
    create(data: Partial<Notification>) {
      return apiRequest<Notification>('/notifications', { method: 'POST', body: JSON.stringify(data) });
    },
    update(id: string, data: Partial<Notification>) {
      return apiRequest<Notification>(`/notifications/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
    },
  },

  chatMessages: {
    list(userA: string, userB: string) {
      return apiRequest<ChatMessage[]>(`/chat-messages${toQuery({ userA, userB })}`).then((rows) => ensureArray<ChatMessage>(rows));
    },
    inbox() {
      return apiRequest<ChatThread[]>('/chat-messages/inbox').then((rows) => ensureArray<ChatThread>(rows));
    },
    create(data: Partial<ChatMessage>) {
      return apiRequest<ChatMessage>('/chat-messages', { method: 'POST', body: JSON.stringify(data) });
    },
    update(id: string, data: Partial<ChatMessage>) {
      return apiRequest<ChatMessage>(`/chat-messages/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
    },
  },

  disputes: {
    list(params?: Record<string, string>) {
      return apiRequest<Dispute[]>(`/disputes${toQuery(params ?? {})}`).then((rows) => ensureArray<Dispute>(rows));
    },
    create(data: Partial<Dispute>) {
      return apiRequest<Dispute>('/disputes', { method: 'POST', body: JSON.stringify(data) });
    },
    update(id: string, data: Partial<Dispute>) {
      return apiRequest<Dispute>(`/disputes/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
    },
  },

  verificationRequests: {
    list(params?: Record<string, string>) {
      return apiRequest<unknown>(`/verification-requests${toQuery(params ?? {})}`).then((rows) =>
        ensureArray<VerificationRequest & { user?: Record<string, unknown> }>(rows).map((row) => ({
          ...row,
          user: row.user ? mapUser(row.user) || undefined : undefined,
        })),
      );
    },
    mine() {
      return apiRequest<VerificationRequest | null>('/verification-requests/mine');
    },
    create(data: Partial<VerificationRequest>) {
      return apiRequest<VerificationRequest>('/verification-requests', { method: 'POST', body: JSON.stringify(data) });
    },
    update(id: string, data: Partial<VerificationRequest> & { action?: string }) {
      return apiRequest<VerificationRequest>(`/verification-requests/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
    },
    bulk(data: { ids: string[]; action: 'approve' | 'reject'; rejectionReason?: string; reason?: string }) {
      return apiRequest<{ success: true; count: number }>('/verification-requests/bulk', {
        method: 'POST',
        body: JSON.stringify({
          ids: data.ids,
          action: data.action,
          reason: data.rejectionReason || data.reason,
        }),
      });
    },
  },

  reviews: {
    list(params?: Record<string, string>) {
      return apiRequest<Review[]>(`/reviews${toQuery(params ?? {})}`).then((rows) => ensureArray<Review>(rows));
    },
    create(data: Partial<Review>) {
      return apiRequest<Review>('/reviews', { method: 'POST', body: JSON.stringify(data) });
    },
  },

  savedJobs: {
    list(userId: string) {
      return apiRequest<Array<{ id: string; userId: string; jobId: string; job?: Job }>>(`/saved-jobs${toQuery({ userId })}`).then((rows) => ensureArray<{ id: string; userId: string; jobId: string; job?: Job }>(rows));
    },
    create(userId: string, jobId: string) {
      return apiRequest('/saved-jobs', { method: 'POST', body: JSON.stringify({ userId, jobId }) });
    },
    remove(userId: string, jobId: string) {
      return apiRequest('/saved-jobs/delete', { method: 'POST', body: JSON.stringify({ userId, jobId }) });
    },
  },

  servicePosts: {
    list(params?: Record<string, string>) {
      return apiRequest<ServicePost[]>(`/service-posts${toQuery(params ?? {})}`).then((rows) => ensureArray<ServicePost>(rows));
    },
    create(data: Partial<ServicePost>) {
      return apiRequest<ServicePost>('/service-posts', { method: 'POST', body: JSON.stringify(data) });
    },
    update(id: string, data: Partial<ServicePost>) {
      return apiRequest<ServicePost>(`/service-posts/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
    },
  },

  payments: {
    list(userId?: string) {
      return apiRequest(`/payments${toQuery({ userId })}`);
    },
    create(data: Record<string, unknown>) {
      return apiRequest('/payments', { method: 'POST', body: JSON.stringify(data) });
    },
    update(id: string, data: Record<string, unknown>) {
      return apiRequest(`/payments/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
    },
  },

  violations: {
    create(data: Record<string, unknown>) {
      return apiRequest('/violations', { method: 'POST', body: JSON.stringify(data) });
    },
  },

  activityLogs: {
    list(userId?: string) {
      return apiRequest(`/activity-logs${toQuery({ userId })}`);
    },
    create(data: Record<string, unknown>) {
      return apiRequest('/activity-logs', { method: 'POST', body: JSON.stringify(data) });
    },
  },

  systemLogs: {
    list() {
      return apiRequest('/system-logs');
    },
    create(data: Record<string, unknown>) {
      return apiRequest('/system-logs', { method: 'POST', body: JSON.stringify(data) });
    },
  },

  settings: {
    getGlobal() {
      return apiRequest<Record<string, unknown>>('/settings/global');
    },
    updateGlobal(data: Record<string, unknown>) {
      return apiRequest('/settings/global', { method: 'PATCH', body: JSON.stringify(data) });
    },
  },

  adminUsers: {
    list() {
      return apiRequest<AdminStaffUser[]>('/admin/users');
    },
    create(data: {
      fullName: string;
      phone: string;
      password: string;
      role?: 'admin' | 'super_admin';
      email?: string;
    }) {
      return apiRequest<AdminStaffUser>('/admin/users', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    resetPassword(id: string, password: string) {
      return apiRequest<{ success: true }>(`/admin/users/${id}/password`, {
        method: 'PATCH',
        body: JSON.stringify({ password }),
      });
    },
    remove(id: string) {
      return apiRequest<{ success: true }>(`/admin/users/${id}`, { method: 'DELETE' });
    },
  },

  stats: {
    counts() {
      return apiRequest<{
        users: number;
        jobs: number;
        applications: number;
        contracts: number;
        workers?: number;
        employers?: number;
        activeJobs?: number;
        pendingApplications?: number;
        activeContracts?: number;
        completedContracts?: number;
      }>(
        '/stats/counts',
        {},
        false,
      ).then((data) => normalizePublicStats(data));
    },
  },

  tariffs: {
    list() {
      return apiRequest<{
        services: YandexServiceType[];
        durations: YandexDurationType[];
        rates: TariffRate[];
      }>('/tariffs', {}, false);
    },
  },

  brigades: {
    list(params?: { serviceType?: string; district?: string; minMembers?: number }) {
      return apiRequest<{ brigades: Brigade[] }>(`/brigades${toQuery(stringifyParams(params))}`, {}, false);
    },
  },

  map: {
    nearbyWorkers(params: { lat: number; lng: number; radiusKm?: number; serviceType?: YandexServiceType }) {
      return apiRequest<{
        workers: NearbyAnonWorker[];
        privacyObfuscated: boolean;
        approxRadiusMeters: number;
      }>(`/map/nearby-workers${toQuery(stringifyParams(params))}`);
    },
  },

  workerLive: {
    getStatus() {
      return apiRequest<WorkerLiveStatus>('/worker/status');
    },
    updateStatus(body: {
      isOnline?: boolean;
      serviceTypes?: YandexServiceType[];
      radiusKm?: number;
      lat?: number;
      lng?: number;
      backgroundConsent?: boolean;
    }) {
      return apiRequest<WorkerLiveStatus>('/worker/status', {
        method: 'PUT',
        body: JSON.stringify(body),
      });
    },
    getActiveOffer() {
      return apiRequest<{ offer: WorkerOffer | null }>('/worker/offers/active');
    },
    acceptOffer(offerId: string) {
      return apiRequest<{ success: true; orderId: string; contractId: string; status: string }>(
        `/worker/offers/${offerId}/accept`,
        { method: 'POST', body: JSON.stringify({}) },
      );
    },
    rejectOffer(offerId: string) {
      return apiRequest<{ success: true; penaltyFree: true }>(
        `/worker/offers/${offerId}/reject`,
        { method: 'POST', body: JSON.stringify({}) },
      );
    },
    getEarnings() {
      return apiRequest<{
        totalEarned: number;
        completedCount: number;
        items: Array<{
          id: string;
          serviceType: string;
          durationType: string;
          amount: number;
          employerName: string | null;
          completedAt: string | null;
        }>;
      }>('/worker/earnings');
    },
  },

  orders: {
    create(body: {
      serviceType: YandexServiceType;
      durationType: YandexDurationType;
      paymentMethod: 'cash' | 'card_soon';
      lat: number;
      lng: number;
      addressText?: string;
      district?: string;
      note?: string;
      orderMode?: OrderMode;
      workerCount?: number;
      brigadeId?: string;
      customRateSom?: number;
    }) {
      return apiRequest<{ order: YandexOrder; dispatch: unknown }>('/orders', {
        method: 'POST',
        body: JSON.stringify(body),
      });
    },
    getActive() {
      return apiRequest<{ order: YandexOrder | null }>('/orders/active');
    },
    list() {
      return apiRequest<{ orders: YandexOrder[] }>('/orders');
    },
    get(id: string) {
      return apiRequest<{ order: YandexOrder }>(`/orders/${id}`);
    },
    transition(id: string, status: OrderLifecycleStatus, reason?: string) {
      return apiRequest<{ order: YandexOrder }>(`/orders/${id}/transition`, {
        method: 'POST',
        body: JSON.stringify({ status, reason }),
      });
    },
    updateLocation(id: string, body: { lat: number; lng: number; heading?: number | null }) {
      return apiRequest<{ success: true; updatedAt: string; ttlSec: number }>(
        `/orders/${id}/location`,
        { method: 'PUT', body: JSON.stringify(body) },
      );
    },
    rate(id: string, body: { rating: number; comment?: string }) {
      return apiRequest<{ success: true; rating: number; reviewId: string }>(
        `/orders/${id}/rate`,
        { method: 'POST', body: JSON.stringify(body) },
      );
    },
    share(id: string) {
      return apiRequest<{
        success: true;
        orderId: string;
        shareText: string;
        trustedContacts: Array<{ id: string; name: string; phone: string; telegram_username: string | null }>;
      }>(`/orders/${id}/share`, { method: 'POST', body: JSON.stringify({}) });
    },
  },

  safety: {
    listTrustedContacts() {
      return apiRequest<{ contacts: TrustedContact[] }>('/trusted-contacts');
    },
    addTrustedContact(body: { name: string; phone: string; telegramUsername?: string }) {
      return apiRequest<TrustedContact>('/trusted-contacts', {
        method: 'POST',
        body: JSON.stringify(body),
      });
    },
    removeTrustedContact(id: string) {
      return apiRequest<{ success: true }>(`/trusted-contacts/${id}`, { method: 'DELETE' });
    },
    triggerSos(body: { orderId?: string | null; lat?: number | null; lng?: number | null; message?: string }) {
      return apiRequest<{
        id: string;
        status: string;
        trustedNotified: boolean;
        trustedSummary: string;
        createdAt: string;
      }>('/sos', { method: 'POST', body: JSON.stringify(body) });
    },
  },

  organization: {
    getSubscription() {
      return apiRequest<{ subscription: OrgSubscription | null; individualPolicy: string }>(
        '/organization/subscription',
      );
    },
    requestSubscription(body: { companyName?: string; planName?: string }) {
      return apiRequest<OrgSubscription>('/organization/subscription', {
        method: 'POST',
        body: JSON.stringify(body),
      });
    },
  },

  adminYandex: {
    kpi() {
      return apiRequest<AdminDashboardKpi>('/admin/dashboard/kpi');
    },
    liveMap() {
      return apiRequest<{
        workers: Array<{
          uid: string;
          fullName: string;
          isOnline: boolean;
          kycVerified: boolean;
          rating: number;
          completedJobs: number;
          phoneNumber: string | null;
          district: string | null;
          activeOrderId: string | null;
          lat: number;
          lng: number;
        }>;
        orders: YandexOrder[];
        sos: Array<{
          id: string;
          userId: string;
          userName: string | null;
          status: string;
          lat: number;
          lng: number;
          message: string | null;
          createdAt: string;
        }>;
      }>('/admin/live-map');
    },
    orders(params?: { status?: string; serviceType?: string; dateFrom?: string; dateTo?: string }) {
      return apiRequest<{ orders: YandexOrder[] }>(`/admin/orders${toQuery(stringifyParams(params))}`);
    },
    orderDetail(id: string, includeCoords = false) {
      return apiRequest<{
        order: YandexOrder;
        offers: Array<{
          id: string;
          workerId: string;
          workerName: string | null;
          workerRating: number;
          status: string;
          score: number;
          distanceKm: number;
          etaMin: number;
          searchRadiusKm: number;
          expiresAt: string;
          respondedAt: string | null;
          createdAt: string;
        }>;
        contract: Contract | null;
        reviews: Review[];
      }>(`/admin/orders/${id}/detail${includeCoords ? '?includeCoords=1' : ''}`);
    },
    assignOrder(id: string, body: { workerId?: string; brigadeId?: string; mode?: 'direct' | 'offer' }) {
      return apiRequest<{
        success: true;
        order: YandexOrder;
        assignment: {
          mode: 'direct' | 'offer';
          orderId: string;
          orderStatus: string;
          workerId: string;
          workerName: string;
          offerId: string;
          contractId: string | null;
        };
      }>(`/admin/orders/${id}/assign`, {
        method: 'POST',
        body: JSON.stringify(body),
      });
    },
    workers() {
      return apiRequest<{
        workers: Array<{
          uid: string;
          fullName: string;
          email: string | null;
          phoneNumber: string | null;
          region: string | null;
          district: string | null;
          neighborhood?: string | null;
          jshshir?: string | null;
          employmentStatus?: string | null;
          attachedOrg?: string | null;
          listSource?: string | null;
          sourceIndex?: number | null;
          hasPassword?: boolean;
          profession: string | null;
          skills: string[];
          bio: string | null;
          isVerified: boolean;
          verificationStatus: string;
          isBlocked: boolean;
          blockReason: string | null;
          rating: number;
          reviewCount: number;
          completedJobs: number;
          totalEarnings?: number;
          monthlyEarnings?: number;
          avgPerJob?: number;
          isOnline: boolean;
          acceptanceRate: number;
          totalOffers: number;
          acceptedOffers: number;
          rejectedOffers: number;
          activeOrderId: string | null;
          createdAt: string;
        }>;
        sverka?: {
          rows: Array<{
            index: number;
            neighborhood: string;
            svodNeedy: number;
            listNeedy: number;
            diff: number;
            womenCount: number;
            menCount: number;
          }>;
          totals: {
            svodNeedy: number;
            listNeedy: number;
            diff: number;
            womenCount: number;
            menCount: number;
          } | null;
        } | null;
      }>('/admin/workers');
    },
    async exportWorkersExcel(params?: { search?: string; lang?: string }) {
      const query = stringifyParams({
        search: params?.search?.trim() || undefined,
        lang: params?.lang || undefined,
      });
      const token = getAccessToken();
      const res = await fetch(`${API_BASE}/admin/workers/export${toQuery(query)}`, {
        method: 'GET',
        credentials: 'include',
        headers: {
          'X-Requested-With': 'XMLHttpRequest',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      if (!res.ok) {
        const raw = await res.text();
        let message = raw.trim() || `Export ${res.status}`;
        try {
          const body = JSON.parse(raw) as { message?: unknown };
          if (body?.message) message = Array.isArray(body.message) ? body.message.join(', ') : String(body.message);
        } catch {
          /* plain-text error body */
        }
        throw new Error(message);
      }
      const blob = await res.blob();
      const disposition = res.headers.get('Content-Disposition') || '';
      const match = /filename="?([^"]+)"?/i.exec(disposition);
      const filename = match?.[1] || `mehrli-qollar-ishchilar-${new Date().toISOString().slice(0, 10)}.xlsx`;
      const count = Number(res.headers.get('X-Export-Count') || 0);
      return { blob, filename, count };
    },
    employers() {
      return apiRequest<{
        employers: Array<{
          uid: string;
          fullName: string;
          companyName: string | null;
          email: string | null;
          phoneNumber: string | null;
          region: string | null;
          district: string | null;
          bio: string | null;
          telegram: string | null;
          telegramVerified: boolean;
          isVerified: boolean;
          verificationStatus: string;
          isBlocked: boolean;
          blockReason: string | null;
          rating: number;
          reviewCount: number;
          ordersCount: number;
          completedJobs?: number;
          totalEarnings?: number;
          monthlyEarnings?: number;
          avgPerJob?: number;
          createdAt: string;
        }>;
      }>('/admin/employers');
    },
    createPerson(body: {
      fullName: string;
      phoneNumber: string;
      role: 'worker' | 'employer';
      email?: string | null;
      password?: string;
      region?: string;
      district?: string | null;
      neighborhood?: string | null;
      jshshir?: string | null;
      employmentStatus?: string | null;
      attachedOrg?: string | null;
      profession?: string | null;
      skills?: string[] | string;
      companyName?: string | null;
      bio?: string | null;
      isVerified?: boolean;
    }) {
      return apiRequest<{ success: true; user: Record<string, unknown> }>('/admin/people', {
        method: 'POST',
        body: JSON.stringify(body),
      });
    },
    updateUser(
      id: string,
      body: {
        fullName?: string;
        phoneNumber?: string | null;
        email?: string | null;
        role?: 'worker' | 'employer' | 'admin' | 'super_admin';
        region?: string;
        district?: string | null;
        neighborhood?: string | null;
        jshshir?: string | null;
        employmentStatus?: string | null;
        attachedOrg?: string | null;
        profession?: string | null;
        skills?: string[] | string;
        companyName?: string | null;
        bio?: string | null;
        isVerified?: boolean;
        isBlocked?: boolean;
        blockReason?: string | null;
      },
    ) {
      return apiRequest<{ success: true; user: Record<string, unknown> }>(`/admin/users/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      });
    },
    deleteUser(id: string) {
      return apiRequest<{ success: true }>(`/admin/users/${id}`, { method: 'DELETE' });
    },
    setUserBlock(id: string, isBlocked: boolean, reason?: string) {
      return apiRequest<{ success: true; isBlocked: boolean; blockReason: string | null }>(
        `/admin/users/${id}/block`,
        { method: 'PATCH', body: JSON.stringify({ isBlocked, reason }) },
      );
    },
    listSos() {
      return apiRequest<{ incidents: SosIncident[] }>('/admin/sos');
    },
    updateSos(id: string, status: 'yangi' | 'korilmoqda' | 'yopildi', adminNote?: string) {
      return apiRequest<{ success: true; status: string }>(`/admin/sos/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, adminNote }),
      });
    },
    getTariffs() {
      return apiRequest<{
        rates: TariffRate[];
        history: Array<{
          id: string;
          serviceType: string;
          durationType: string;
          oldRateSom: number;
          newRateSom: number;
          changedBy: string | null;
          changedByName: string | null;
          changedAt: string;
        }>;
      }>('/admin/tariffs');
    },
    updateTariff(body: { serviceType: YandexServiceType; durationType: YandexDurationType; rateSom: number }) {
      return apiRequest<{ success: true }>('/admin/tariffs', {
        method: 'PUT',
        body: JSON.stringify(body),
      });
    },
    getMatchingSettings() {
      return apiRequest<MatchingSettings>('/admin/matching-settings');
    },
    updateMatchingSettings(body: Partial<MatchingSettings>) {
      return apiRequest<MatchingSettings>('/admin/matching-settings', {
        method: 'PUT',
        body: JSON.stringify(body),
      });
    },
    listOrgSubscriptions() {
      return apiRequest<{ subscriptions: OrgSubscription[] }>('/admin/organizations/subscriptions');
    },
    createOrgSubscription(body: {
      employerId: string;
      companyName: string;
      planName: string;
      annualPriceSom: number;
      status?: 'active' | 'pending' | 'expired' | 'cancelled';
    }) {
      return apiRequest<OrgSubscription>('/admin/organizations/subscriptions', {
        method: 'POST',
        body: JSON.stringify(body),
      });
    },
    updateOrgSubscription(id: string, status: 'active' | 'pending' | 'expired' | 'cancelled') {
      return apiRequest<{ success: true; status: string }>(`/admin/organizations/subscriptions/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
    },
    analytics() {
      return apiRequest<AdminAnalyticsData>('/admin/analytics');
    },
    auditLogs() {
      return apiRequest<{ logs: AdminAuditLog[] }>('/admin/audit-logs');
    },
    brigades: {
      list() {
        return apiRequest<{ brigades: Brigade[] }>('/admin/brigades');
      },
      create(body: {
        name: string;
        leaderId?: string | null;
        leaderName: string;
        leaderPhone?: string | null;
        district: string;
        serviceType: YandexServiceType;
        specialtyNote?: string | null;
        memberCount: number;
        isVerified?: boolean;
        isActive?: boolean;
      }) {
        return apiRequest<{ brigade: Brigade }>('/admin/brigades', {
          method: 'POST',
          body: JSON.stringify(body),
        });
      },
      update(
        id: string,
        body: Partial<{
          name: string;
          leaderId: string | null;
          leaderName: string;
          leaderPhone: string | null;
          district: string;
          serviceType: YandexServiceType;
          specialtyNote: string | null;
          memberCount: number;
          isVerified: boolean;
          isActive: boolean;
        }>,
      ) {
        return apiRequest<{ brigade: Brigade }>(`/admin/brigades/${id}`, {
          method: 'PATCH',
          body: JSON.stringify(body),
        });
      },
      remove(id: string) {
        return apiRequest<{ success: true }>(`/admin/brigades/${id}`, {
          method: 'DELETE',
        });
      },
    },
  },
};
