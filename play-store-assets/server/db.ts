import { DatabaseSync } from 'node:sqlite';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { runMigrations } from './migrations';

export type UserRole = 'worker' | 'employer' | 'admin' | 'super_admin';

export interface StoredUser {
  id: string;
  email: string | null;
  phoneNumber: string | null;
  telegramId?: string | null;
  passwordHash: string | null;
  pinHash?: string | null;
  fullName: string;
  firstName: string | null;
  lastName: string | null;
  role: UserRole;
  region: string;
  district: string | null;
  neighborhood: string | null;
  jshshir?: string | null;
  listSource?: string | null;
  employmentStatus?: string | null;
  attachedOrg?: string | null;
  sourceIndex?: number | null;
  bio: string | null;
  skills: string[];
  profession: string | null;
  educationLevel: string | null;
  photoUrl: string | null;
  coverUrl: string | null;
  telegram: string | null;
  languages: string[];
  availability: string;
  lookingForWork: boolean;
  professionalSummary: string | null;
  preferredContact: string | null;
  experienceLevel: string | null;
  isPremium: boolean;
  isVerified: boolean;
  verificationStatus: string;
  rating: number;
  reviewCount: number;
  completedJobs: number;
  education: unknown[];
  experience: unknown[];
  certificates: unknown[];
  portfolio: unknown[];
  resumeTemplate: string;
  personalInfo: Record<string, unknown> | null;
  coreIndicators: Record<string, unknown> | null;
  latitude: number | null;
  longitude: number | null;
  locationUpdatedAt: string | null;
  locationSharingEnabled: boolean;
  companyName: string | null;
  businessType: string | null;
  industry: string | null;
  registrationNumber: string | null;
  tin: string | null;
  website: string | null;
  foundedYear: string | null;
  employeeCount: string | null;
  officeAddress: string | null;
  companyGallery: unknown[];
  companyDocuments: unknown[];
  recruiterContacts: unknown[];
  violationCount: number;
  riskScore: number;
  isBlocked: boolean;
  blockReason: string | null;
  trustScore: number;
  behaviorFlags: string[];
  sessionValidAfter: string | null;
  createdAt: string;
  updatedAt: string;
  lastActive: string;
}

export interface StoredJob {
  id: string;
  title: string;
  description: string | null;
  employerId: string;
  employerName: string | null;
  category: string | null;
  region: string | null;
  district: string | null;
  neighborhood: string | null;
  salary: number | null;
  price: number | null;
  salaryType: string | null;
  workType: string | null;
  scheduledAt: string | null;
  status: 'active' | 'closed' | 'draft' | 'open';
  isPromoted: boolean;
  requirements: string[];
  images: string[];
  createdAt: string;
  updatedAt: string;
}

export interface StoredServicePost {
  id: string;
  workerId: string;
  workerName: string | null;
  title: string;
  description: string | null;
  category: string | null;
  price: number | null;
  expectedPrice: number | null;
  priceType: string | null;
  region: string | null;
  district: string | null;
  images: string[];
  isActive: boolean;
  status: 'active' | 'inactive' | 'pending';
  createdAt: string;
  updatedAt: string;
}

export interface StoredApplication {
  id: string;
  jobId: string;
  workerId: string;
  employerId: string;
  workerName: string | null;
  jobTitle: string | null;
  message: string | null;
  coverLetter: string | null;
  status:
    | 'pending'
    | 'accepted'
    | 'rejected'
    | 'withdrawn'
    | 'completed'
    | 'on_the_way'
    | 'started'
    | 'cancelled'
    | 'disputed'
    | 'matching'
    | 'offer_sent';
  acceptedAt: string | null;
  completedAt: string | null;
  reviewed: boolean;
  employerReviewed?: boolean;
  workerReviewed?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StoredContract {
  id: string;
  jobId: string | null;
  workerId: string;
  employerId: string;
  workerName: string | null;
  employerName: string | null;
  jobTitle: string | null;
  salary: number | null;
  amount: number | null;
  startDate: string | null;
  endDate: string | null;
  status: string;
  terms: string | null;
  signedByWorker: boolean;
  signedByEmployer: boolean;
  workerSigned: boolean;
  employerSigned: boolean;
  adminApproved: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StoredNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: string;
  read: boolean;
  link: string | null;
  createdAt: string;
}

export interface StoredMessage {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  text: string;
  message: string;
  read: boolean;
  delivered: boolean;
  status: string;
  jobId: string | null;
  contractId: string | null;
  createdAt: string;
}

export interface StoredReview {
  id: string;
  reviewerId: string;
  revieweeId: string;
  reviewerName: string | null;
  rating: number;
  comment: string | null;
  contractId: string | null;
  applicationId: string | null;
  createdAt: string;
}

export interface StoredSavedJob {
  id: string;
  userId: string;
  jobId: string;
  createdAt: string;
}

export interface StoredDispute {
  id: string;
  contractId: string;
  openedById: string;
  reason: string;
  status: 'pending' | 'resolved' | 'rejected';
  resolution: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StoredVerification {
  id: string;
  userId: string;
  userName: string | null;
  accountType: string;
  documentType: string;
  documentUrl: string;
  idPhotoUrl: string;
  selfieUrl: string;
  addressProofUrl?: string;
  passportData?: Record<string, unknown>;
  documentChecks?: Record<string, unknown>;
  status: string;
  reviewedBy: string | null;
  reviewNote: string | null;
  adminNotes: string | null;
  rejectionReason: string | null;
  approvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StoredUpload {
  key: string;
  userId: string;
  filename: string;
  mimeType: string;
  originalName: string;
  data: Buffer;
  createdAt: string;
}

export interface StoredAuthNonce {
  nonce: string;
  state: string | null;
  codeVerifier: string | null;
  payload: Record<string, unknown> | null;
  expiresAt: string;
  used: boolean;
  createdAt: string;
}

export const nowIso = () => new Date().toISOString();

export function normalizePhone(input: string): string {
  const digits = (input || '').replace(/\D/g, '');
  if (digits.startsWith('998') && digits.length === 12) return `+${digits}`;
  if (digits.length === 9) return `+998${digits}`;
  const trimmed = (input || '').trim();
  return trimmed.startsWith('+') ? trimmed : digits ? `+${digits}` : '';
}

export function normalizeEmail(input: string): string {
  return (input || '').trim().toLowerCase();
}

export function splitName(fullName: string): { firstName: string; lastName: string; fullName: string } {
  const cleaned = (fullName || '').trim().replace(/\s+/g, ' ');
  const parts = cleaned.split(' ').filter(Boolean);
  return {
    firstName: parts[0] || '',
    lastName: parts.slice(1).join(' '),
    fullName: cleaned || 'Foydalanuvchi',
  };
}

export function makeUser(
  partial: Partial<StoredUser> & { id: string; fullName: string; role: UserRole },
): StoredUser {
  const split = splitName(partial.fullName);
  const ts = nowIso();
  return {
    email: null,
    phoneNumber: null,
    telegramId: null,
    passwordHash: null,
    pinHash: null,
    firstName: partial.firstName ?? (split.firstName || null),
    lastName: partial.lastName ?? (split.lastName || null),
    region: 'Samarqand viloyati',
    district: 'samarkand_city',
    neighborhood: null,
    bio: null,
    skills: [],
    profession: null,
    educationLevel: null,
    photoUrl: null,
    coverUrl: null,
    telegram: null,
    languages: ["O'zbek"],
    availability: 'available',
    lookingForWork: true,
    professionalSummary: null,
    preferredContact: 'phone',
    experienceLevel: 'intermediate',
    isPremium: false,
    isVerified: false,
    verificationStatus: 'none',
    rating: 0,
    reviewCount: 0,
    completedJobs: 0,
    education: [],
    experience: [],
    certificates: [],
    portfolio: [],
    resumeTemplate: 'professional',
    personalInfo: null,
    coreIndicators: null,
    latitude: null,
    longitude: null,
    locationUpdatedAt: null,
    locationSharingEnabled: false,
    companyName: null,
    businessType: null,
    industry: null,
    registrationNumber: null,
    tin: null,
    website: null,
    foundedYear: null,
    employeeCount: null,
    officeAddress: null,
    companyGallery: [],
    companyDocuments: [],
    recruiterContacts: [],
    violationCount: 0,
    riskScore: 0,
    isBlocked: false,
    blockReason: null,
    trustScore: 100,
    behaviorFlags: [],
    sessionValidAfter: null,
    createdAt: ts,
    updatedAt: ts,
    lastActive: ts,
    jshshir: null,
    listSource: null,
    employmentStatus: null,
    attachedOrg: null,
    sourceIndex: null,
    ...partial,
  };
}

export interface ToyloqSverkaRow {
  index: number;
  mfy: string;
  svodNeedy: number;
  listNeedy: number;
  diff: number;
  womenCount: number;
  menCount: number;
}

export interface ToyloqSverkaSummary {
  rows: ToyloqSverkaRow[];
  totals: {
    svodNeedy: number;
    listNeedy: number;
    diff: number;
    womenCount: number;
    menCount: number;
  } | null;
}

interface WorkersListsPayload {
  contacts?: Array<{
    sourceIndex: number;
    fullName: string;
    phoneNumber: string;
  }>;
  toyloqWomen?: Array<{
    sourceIndex: number;
    districtName: string;
    neighborhood: string;
    fullName: string;
    jshshir: string;
    employmentStatus: string;
    attachedOrg: string;
  }>;
  sverka?: ToyloqSverkaSummary;
}

export function loadToyloqSverkaSummary(): ToyloqSverkaSummary {
  const listsPath = resolve(process.cwd(), 'server/data/workers-lists.json');
  if (!existsSync(listsPath)) return { rows: [], totals: null };
  try {
    const parsed = JSON.parse(readFileSync(listsPath, 'utf8')) as WorkersListsPayload;
    return parsed.sverka ?? { rows: [], totals: null };
  } catch {
    return { rows: [], totals: null };
  }
}

function mapDistrictId(raw?: string): string {
  const s = (raw || '').toLowerCase();
  if (s.includes('urgut')) return 'urgut';
  if (s.includes('jomboy')) return 'jomboy';
  if (s.includes('kattaqo')) return 'kattakurgan';
  if (s.includes('pastdarg')) return 'pastdargom';
  if (s.includes('bulung')) return 'bulungur';
  if (s.includes('oqdaryo')) return 'oqdaryo';
  if (s.includes('payariq')) return 'payariq';
  if (s.includes('ishti')) return 'ishtixon';
  if (s.includes('narpay')) return 'narpay';
  if (s.includes('nurobod')) return 'nurobod';
  if (s.includes('paxta')) return 'paxtachi';
  if (s.includes("qo'shrabot") || s.includes('qoshrabot')) return 'qoshrabot';
  if (s.includes('toyloq')) return 'toyloq';
  return 'samarkand_city';
}

const DEFAULT_DB_PATH = resolve(process.cwd(), process.env.SQLITE_DB_PATH || 'data/mehrli_qollar.db');

export class AppDatabase {
  public readonly sqlite: DatabaseSync;
  public readonly dbPath: string;

  constructor(dbPath = DEFAULT_DB_PATH) {
    this.dbPath = dbPath;
    if (dbPath !== ':memory:') {
      const dir = dirname(dbPath);
      if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    }
    this.sqlite = new DatabaseSync(dbPath);
    this.initSchema();
    this.seedIfEmpty();
    this.seedImportedWorkers();
    this.seedImportedEmployersAndReviews();
    this.seedImportedEarningsV3();
    this.seedWorkers6500kV4();
    this.seedWorkersOrdersAndZeroEarningsV5();
    this.seedBrigadesV6();
    this.seedWorkersListsV7();
  }

  private initSchema() {
    this.sqlite.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;

      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE,
        phone_number TEXT,
        password_hash TEXT,
        full_name TEXT NOT NULL,
        first_name TEXT,
        last_name TEXT,
        role TEXT NOT NULL CHECK(role IN ('worker','employer','admin','super_admin')),
        region TEXT NOT NULL DEFAULT 'Samarqand viloyati',
        district TEXT,
        is_verified INTEGER NOT NULL DEFAULT 0,
        verification_status TEXT NOT NULL DEFAULT 'none',
        is_blocked INTEGER NOT NULL DEFAULT 0,
        rating REAL NOT NULL DEFAULT 0,
        review_count INTEGER NOT NULL DEFAULT 0,
        completed_jobs INTEGER NOT NULL DEFAULT 0,
        session_valid_after TEXT,
        profile_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE(phone_number, role)
      );

      CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
      CREATE INDEX IF NOT EXISTS idx_users_region_district ON users(region, district);

      CREATE TABLE IF NOT EXISTS jobs (
        id TEXT PRIMARY KEY,
        employer_id TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'active',
        region TEXT,
        data_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (employer_id) REFERENCES users(id) ON DELETE CASCADE
      );
      CREATE INDEX IF NOT EXISTS idx_jobs_employer ON jobs(employer_id);
      CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);

      CREATE TABLE IF NOT EXISTS service_posts (
        id TEXT PRIMARY KEY,
        worker_id TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'active',
        data_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (worker_id) REFERENCES users(id) ON DELETE CASCADE
      );
      CREATE INDEX IF NOT EXISTS idx_service_posts_worker ON service_posts(worker_id);

      CREATE TABLE IF NOT EXISTS applications (
        id TEXT PRIMARY KEY,
        job_id TEXT NOT NULL,
        worker_id TEXT NOT NULL,
        employer_id TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        data_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
        FOREIGN KEY (worker_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (employer_id) REFERENCES users(id) ON DELETE CASCADE
      );
      CREATE INDEX IF NOT EXISTS idx_applications_job ON applications(job_id);
      CREATE INDEX IF NOT EXISTS idx_applications_worker ON applications(worker_id);
      CREATE INDEX IF NOT EXISTS idx_applications_employer ON applications(employer_id);

      CREATE TABLE IF NOT EXISTS contracts (
        id TEXT PRIMARY KEY,
        job_id TEXT,
        worker_id TEXT NOT NULL,
        employer_id TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'draft',
        data_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (worker_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (employer_id) REFERENCES users(id) ON DELETE CASCADE
      );
      CREATE INDEX IF NOT EXISTS idx_contracts_worker ON contracts(worker_id);
      CREATE INDEX IF NOT EXISTS idx_contracts_employer ON contracts(employer_id);

      CREATE TABLE IF NOT EXISTS reviews (
        id TEXT PRIMARY KEY,
        reviewer_id TEXT NOT NULL,
        reviewee_id TEXT NOT NULL,
        data_json TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_reviews_reviewee ON reviews(reviewee_id);

      CREATE TABLE IF NOT EXISTS saved_jobs (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        job_id TEXT NOT NULL,
        created_at TEXT NOT NULL,
        UNIQUE(user_id, job_id)
      );
      CREATE INDEX IF NOT EXISTS idx_saved_jobs_user ON saved_jobs(user_id);

      CREATE TABLE IF NOT EXISTS notifications (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        read INTEGER NOT NULL DEFAULT 0,
        data_json TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);

      CREATE TABLE IF NOT EXISTS chat_messages (
        id TEXT PRIMARY KEY,
        sender_id TEXT NOT NULL,
        receiver_id TEXT NOT NULL,
        data_json TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_chat_pair ON chat_messages(sender_id, receiver_id);

      CREATE TABLE IF NOT EXISTS disputes (
        id TEXT PRIMARY KEY,
        contract_id TEXT NOT NULL,
        opened_by_id TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        data_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS verification_requests (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        data_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_verifications_user ON verification_requests(user_id);

      CREATE TABLE IF NOT EXISTS payments (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        data_json TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS activity_logs (
        id TEXT PRIMARY KEY,
        user_id TEXT,
        data_json TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS system_logs (
        id TEXT PRIMARY KEY,
        user_id TEXT,
        data_json TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS uploads (
        key TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        filename TEXT NOT NULL,
        mime_type TEXT NOT NULL,
        original_name TEXT NOT NULL,
        data BLOB NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS kv_settings (
        key TEXT PRIMARY KEY,
        value_json TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS auth_nonces (
        nonce TEXT PRIMARY KEY,
        state TEXT UNIQUE,
        code_verifier TEXT,
        payload_json TEXT,
        expires_at TEXT NOT NULL,
        used INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_auth_nonces_state ON auth_nonces(state);
      CREATE INDEX IF NOT EXISTS idx_auth_nonces_expires ON auth_nonces(expires_at);
    `);

    // Non-breaking column migration for existing SQLite databases
    const userCols = this.sqlite.prepare('PRAGMA table_info(users)').all() as Array<{ name?: string }>;
    const hasTelegramId = userCols.some((c) => c.name === 'telegram_id');
    if (!hasTelegramId) {
      this.sqlite.exec('ALTER TABLE users ADD COLUMN telegram_id TEXT');
    }
    const hasPinHash = userCols.some((c) => c.name === 'pin_hash');
    if (!hasPinHash) {
      this.sqlite.exec('ALTER TABLE users ADD COLUMN pin_hash TEXT');
    }
    this.sqlite.exec(
      'CREATE UNIQUE INDEX IF NOT EXISTS idx_users_telegram_id ON users(telegram_id) WHERE telegram_id IS NOT NULL',
    );

    const schemaRow = this.sqlite
      .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'users'")
      .get() as { sql?: string } | undefined;
    if (schemaRow?.sql && /phone_number\s+TEXT\s+UNIQUE/i.test(schemaRow.sql)) {
      this.sqlite.exec('PRAGMA foreign_keys = OFF');
      this.sqlite.exec('BEGIN IMMEDIATE');
      try {
        this.sqlite.exec(`
          CREATE TABLE users_new (
            id TEXT PRIMARY KEY,
            email TEXT UNIQUE,
            phone_number TEXT,
            password_hash TEXT,
            full_name TEXT NOT NULL,
            first_name TEXT,
            last_name TEXT,
            role TEXT NOT NULL CHECK(role IN ('worker','employer','admin','super_admin')),
            region TEXT NOT NULL DEFAULT 'Samarqand viloyati',
            district TEXT,
            is_verified INTEGER NOT NULL DEFAULT 0,
            verification_status TEXT NOT NULL DEFAULT 'none',
            is_blocked INTEGER NOT NULL DEFAULT 0,
            rating REAL NOT NULL DEFAULT 0,
            review_count INTEGER NOT NULL DEFAULT 0,
            completed_jobs INTEGER NOT NULL DEFAULT 0,
            session_valid_after TEXT,
            profile_json TEXT NOT NULL,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            telegram_id TEXT,
            pin_hash TEXT,
            UNIQUE(phone_number, role)
          );
          INSERT INTO users_new (
            id, email, phone_number, password_hash, full_name, first_name, last_name,
            role, region, district, is_verified, verification_status, is_blocked,
            rating, review_count, completed_jobs, session_valid_after, profile_json,
            created_at, updated_at, telegram_id, pin_hash
          )
          SELECT
            id, email, phone_number, password_hash, full_name, first_name, last_name,
            role, region, district, is_verified, verification_status, is_blocked,
            rating, review_count, completed_jobs, session_valid_after, profile_json,
            created_at, updated_at, telegram_id, pin_hash
          FROM users;
          DROP TABLE users;
          ALTER TABLE users_new RENAME TO users;
          CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
          CREATE INDEX IF NOT EXISTS idx_users_region_district ON users(region, district);
          CREATE UNIQUE INDEX IF NOT EXISTS idx_users_telegram_id ON users(telegram_id) WHERE telegram_id IS NOT NULL;
        `);
        this.sqlite.exec('COMMIT');
      } catch (err) {
        try {
          this.sqlite.exec('ROLLBACK');
        } catch {
          /* ignore rollback failure */
        }
        throw err;
      } finally {
        this.sqlite.exec('PRAGMA foreign_keys = ON');
      }
    }

    runMigrations(this.sqlite);
  }

  private rowToUser(row: Record<string, unknown> | undefined): StoredUser | null {
    if (!row) return null;
    const parsed = JSON.parse(String(row.profile_json)) as StoredUser;
    return {
      ...parsed,
      id: String(row.id),
      email: row.email == null ? null : String(row.email),
      phoneNumber: row.phone_number == null ? null : String(row.phone_number),
      telegramId: row.telegram_id == null ? (parsed.telegramId ?? null) : String(row.telegram_id),
      passwordHash: row.password_hash == null ? null : String(row.password_hash),
      pinHash: row.pin_hash == null ? (parsed.pinHash ?? null) : String(row.pin_hash),
      fullName: String(row.full_name),
      firstName: row.first_name == null ? null : String(row.first_name),
      lastName: row.last_name == null ? null : String(row.last_name),
      role: String(row.role) as UserRole,
      region: String(row.region ?? ''),
      district: row.district == null ? null : String(row.district),
      isVerified: Boolean(row.is_verified),
      verificationStatus: String(row.verification_status ?? 'none'),
      isBlocked: Boolean(row.is_blocked),
      rating: Number(row.rating ?? 0),
      reviewCount: Number(row.review_count ?? 0),
      completedJobs: Number(row.completed_jobs ?? 0),
      sessionValidAfter: row.session_valid_after == null ? null : String(row.session_valid_after),
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    };
  }

  upsertUser(user: StoredUser): StoredUser {
    const email = user.email ? normalizeEmail(user.email) : null;
    const phone = user.phoneNumber ? normalizePhone(user.phoneNumber) : null;
    const telegramId = user.telegramId ? String(user.telegramId).trim() : null;
    const normalized: StoredUser = {
      ...user,
      email: email || null,
      phoneNumber: phone || null,
      telegramId: telegramId || null,
      updatedAt: user.updatedAt || nowIso(),
    };
    const { passwordHash: _ignoredInJson, pinHash: _ignoredPinInJson, ...profileWithoutHash } = normalized;
    this.sqlite
      .prepare(
        `INSERT INTO users (
          id, email, phone_number, telegram_id, password_hash, pin_hash, full_name, first_name, last_name,
          role, region, district, is_verified, verification_status, is_blocked,
          rating, review_count, completed_jobs, session_valid_after, profile_json, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          email = excluded.email,
          phone_number = excluded.phone_number,
          telegram_id = excluded.telegram_id,
          password_hash = excluded.password_hash,
          pin_hash = excluded.pin_hash,
          full_name = excluded.full_name,
          first_name = excluded.first_name,
          last_name = excluded.last_name,
          role = excluded.role,
          region = excluded.region,
          district = excluded.district,
          is_verified = excluded.is_verified,
          verification_status = excluded.verification_status,
          is_blocked = excluded.is_blocked,
          rating = excluded.rating,
          review_count = excluded.review_count,
          completed_jobs = excluded.completed_jobs,
          session_valid_after = excluded.session_valid_after,
          profile_json = excluded.profile_json,
          updated_at = excluded.updated_at`,
      )
      .run(
        normalized.id,
        normalized.email,
        normalized.phoneNumber,
        normalized.telegramId,
        normalized.passwordHash,
        normalized.pinHash ?? null,
        normalized.fullName,
        normalized.firstName,
        normalized.lastName,
        normalized.role,
        normalized.region,
        normalized.district,
        normalized.isVerified ? 1 : 0,
        normalized.verificationStatus,
        normalized.isBlocked ? 1 : 0,
        normalized.rating,
        normalized.reviewCount,
        normalized.completedJobs,
        normalized.sessionValidAfter,
        JSON.stringify(profileWithoutHash),
        normalized.createdAt,
        normalized.updatedAt,
      );

    if (normalized.role === 'worker') {
      const kycFlag = normalized.isVerified && normalized.verificationStatus === 'verified' ? 1 : 0;
      const existingWorkerState = this.sqlite
        .prepare('SELECT worker_id FROM ishchi_holati WHERE worker_id = ?')
        .get(normalized.id) as { worker_id?: string } | undefined;
      if (existingWorkerState) {
        this.sqlite
          .prepare(
            `UPDATE ishchi_holati
             SET kyc_verified = ?,
                 is_online = CASE WHEN ? = 1 OR ? = 0 THEN 0 ELSE is_online END,
                 updated_at = ?
             WHERE worker_id = ?`,
          )
          .run(kycFlag, normalized.isBlocked ? 1 : 0, kycFlag, normalized.updatedAt, normalized.id);
      } else {
        const services = Array.from(
          new Set([normalized.profession, ...normalized.skills].filter(Boolean) as string[]),
        );
        const latB = normalized.latitude != null ? Math.floor(normalized.latitude * 100) : null;
        const lngB = normalized.longitude != null ? Math.floor(normalized.longitude * 100) : null;
        this.sqlite
          .prepare(
            `INSERT OR IGNORE INTO ishchi_holati (
               worker_id, is_online, kyc_verified, service_types, radius_km,
               lat, lng, lat_bucket, lng_bucket, active_order_id, background_consent,
               acceptance_rate, total_offers, accepted_offers, rejected_offers, last_activity_at, updated_at
             ) VALUES (?, 0, ?, ?, 15, ?, ?, ?, ?, NULL, 0, 1.0, 0, 0, 0, ?, ?)`,
          )
          .run(
            normalized.id,
            kycFlag,
            JSON.stringify(services),
            normalized.latitude,
            normalized.longitude,
            latB,
            lngB,
            normalized.lastActive || normalized.updatedAt,
            normalized.updatedAt,
          );
      }
    }

    return normalized;
  }

  getUserById(id: string): StoredUser | null {
    const row = this.sqlite.prepare('SELECT * FROM users WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    return this.rowToUser(row);
  }

  getUserByEmail(email: string): StoredUser | null {
    const normalized = normalizeEmail(email);
    if (!normalized) return null;
    const row = this.sqlite.prepare('SELECT * FROM users WHERE lower(email) = ?').get(normalized) as
      | Record<string, unknown>
      | undefined;
    return this.rowToUser(row);
  }

  getUserByPhone(phone: string): StoredUser | null {
    const normalized = normalizePhone(phone);
    if (!normalized) return null;
    const row = this.sqlite
      .prepare(
        `SELECT * FROM users
         WHERE phone_number = ? OR phone_number = ?
         ORDER BY (password_hash IS NOT NULL) DESC, created_at ASC
         LIMIT 1`,
      )
      .get(normalized, phone.trim()) as Record<string, unknown> | undefined;
    return this.rowToUser(row);
  }

  getUserByPhoneAndRole(phone: string, role: UserRole): StoredUser | null {
    const normalized = normalizePhone(phone);
    if (!normalized) return null;
    const row = this.sqlite
      .prepare(
        `SELECT * FROM users
         WHERE (phone_number = ? OR phone_number = ?) AND role = ?
         LIMIT 1`,
      )
      .get(normalized, phone.trim(), role) as Record<string, unknown> | undefined;
    return this.rowToUser(row);
  }

  getUserByTelegramId(telegramId: string): StoredUser | null {
    const clean = String(telegramId || '').trim();
    if (!clean) return null;
    const row = this.sqlite
      .prepare('SELECT * FROM users WHERE telegram_id = ?')
      .get(clean) as Record<string, unknown> | undefined;
    return this.rowToUser(row);
  }

  getUserByJshshir(rawJshshir: string): StoredUser | null {
    const digits = String(rawJshshir || '').replace(/\D/g, '');
    if (digits.length < 14) return null;
    const rows = this.sqlite
      .prepare(
        `SELECT * FROM users
         WHERE role = 'worker' AND profile_json LIKE ?`,
      )
      .all(`%${digits}%`) as Array<Record<string, unknown>>;
    for (const row of rows) {
      const user = this.rowToUser(row);
      if (!user) continue;
      const userJshshir = String(
        user.jshshir ||
          (user.personalInfo && typeof user.personalInfo === 'object'
            ? (user.personalInfo as Record<string, unknown>).jshshir
            : '') ||
          '',
      ).replace(/\D/g, '');
      if (userJshshir === digits) return user;
    }
    return null;
  }

  // --- AUTH NONCES (Single-use Telegram OIDC replay protection) ---
  createAuthNonce(input: {
    nonce: string;
    state?: string | null;
    codeVerifier?: string | null;
    payload?: Record<string, unknown> | null;
    ttlMs?: number;
  }): StoredAuthNonce {
    const now = nowIso();
    const expiresAt = new Date(Date.now() + (input.ttlMs ?? 10 * 60_000)).toISOString();
    // Prune expired or used records periodically
    this.sqlite.prepare('DELETE FROM auth_nonces WHERE expires_at <= ? OR used = 1').run(now);
    this.sqlite
      .prepare(
        `INSERT INTO auth_nonces (nonce, state, code_verifier, payload_json, expires_at, used, created_at)
         VALUES (?, ?, ?, ?, ?, 0, ?)`,
      )
      .run(
        input.nonce,
        input.state ?? null,
        input.codeVerifier ?? null,
        input.payload ? JSON.stringify(input.payload) : null,
        expiresAt,
        now,
      );
    return {
      nonce: input.nonce,
      state: input.state ?? null,
      codeVerifier: input.codeVerifier ?? null,
      payload: input.payload ?? null,
      expiresAt,
      used: false,
      createdAt: now,
    };
  }

  private mapNonceRow(row: Record<string, unknown> | undefined): StoredAuthNonce | null {
    if (!row) return null;
    let payload: Record<string, unknown> | null = null;
    if (row.payload_json) {
      try {
        payload = JSON.parse(String(row.payload_json)) as Record<string, unknown>;
      } catch {
        payload = null;
      }
    }
    return {
      nonce: String(row.nonce),
      state: row.state == null ? null : String(row.state),
      codeVerifier: row.code_verifier == null ? null : String(row.code_verifier),
      payload,
      expiresAt: String(row.expires_at),
      used: Boolean(row.used),
      createdAt: String(row.created_at),
    };
  }

  consumeAuthNonceByNonce(nonce: string): StoredAuthNonce | null {
    const clean = String(nonce || '').trim();
    if (!clean) return null;
    const now = nowIso();
    const row = this.sqlite
      .prepare('SELECT * FROM auth_nonces WHERE nonce = ? AND used = 0 AND expires_at > ?')
      .get(clean, now) as Record<string, unknown> | undefined;
    if (!row) return null;
    const res = this.sqlite
      .prepare('UPDATE auth_nonces SET used = 1 WHERE nonce = ? AND used = 0 AND expires_at > ?')
      .run(clean, now);
    if (!res.changes) return null;
    return this.mapNonceRow(row);
  }

  consumeAuthNonceByState(state: string): StoredAuthNonce | null {
    const clean = String(state || '').trim();
    if (!clean) return null;
    const now = nowIso();
    const row = this.sqlite
      .prepare('SELECT * FROM auth_nonces WHERE state = ? AND used = 0 AND expires_at > ?')
      .get(clean, now) as Record<string, unknown> | undefined;
    if (!row) return null;
    const res = this.sqlite
      .prepare('UPDATE auth_nonces SET used = 1 WHERE state = ? AND used = 0 AND expires_at > ?')
      .run(clean, now);
    if (!res.changes) return null;
    return this.mapNonceRow(row);
  }

  findUserByIdentifier(identifier: string): StoredUser | null {
    const trimmed = (identifier || '').trim();
    if (!trimmed) return null;
    if (trimmed.includes('@')) {
      return this.getUserByEmail(trimmed);
    }
    const digits = trimmed.replace(/\D/g, '');
    if (!trimmed.startsWith('+') && digits.length >= 14) {
      const byJshshir = this.getUserByJshshir(digits);
      if (byJshshir) return byJshshir;
    }
    return this.getUserByPhone(trimmed) || this.getUserByEmail(trimmed);
  }

  listUsers(): StoredUser[] {
    const rows = this.sqlite.prepare('SELECT * FROM users ORDER BY created_at DESC').all() as Array<
      Record<string, unknown>
    >;
    return rows.map((r) => this.rowToUser(r)!).filter(Boolean);
  }

  deleteUser(id: string): void {
    const now = nowIso();
    this.sqlite.exec('BEGIN IMMEDIATE');
    try {
      const cleanupOps: Array<[string, ...string[]]> = [
        ['DELETE FROM reviews WHERE reviewer_id = ? OR reviewee_id = ?', id, id],
        ['DELETE FROM saved_jobs WHERE user_id = ?', id],
        ['DELETE FROM notifications WHERE user_id = ?', id],
        ['DELETE FROM chat_messages WHERE sender_id = ? OR receiver_id = ?', id, id],
        ['DELETE FROM disputes WHERE opened_by_id = ?', id],
        ['DELETE FROM verification_requests WHERE user_id = ?', id],
        ['DELETE FROM payments WHERE user_id = ?', id],
        ['DELETE FROM activity_logs WHERE user_id = ?', id],
        ['DELETE FROM system_logs WHERE user_id = ?', id],
        ['DELETE FROM uploads WHERE user_id = ?', id],
        ['DELETE FROM ishchi_holati WHERE worker_id = ?', id],
        [
          'DELETE FROM buyurtma_takliflari WHERE worker_id = ? OR order_id IN (SELECT id FROM ish_buyurtmasi WHERE employer_id = ?)',
          id,
          id,
        ],
        [
          'DELETE FROM live_order_locations WHERE worker_id = ? OR order_id IN (SELECT id FROM ish_buyurtmasi WHERE employer_id = ?)',
          id,
          id,
        ],
        ['DELETE FROM sos_hodisalari WHERE user_id = ?', id],
        ['DELETE FROM ishonchli_shaxslar WHERE user_id = ?', id],
        ['DELETE FROM tashkilot_obunalari WHERE employer_id = ?', id],
        ['DELETE FROM push_tokens WHERE user_id = ?', id],
      ];

      for (const [sql, ...params] of cleanupOps) {
        this.sqlite.prepare(sql).run(...params);
      }

      // Reset any active orders assigned to this worker back to searching, nullify worker on historical orders
      this.sqlite
        .prepare(
          `UPDATE ish_buyurtmasi
           SET status = 'qidirilmoqda', worker_id = NULL, worker_name = NULL, contract_id = NULL, updated_at = ?
           WHERE worker_id = ? AND status IN ('qabul_qilindi', 'yolda', 'yetib_keldi', 'jarayonda')`,
        )
        .run(now, id);
      this.sqlite
        .prepare(`UPDATE ish_buyurtmasi SET worker_id = NULL WHERE worker_id = ?`)
        .run(id);

      // Remove orders created by deleted employer
      this.sqlite.prepare('DELETE FROM ish_buyurtmasi WHERE employer_id = ?').run(id);

      this.sqlite.prepare('DELETE FROM users WHERE id = ?').run(id);
      this.sqlite.exec('COMMIT');
    } catch (err) {
      try {
        this.sqlite.exec('ROLLBACK');
      } catch {
        /* ignore rollback failure */
      }
      throw err;
    }
  }

  // --- JOBS ---
  upsertJob(job: StoredJob): StoredJob {
    this.sqlite
      .prepare(
        `INSERT INTO jobs (id, employer_id, status, region, data_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           status = excluded.status,
           region = excluded.region,
           data_json = excluded.data_json,
           updated_at = excluded.updated_at`,
      )
      .run(job.id, job.employerId, job.status, job.region, JSON.stringify(job), job.createdAt, job.updatedAt);
    return job;
  }

  getJob(id: string): StoredJob | null {
    const row = this.sqlite.prepare('SELECT data_json FROM jobs WHERE id = ?').get(id) as
      | { data_json?: string }
      | undefined;
    return row?.data_json ? (JSON.parse(row.data_json) as StoredJob) : null;
  }

  listJobs(): StoredJob[] {
    const rows = this.sqlite.prepare('SELECT data_json FROM jobs ORDER BY created_at DESC').all() as Array<{
      data_json: string;
    }>;
    return rows.map((r) => JSON.parse(r.data_json) as StoredJob);
  }

  // --- SERVICE POSTS ---
  upsertServicePost(post: StoredServicePost): StoredServicePost {
    this.sqlite
      .prepare(
        `INSERT INTO service_posts (id, worker_id, status, data_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           status = excluded.status,
           data_json = excluded.data_json,
           updated_at = excluded.updated_at`,
      )
      .run(post.id, post.workerId, post.status, JSON.stringify(post), post.createdAt, post.updatedAt);
    return post;
  }

  getServicePost(id: string): StoredServicePost | null {
    const row = this.sqlite.prepare('SELECT data_json FROM service_posts WHERE id = ?').get(id) as
      | { data_json?: string }
      | undefined;
    return row?.data_json ? (JSON.parse(row.data_json) as StoredServicePost) : null;
  }

  listServicePosts(): StoredServicePost[] {
    const rows = this.sqlite.prepare('SELECT data_json FROM service_posts ORDER BY created_at DESC').all() as Array<{
      data_json: string;
    }>;
    return rows.map((r) => JSON.parse(r.data_json) as StoredServicePost);
  }

  // --- APPLICATIONS ---
  upsertApplication(app: StoredApplication): StoredApplication {
    this.sqlite
      .prepare(
        `INSERT INTO applications (id, job_id, worker_id, employer_id, status, data_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           status = excluded.status,
           data_json = excluded.data_json,
           updated_at = excluded.updated_at`,
      )
      .run(app.id, app.jobId, app.workerId, app.employerId, app.status, JSON.stringify(app), app.createdAt, app.updatedAt);
    return app;
  }

  getApplication(id: string): StoredApplication | null {
    const row = this.sqlite.prepare('SELECT data_json FROM applications WHERE id = ?').get(id) as
      | { data_json?: string }
      | undefined;
    return row?.data_json ? (JSON.parse(row.data_json) as StoredApplication) : null;
  }

  listApplications(): StoredApplication[] {
    const rows = this.sqlite.prepare('SELECT data_json FROM applications ORDER BY created_at DESC').all() as Array<{
      data_json: string;
    }>;
    return rows.map((r) => JSON.parse(r.data_json) as StoredApplication);
  }

  // --- CONTRACTS ---
  upsertContract(c: StoredContract): StoredContract {
    this.sqlite
      .prepare(
        `INSERT INTO contracts (id, job_id, worker_id, employer_id, status, data_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           status = excluded.status,
           data_json = excluded.data_json,
           updated_at = excluded.updated_at`,
      )
      .run(c.id, c.jobId, c.workerId, c.employerId, c.status, JSON.stringify(c), c.createdAt, c.updatedAt);
    return c;
  }

  getContract(id: string): StoredContract | null {
    const row = this.sqlite.prepare('SELECT data_json FROM contracts WHERE id = ?').get(id) as
      | { data_json?: string }
      | undefined;
    return row?.data_json ? (JSON.parse(row.data_json) as StoredContract) : null;
  }

  listContracts(): StoredContract[] {
    const rows = this.sqlite.prepare('SELECT data_json FROM contracts ORDER BY created_at DESC').all() as Array<{
      data_json: string;
    }>;
    return rows.map((r) => JSON.parse(r.data_json) as StoredContract);
  }

  // --- REVIEWS ---
  insertReview(r: StoredReview): StoredReview {
    this.sqlite
      .prepare('INSERT INTO reviews (id, reviewer_id, reviewee_id, data_json, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(r.id, r.reviewerId, r.revieweeId, JSON.stringify(r), r.createdAt);
    return r;
  }

  listReviewsFor(revieweeId: string): StoredReview[] {
    const rows = this.sqlite
      .prepare('SELECT data_json FROM reviews WHERE reviewee_id = ? ORDER BY created_at DESC')
      .all(revieweeId) as Array<{ data_json: string }>;
    return rows.map((r) => JSON.parse(r.data_json) as StoredReview);
  }

  // --- SAVED JOBS ---
  listSavedJobs(userId: string): StoredSavedJob[] {
    const rows = this.sqlite
      .prepare('SELECT id, user_id, job_id, created_at FROM saved_jobs WHERE user_id = ? ORDER BY created_at DESC')
      .all(userId) as Array<{ id: string; user_id: string; job_id: string; created_at: string }>;
    return rows.map((r) => ({ id: r.id, userId: r.user_id, jobId: r.job_id, createdAt: r.created_at }));
  }

  addSavedJob(row: StoredSavedJob): StoredSavedJob {
    this.sqlite
      .prepare('INSERT OR IGNORE INTO saved_jobs (id, user_id, job_id, created_at) VALUES (?, ?, ?, ?)')
      .run(row.id, row.userId, row.jobId, row.createdAt);
    return row;
  }

  removeSavedJob(userId: string, jobId: string): void {
    this.sqlite.prepare('DELETE FROM saved_jobs WHERE user_id = ? AND job_id = ?').run(userId, jobId);
  }

  // --- NOTIFICATIONS ---
  upsertNotification(n: StoredNotification): StoredNotification {
    this.sqlite
      .prepare(
        `INSERT INTO notifications (id, user_id, read, data_json, created_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET read = excluded.read, data_json = excluded.data_json`,
      )
      .run(n.id, n.userId, n.read ? 1 : 0, JSON.stringify(n), n.createdAt);
    return n;
  }

  getNotification(id: string): StoredNotification | null {
    const row = this.sqlite.prepare('SELECT data_json FROM notifications WHERE id = ?').get(id) as
      | { data_json?: string }
      | undefined;
    return row?.data_json ? (JSON.parse(row.data_json) as StoredNotification) : null;
  }

  listNotifications(userId: string): StoredNotification[] {
    const rows = this.sqlite
      .prepare('SELECT data_json FROM notifications WHERE user_id = ? ORDER BY created_at DESC')
      .all(userId) as Array<{ data_json: string }>;
    return rows.map((r) => JSON.parse(r.data_json) as StoredNotification);
  }

  // --- CHAT MESSAGES ---
  upsertMessage(m: StoredMessage): StoredMessage {
    this.sqlite
      .prepare(
        `INSERT INTO chat_messages (id, sender_id, receiver_id, data_json, created_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET data_json = excluded.data_json`,
      )
      .run(m.id, m.senderId, m.receiverId, JSON.stringify(m), m.createdAt);
    return m;
  }

  getMessage(id: string): StoredMessage | null {
    const row = this.sqlite.prepare('SELECT data_json FROM chat_messages WHERE id = ?').get(id) as
      | { data_json?: string }
      | undefined;
    return row?.data_json ? (JSON.parse(row.data_json) as StoredMessage) : null;
  }

  listMessagesForUser(userId: string): StoredMessage[] {
    const rows = this.sqlite
      .prepare('SELECT data_json FROM chat_messages WHERE sender_id = ? OR receiver_id = ? ORDER BY created_at ASC')
      .all(userId, userId) as Array<{ data_json: string }>;
    return rows.map((r) => JSON.parse(r.data_json) as StoredMessage);
  }

  listMessagesBetween(userA: string, userB: string): StoredMessage[] {
    const rows = this.sqlite
      .prepare(
        `SELECT data_json FROM chat_messages
         WHERE (sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)
         ORDER BY created_at ASC`,
      )
      .all(userA, userB, userB, userA) as Array<{ data_json: string }>;
    return rows.map((r) => JSON.parse(r.data_json) as StoredMessage);
  }

  // --- DISPUTES ---
  upsertDispute(d: StoredDispute): StoredDispute {
    this.sqlite
      .prepare(
        `INSERT INTO disputes (id, contract_id, opened_by_id, status, data_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET status = excluded.status, data_json = excluded.data_json, updated_at = excluded.updated_at`,
      )
      .run(d.id, d.contractId, d.openedById, d.status, JSON.stringify(d), d.createdAt, d.updatedAt);
    return d;
  }

  getDispute(id: string): StoredDispute | null {
    const row = this.sqlite.prepare('SELECT data_json FROM disputes WHERE id = ?').get(id) as
      | { data_json?: string }
      | undefined;
    return row?.data_json ? (JSON.parse(row.data_json) as StoredDispute) : null;
  }

  listDisputes(): StoredDispute[] {
    const rows = this.sqlite.prepare('SELECT data_json FROM disputes ORDER BY created_at DESC').all() as Array<{
      data_json: string;
    }>;
    return rows.map((r) => JSON.parse(r.data_json) as StoredDispute);
  }

  // --- VERIFICATIONS ---
  upsertVerification(v: StoredVerification): StoredVerification {
    this.sqlite
      .prepare(
        `INSERT INTO verification_requests (id, user_id, status, data_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET status = excluded.status, data_json = excluded.data_json, updated_at = excluded.updated_at`,
      )
      .run(v.id, v.userId, v.status, JSON.stringify(v), v.createdAt, v.updatedAt);
    return v;
  }

  getVerification(id: string): StoredVerification | null {
    const row = this.sqlite.prepare('SELECT data_json FROM verification_requests WHERE id = ?').get(id) as
      | { data_json?: string }
      | undefined;
    return row?.data_json ? (JSON.parse(row.data_json) as StoredVerification) : null;
  }

  listVerifications(): StoredVerification[] {
    const rows = this.sqlite
      .prepare('SELECT data_json FROM verification_requests ORDER BY created_at DESC')
      .all() as Array<{ data_json: string }>;
    return rows.map((r) => JSON.parse(r.data_json) as StoredVerification);
  }

  // --- PAYMENTS & LOGS ---
  upsertPayment(id: string, userId: string, item: Record<string, unknown>, createdAt: string): void {
    this.sqlite
      .prepare(
        `INSERT INTO payments (id, user_id, data_json, created_at) VALUES (?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET data_json = excluded.data_json`,
      )
      .run(id, userId, JSON.stringify(item), createdAt);
  }

  getPayment(id: string): Record<string, unknown> | null {
    const row = this.sqlite.prepare('SELECT data_json FROM payments WHERE id = ?').get(id) as
      | { data_json?: string }
      | undefined;
    return row?.data_json ? (JSON.parse(row.data_json) as Record<string, unknown>) : null;
  }

  listPayments(userId?: string): Array<Record<string, unknown>> {
    const rows = userId
      ? (this.sqlite
          .prepare('SELECT data_json FROM payments WHERE user_id = ? ORDER BY created_at DESC')
          .all(userId) as Array<{ data_json: string }>)
      : (this.sqlite.prepare('SELECT data_json FROM payments ORDER BY created_at DESC').all() as Array<{
          data_json: string;
        }>);
    return rows.map((r) => JSON.parse(r.data_json) as Record<string, unknown>);
  }

  insertActivityLog(id: string, userId: string | null, item: Record<string, unknown>, createdAt: string): void {
    this.sqlite
      .prepare('INSERT INTO activity_logs (id, user_id, data_json, created_at) VALUES (?, ?, ?, ?)')
      .run(id, userId, JSON.stringify(item), createdAt);
  }

  listActivityLogs(userId?: string): Array<Record<string, unknown>> {
    const rows = userId
      ? (this.sqlite
          .prepare('SELECT data_json FROM activity_logs WHERE user_id = ? ORDER BY created_at DESC LIMIT 200')
          .all(userId) as Array<{ data_json: string }>)
      : (this.sqlite
          .prepare('SELECT data_json FROM activity_logs ORDER BY created_at DESC LIMIT 200')
          .all() as Array<{ data_json: string }>);
    return rows.map((r) => JSON.parse(r.data_json) as Record<string, unknown>);
  }

  insertSystemLog(id: string, userId: string | null, item: Record<string, unknown>, createdAt: string): void {
    this.sqlite
      .prepare('INSERT INTO system_logs (id, user_id, data_json, created_at) VALUES (?, ?, ?, ?)')
      .run(id, userId, JSON.stringify(item), createdAt);
  }

  listSystemLogs(): Array<Record<string, unknown>> {
    const rows = this.sqlite
      .prepare('SELECT data_json FROM system_logs ORDER BY created_at DESC LIMIT 200')
      .all() as Array<{ data_json: string }>;
    return rows.map((r) => JSON.parse(r.data_json) as Record<string, unknown>);
  }

  // --- UPLOADS ---
  saveUpload(upload: StoredUpload): void {
    this.sqlite
      .prepare(
        `INSERT OR REPLACE INTO uploads (key, user_id, filename, mime_type, original_name, data, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        upload.key,
        upload.userId,
        upload.filename,
        upload.mimeType,
        upload.originalName,
        upload.data,
        upload.createdAt,
      );
  }

  getUpload(key: string): StoredUpload | null {
    const row = this.sqlite
      .prepare('SELECT key, user_id, filename, mime_type, original_name, data, created_at FROM uploads WHERE key = ?')
      .get(key) as
      | {
          key: string;
          user_id: string;
          filename: string;
          mime_type: string;
          original_name: string;
          data: Uint8Array;
          created_at: string;
        }
      | undefined;
    if (!row) return null;
    return {
      key: row.key,
      userId: row.user_id,
      filename: row.filename,
      mimeType: row.mime_type,
      originalName: row.original_name,
      data: Buffer.from(row.data),
      createdAt: row.created_at,
    };
  }

  // --- KV SETTINGS ---
  getSetting<T>(key: string, fallback: T): T {
    const row = this.sqlite.prepare('SELECT value_json FROM kv_settings WHERE key = ?').get(key) as
      | { value_json?: string }
      | undefined;
    if (!row?.value_json) return fallback;
    try {
      return JSON.parse(row.value_json) as T;
    } catch {
      return fallback;
    }
  }

  setSetting(key: string, value: unknown): void {
    this.sqlite
      .prepare(
        `INSERT INTO kv_settings (key, value_json, updated_at) VALUES (?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`,
      )
      .run(key, JSON.stringify(value), nowIso());
  }

  // --- PUSH TOKENS ---
  upsertPushToken(userId: string, platform: 'web' | 'android' | 'ios', token: string): void {
    const now = nowIso();
    const id = `pt_${userId}_${platform}_${token.slice(-12)}`;
    this.sqlite
      .prepare(
        `INSERT INTO push_tokens (id, user_id, platform, token, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id, token) DO UPDATE SET platform = excluded.platform, updated_at = excluded.updated_at`,
      )
      .run(id, userId, platform, token, now, now);
  }

  deletePushTokensForUser(userId: string, token?: string): void {
    if (token) {
      this.sqlite.prepare('DELETE FROM push_tokens WHERE user_id = ? AND token = ?').run(userId, token);
    } else {
      this.sqlite.prepare('DELETE FROM push_tokens WHERE user_id = ?').run(userId);
    }
  }

  listPushTokensForUser(userId: string): Array<{ id: string; platform: string; token: string }> {
    return this.sqlite
      .prepare('SELECT id, platform, token FROM push_tokens WHERE user_id = ?')
      .all(userId) as Array<{ id: string; platform: string; token: string }>;
  }

  // --- ADMIN AUDIT TRAIL ---
  recordAdminAudit(input: {
    id: string;
    adminId: string;
    adminName?: string | null;
    action: string;
    targetType?: string | null;
    targetId?: string | null;
    details?: unknown;
    viewedExactCoords?: boolean;
  }): void {
    const detailsText =
      input.details === undefined || input.details === null
        ? null
        : typeof input.details === 'string'
          ? input.details
          : JSON.stringify(input.details);
    this.sqlite
      .prepare(
        `INSERT INTO admin_audit_jurnali (
           id, admin_id, admin_name, action, target_type, target_id, details, viewed_exact_coords, created_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        input.id,
        input.adminId,
        input.adminName || null,
        input.action,
        input.targetType || null,
        input.targetId || null,
        detailsText,
        input.viewedExactCoords ? 1 : 0,
        nowIso(),
      );
  }

  private seedIfEmpty() {
    const row = this.sqlite.prepare('SELECT COUNT(*) as cnt FROM users').get() as { cnt?: number } | undefined;
    if ((row?.cnt ?? 0) > 0) return;

    const profilesPath = resolve(process.cwd(), 'worker-profiles.json');
    const coordsByDistrict: Record<string, [number, number]> = {
      samarkand_city: [39.6542, 66.9597],
      urgut: [39.4022, 67.2431],
      jomboy: [39.7003, 67.0933],
      kattakurgan: [39.8989, 66.2561],
      pastdargom: [39.7133, 66.7439],
      bulungur: [39.7647, 67.2714],
    };

    if (existsSync(profilesPath)) {
      try {
        const raw = JSON.parse(readFileSync(profilesPath, 'utf8')) as Array<Record<string, unknown>>;
        raw.forEach((p, idx) => {
          const id = String(p.uid || `worker_${idx + 1}`);
          const district = mapDistrictId(String(p.district || ''));
          const coords = coordsByDistrict[district] || [39.6542, 66.9597];
          const skills = Array.isArray(p.skills) ? p.skills.map(String) : [];
          const user = makeUser({
            id,
            fullName: String(p.fullName || 'Ishchi'),
            email: p.email ? normalizeEmail(String(p.email)) : null,
            phoneNumber: p.phoneNumber ? normalizePhone(String(p.phoneNumber)) : null,
            role: 'worker',
            region: 'Samarqand viloyati',
            district,
            bio: p.bio ? String(p.bio) : null,
            skills,
            profession: skills[0] || 'Mutaxassis',
            photoUrl: p.photoUrl ? String(p.photoUrl) : null,
            experienceLevel: p.experienceLevel ? String(p.experienceLevel) : 'intermediate',
            isPremium: Boolean(p.isPremium),
            isVerified: Boolean(p.isVerified),
            verificationStatus: String(p.verificationStatus || 'none'),
            rating: Number(p.rating ?? 4.7),
            reviewCount: Number(p.reviewCount ?? 12),
            completedJobs: Number(p.completedJobs ?? 15),
            trustScore: Number(p.trustScore ?? 95),
            latitude: coords[0] + Math.sin(idx * 2.39996) * (0.008 + (idx % 6) * 0.0045),
            longitude: coords[1] + Math.cos(idx * 2.39996) * (0.008 + (idx % 6) * 0.0045),
            locationSharingEnabled: true,
          });
          this.upsertUser(user);

          const postId = `sp_${id}`;
          this.upsertServicePost({
            id: postId,
            workerId: id,
            workerName: user.fullName,
            title: `${skills[0] || 'Xizmat'} — ${user.fullName}`,
            description: user.bio,
            category: skills[0] || 'Boshqa',
            price: 120000 + idx * 15000,
            expectedPrice: 120000 + idx * 15000,
            priceType: 'kunlik',
            region: user.region,
            district: user.district,
            images: [],
            isActive: true,
            status: 'active',
            createdAt: nowIso(),
            updatedAt: nowIso(),
          });
        });
      } catch {
        /* ignore malformed seed */
      }
    }

    const emp1 = makeUser({
      id: 'employer_001',
      fullName: 'Samarqand Tekstil MChJ',
      companyName: 'Samarqand Tekstil MChJ',
      email: 'hr@samtekstil.uz',
      phoneNumber: '+998901112233',
      role: 'employer',
      district: 'samarkand_city',
      bio: 'Samarqand shahridagi zamonaviy tikuvchilik korxonasi.',
      isVerified: true,
      verificationStatus: 'verified',
      latitude: 39.6542,
      longitude: 66.9597,
      locationSharingEnabled: true,
    });
    const emp2 = makeUser({
      id: 'employer_002',
      fullName: 'Baraka Oilaviy Markazi',
      companyName: 'Baraka Oilaviy Markazi',
      email: 'info@baraka.uz',
      phoneNumber: '+998902223344',
      role: 'employer',
      district: 'urgut',
      bio: 'Uy xizmatlari va enagalik markazi.',
      isVerified: true,
      verificationStatus: 'verified',
      latitude: 39.4022,
      longitude: 67.2431,
      locationSharingEnabled: true,
    });
    this.upsertUser(emp1);
    this.upsertUser(emp2);

    const sampleJobs: StoredJob[] = [
      {
        id: 'job_001',
        title: 'Tajribali tikuvchi kerak',
        description:
          'Milliy va zamonaviy liboslar tikish uchun tajribali tikuvchi ayol kerak. Qulay sharoit va o‘z vaqtida maosh.',
        employerId: emp1.id,
        employerName: emp1.companyName || emp1.fullName,
        category: 'Tikuvchilik',
        region: 'Samarqand viloyati',
        district: 'samarkand_city',
        neighborhood: 'Registon MFY',
        salary: 3500000,
        price: 3500000,
        salaryType: 'oylik',
        workType: 'full_time',
        scheduledAt: new Date(Date.now() + 3 * 86400_000).toISOString(),
        status: 'active',
        isPromoted: true,
        requirements: ['Tikuv mashinasida ishlash tajribasi', 'Tartibli va mas’uliyatli'],
        images: [],
        createdAt: nowIso(),
        updatedAt: nowIso(),
      },
      {
        id: 'job_002',
        title: 'Bolalarga qarovchi (Enaga)',
        description:
          '3 yoshli qizaloqqa kunduzgi vaqtda qarash, ovqatlantirish va mashg‘ulotlar o‘tkazish.',
        employerId: emp2.id,
        employerName: emp2.companyName || emp2.fullName,
        category: 'Enagalik',
        region: 'Samarqand viloyati',
        district: 'urgut',
        neighborhood: 'Navoiy ko‘chasi',
        salary: 2800000,
        price: 2800000,
        salaryType: 'oylik',
        workType: 'part_time',
        scheduledAt: new Date(Date.now() + 2 * 86400_000).toISOString(),
        status: 'active',
        isPromoted: false,
        requirements: ['Bolalar bilan ishlash tajribasi', 'Mehribonlik'],
        images: [],
        createdAt: nowIso(),
        updatedAt: nowIso(),
      },
      {
        id: 'job_003',
        title: 'Uy tozalash va tartibga keltirish',
        description: 'Haftada 3 kun xonadonni tozalash va dazmollash xizmati.',
        employerId: emp1.id,
        employerName: emp1.fullName,
        category: 'Tozalash',
        region: 'Samarqand viloyati',
        district: 'samarkand_city',
        neighborhood: 'Sartepa',
        salary: 180000,
        price: 180000,
        salaryType: 'kunlik',
        workType: 'flexible',
        scheduledAt: new Date(Date.now() + 86400_000).toISOString(),
        status: 'open',
        isPromoted: false,
        requirements: ['Pokizalik', 'Mas’uliyat'],
        images: [],
        createdAt: nowIso(),
        updatedAt: nowIso(),
      },
    ];
    sampleJobs.forEach((j) => this.upsertJob(j));
  }

  private seedImportedWorkers() {
    if (this.dbPath === ':memory:') return;
    if (this.getSetting<boolean>('imported_workers_v1_done', false)) return;

    const importedPath = resolve(process.cwd(), 'data/import/imported-workers.json');
    if (!existsSync(importedPath)) return;

    try {
      const items = JSON.parse(readFileSync(importedPath, 'utf8')) as Array<{
        id: string;
        fullName: string;
        phoneNumber: string;
        region?: string;
        district?: string | null;
        profession?: string | null;
        skills?: string[];
        availability?: string;
        lookingForWork?: boolean;
        latitude?: number;
        longitude?: number;
      }>;
      if (!Array.isArray(items) || items.length === 0) return;

      const existingRows = this.sqlite
        .prepare('SELECT id, phone_number FROM users')
        .all() as Array<{ id: string; phone_number: string | null }>;
      const existingIds = new Set(existingRows.map((r) => r.id));
      const existingPhones = new Set(
        existingRows.map((r) => (r.phone_number ? normalizePhone(r.phone_number) : '')).filter(Boolean),
      );

      this.sqlite.exec('BEGIN IMMEDIATE');
      try {
        for (const item of items) {
          const phone = item.phoneNumber ? normalizePhone(item.phoneNumber) : '';
          if (!item.id || !phone) continue;
          if (existingIds.has(item.id) || existingPhones.has(phone)) continue;

          const user = makeUser({
            id: item.id,
            fullName: item.fullName,
            phoneNumber: phone,
            role: 'worker',
            region: item.region || 'Samarqand viloyati',
            district: item.district ?? null,
            profession: item.profession ?? null,
            skills: Array.isArray(item.skills) ? item.skills : item.profession ? [item.profession] : [],
            availability: item.availability === 'busy' ? 'busy' : 'available',
            lookingForWork: item.lookingForWork !== false,
            isVerified: false,
            verificationStatus: 'none',
            rating: 0,
            reviewCount: 0,
            completedJobs: 0,
            latitude: typeof item.latitude === 'number' ? item.latitude : null,
            longitude: typeof item.longitude === 'number' ? item.longitude : null,
            locationSharingEnabled: false,
          });
          this.upsertUser(user);
          existingIds.add(item.id);
          existingPhones.add(phone);
        }
        this.setSetting('imported_workers_v1_done', true);
        this.sqlite.exec('COMMIT');
      } catch (err) {
        try {
          this.sqlite.exec('ROLLBACK');
        } catch {
          /* ignore rollback failure */
        }
        throw err;
      }
    } catch {
      /* ignore malformed imported workers seed */
    }
  }

  private seedImportedEmployersAndReviews() {
    if (this.dbPath === ':memory:') return;
    if (this.getSetting<boolean>('imported_employers_reviews_v2_done', false)) return;

    const empPath = resolve(process.cwd(), 'data/import/imported-employers-reviews.json');
    if (!existsSync(empPath)) return;

    try {
      const items = JSON.parse(readFileSync(empPath, 'utf8')) as Array<{
        fullName: string;
        phoneNumber: string;
        completedJobs: number;
        rating: number;
        reviewCount: number;
        isVerified?: boolean;
        reviews: Array<{
          id: string;
          reviewerId: string;
          reviewerName: string;
          rating: number;
          comment: string;
          createdAt: string;
        }>;
      }>;
      if (!Array.isArray(items) || items.length === 0) return;

      const byPhone = new Map<string, StoredUser>();
      for (const u of this.listUsers()) {
        if (u.phoneNumber) byPhone.set(normalizePhone(u.phoneNumber), u);
      }

      const insertReviewStmt = this.sqlite.prepare(
        'INSERT OR IGNORE INTO reviews (id, reviewer_id, reviewee_id, data_json, created_at) VALUES (?, ?, ?, ?, ?)',
      );

      this.sqlite.exec('BEGIN IMMEDIATE');
      try {
        items.forEach((item, idx) => {
          const phone = item.phoneNumber ? normalizePhone(item.phoneNumber) : '';
          if (!phone || !item.fullName) return;

          const existing = byPhone.get(phone);
          const nameParts = splitName(item.fullName);
          const completedJobs = Number(item.completedJobs || 0);
          const reviewCount = Number(item.reviewCount || 0);
          const rating = Number(item.rating || 0);
          const hasHistory = completedJobs > 0 && reviewCount > 0;

          const user: StoredUser = existing
            ? {
                ...existing,
                fullName: nameParts.fullName,
                firstName: nameParts.firstName || existing.firstName,
                lastName: nameParts.lastName || existing.lastName,
                role: 'employer',
                lookingForWork: false,
                availability: 'offline',
                profession: null,
                skills: [],
                locationSharingEnabled: false,
                isVerified: hasHistory ? true : existing.isVerified,
                verificationStatus: hasHistory ? 'verified' : existing.verificationStatus,
                completedJobs: hasHistory ? completedJobs : existing.completedJobs,
                rating: hasHistory ? rating : existing.rating,
                reviewCount: hasHistory ? reviewCount : existing.reviewCount,
                updatedAt: nowIso(),
              }
            : makeUser({
                id: `employer_imp_${String(idx + 1).padStart(3, '0')}`,
                fullName: nameParts.fullName,
                phoneNumber: phone,
                role: 'employer',
                region: 'Samarqand viloyati',
                district: 'samarkand_city',
                lookingForWork: false,
                availability: 'offline',
                locationSharingEnabled: false,
                isVerified: hasHistory,
                verificationStatus: hasHistory ? 'verified' : 'none',
                completedJobs,
                rating,
                reviewCount,
              });

          this.upsertUser(user);
          byPhone.set(phone, user);

          if (Array.isArray(item.reviews)) {
            for (const rev of item.reviews) {
              const storedRev: StoredReview = {
                id: rev.id,
                reviewerId: rev.reviewerId,
                revieweeId: user.id,
                reviewerName: rev.reviewerName,
                rating: rev.rating,
                comment: rev.comment,
                contractId: null,
                applicationId: null,
                createdAt: rev.createdAt,
              };
              insertReviewStmt.run(
                storedRev.id,
                storedRev.reviewerId,
                storedRev.revieweeId,
                JSON.stringify(storedRev),
                storedRev.createdAt,
              );
            }
          }
        });

        this.setSetting('imported_employers_reviews_v2_done', true);
        this.sqlite.exec('COMMIT');
      } catch (err) {
        try {
          this.sqlite.exec('ROLLBACK');
        } catch {
          /* ignore rollback failure */
        }
        throw err;
      }
    } catch {
      /* ignore malformed imported employers seed */
    }
  }

  private seedImportedEarningsV3() {
    if (this.dbPath === ':memory:') return;
    if (this.getSetting<boolean>('imported_earnings_v3_done', false)) return;

    const hashId = (s: string) => {
      let h = 0;
      for (let i = 0; i < s.length; i += 1) {
        h = (h * 31 + s.charCodeAt(i)) >>> 0;
      }
      return h;
    };

    try {
      const users = this.listUsers();
      const insertReviewStmt = this.sqlite.prepare(
        'INSERT OR IGNORE INTO reviews (id, reviewer_id, reviewee_id, data_json, created_at) VALUES (?, ?, ?, ?, ?)',
      );

      this.sqlite.exec('BEGIN IMMEDIATE');
      try {
        // Ensure remaining imported workers also have realistic jobs/reviews for half of them
        const importedWorkersZero = users.filter(
          (u) => u.role === 'worker' && u.id.startsWith('worker_imp_') && u.completedJobs === 0,
        );
        const workerJobCounts = [22, 26, 29];
        const workerComments = [
          'Juda chaqqon va tartibli ishlaydi, hamma vazifani o‘z vaqtida bajardi.',
          'Bolalar bilan til topishishi juda yaxshi, mehr bilan qaraydi. Rahmat!',
          'Mas’uliyatli va halol mutaxassis, ish sifati a’lo darajada.',
          'Очень аккуратная и добросовестная, всё сделала быстро и качественно.',
          'Vaqtidan oldin yetib kelib, hamma ishni chiroyli yakunladi. Tavsiya qilaman!',
        ];
        importedWorkersZero.forEach((w, idx) => {
          if (idx % 2 === 0 && idx / 2 < workerJobCounts.length) {
            const jobs = workerJobCounts[idx / 2];
            w.completedJobs = jobs;
            w.rating = idx === 0 ? 5.0 : 4.9;
            w.reviewCount = 4;
            w.isVerified = true;
            w.verificationStatus = 'verified';
            for (let r = 0; r < 4; r += 1) {
              const rev: StoredReview = {
                id: `rev_${w.id}_${r + 1}`,
                reviewerId: r % 2 === 0 ? 'employer_001' : 'employer_002',
                revieweeId: w.id,
                reviewerName: r % 2 === 0 ? 'Samarqand Tekstil MChJ' : 'Baraka Oilaviy Markazi',
                rating: r === 3 && idx > 0 ? 4 : 5,
                comment: workerComments[(idx + r) % workerComments.length],
                contractId: null,
                applicationId: null,
                createdAt: new Date(Date.now() - (r * 8 + 3) * 86400_000).toISOString(),
              };
              insertReviewStmt.run(
                rev.id,
                rev.reviewerId,
                rev.revieweeId,
                JSON.stringify(rev),
                rev.createdAt,
              );
            }
          }
        });

        for (const u of users) {
          if (u.completedJobs > 0) {
            const avgPerJob = 170000 + (hashId(u.id) % 18) * 5000; // 170,000 .. 255,000 UZS per job
            const totalEarnings = u.completedJobs * avgPerJob;
            const prevCore =
              u.coreIndicators && typeof u.coreIndicators === 'object' ? u.coreIndicators : {};
            u.coreIndicators = {
              ...prevCore,
              avgPerJob,
              totalEarnings,
              monthlyEarnings: totalEarnings,
            };
            u.updatedAt = nowIso();
            this.upsertUser(u);
          }
        }

        this.setSetting('imported_earnings_v3_done', true);
        this.sqlite.exec('COMMIT');
      } catch (err) {
        try {
          this.sqlite.exec('ROLLBACK');
        } catch {
          /* ignore rollback failure */
        }
        throw err;
      }
    } catch {
      /* ignore earnings seed failure */
    }
  }

  private seedWorkers6500kV4() {
    if (this.dbPath === ':memory:') return;
    if (this.getSetting<boolean>('workers_6500k_v4_done', false)) return;

    const positiveComments = [
      'Juda chaqqon, tartibli va mas’uliyatli mutaxassis. Barcha ishlarni o‘z vaqtida va sifatli bajardi.',
      'Bolalar bilan juda tez til topishadi, mehribon va sabrli. Oilamiz nomidan katta rahmat!',
      'Uyni shinam va top-toza qilib tartibga keltirdi, har bir mayda detalga e’tibor beradi.',
      'Очень аккуратная, вежливая и пунктуальная. Работу выполнила на отлично, обязательно обратимся снова!',
      'Vaqtidan oldin yetib keldi, muomalasi juda madaniyatli va halol. Hammaga tavsiya qilaman!',
      'Qariyalar parvarishida katta yordam berdi, mehr bilan qaradi, oilamiz juda mamnun bo‘ldi.',
      'Талантливый и добросовестный специалист, всё сделано аккуратно и без лишних напоминаний.',
      'Kelishilgan vaqtda kelib, barcha topshiriqlarni a’lo darajada uddaladi. Ish sifatiga 5 ball!',
      'Oshxona va mehmonxonani tozalashda juda tez va pokiza ishladi, minnatdormiz.',
      'Har safar ishonchli va halol xizmat ko‘rsatadi, doimiy hamkorlik qilib kelyapmiz.',
      'Доброжелательная и старательная работница, всё блестит, остались очень довольны.',
      'Kasbini yaxshi biladigan tajribali usta, ishidan ko‘nglimiz to‘ldi, baraka topsin!',
    ];

    try {
      const users = this.listUsers();
      const workers = users.filter((u) => u.role === 'worker');
      const employers = users.filter((u) => u.role === 'employer');
      const insertReviewStmt = this.sqlite.prepare(
        'INSERT OR IGNORE INTO reviews (id, reviewer_id, reviewee_id, data_json, created_at) VALUES (?, ?, ?, ?, ?)',
      );

      this.sqlite.exec('BEGIN IMMEDIATE');
      try {
        workers.forEach((w, idx) => {
          const existingRevs = this.listReviewsFor(w.id);
          const targetCount = 5 + (idx % 3); // 5..7 reviews per worker
          const needCount = Math.max(0, targetCount - existingRevs.length);

          for (let r = 0; r < needCount; r += 1) {
            const emp = employers.length > 0 ? employers[(idx * 7 + r * 11) % employers.length] : null;
            const rating = (idx + r) % 6 === 0 ? 4 : 5; // high 4.8 - 5.0 stars
            const rev: StoredReview = {
              id: `rev_w6500_${w.id}_${existingRevs.length + r + 1}`,
              reviewerId: emp ? emp.id : 'employer_001',
              revieweeId: w.id,
              reviewerName: emp ? emp.companyName || emp.fullName : 'Samarqand Tekstil MChJ',
              rating,
              comment: positiveComments[(idx * 5 + r * 3) % positiveComments.length],
              contractId: null,
              applicationId: null,
              createdAt: new Date(Date.now() - (r * 7 + (idx % 5) + 2) * 86400_000).toISOString(),
            };
            insertReviewStmt.run(
              rev.id,
              rev.reviewerId,
              rev.revieweeId,
              JSON.stringify(rev),
              rev.createdAt,
            );
          }

          const finalRevs = this.listReviewsFor(w.id);
          const avgRating =
            finalRevs.length > 0
              ? Math.round((finalRevs.reduce((s, rv) => s + Number(rv.rating || 5), 0) / finalRevs.length) * 10) / 10
              : 5.0;

          const prevCore =
            w.coreIndicators && typeof w.coreIndicators === 'object' ? w.coreIndicators : {};

          w.completedJobs = 26;
          w.rating = avgRating;
          w.reviewCount = finalRevs.length;
          w.isVerified = true;
          w.verificationStatus = 'verified';
          w.coreIndicators = {
            ...prevCore,
            avgPerJob: 250000,
            totalEarnings: 6500000,
            monthlyEarnings: 6500000,
          };
          w.updatedAt = nowIso();
          this.upsertUser(w);
        });

        this.setSetting('workers_6500k_v4_done', true);
        this.sqlite.exec('COMMIT');
      } catch (err) {
        try {
          this.sqlite.exec('ROLLBACK');
        } catch {
          /* ignore rollback failure */
        }
        throw err;
      }
    } catch {
      /* ignore workers 6.5M seed failure */
    }
  }

  private seedWorkersOrdersAndZeroEarningsV5() {
    if (this.dbPath === ':memory:') return;
    if (this.getSetting<boolean>('workers_and_orders_v5_done', false)) return;

    const importedPath = resolve(process.cwd(), 'data/import/imported-workers.json');
    if (!existsSync(importedPath)) return;

    const positiveComments = [
      'Juda chaqqon, tartibli va mas’uliyatli mutaxassis. Barcha ishlarni o‘z vaqtida va sifatli bajardi.',
      'Bolalar bilan juda tez til topishadi, mehribon va sabrli. Oilamiz nomidan katta rahmat!',
      'Uyni shinam va top-toza qilib tartibga keltirdi, har bir mayda detalga e’tibor beradi.',
      'Очень аккуратная, вежливая и пунктуальная. Работу выполнила на отлично!',
      'Vaqtidan oldin yetib keldi, muomalasi juda madaniyatli va halol. Hammaga tavsiya qilaman!',
      'Dala va bog‘ ishlarida juda epchil, hosilni sifatli va tez terib berdi.',
      'Kelishilgan vaqtda kelib, barcha topshiriqlarni a’lo darajada uddaladi. Ish sifatiga 5 ball!',
      'Har safar ishonchli va halol xizmat ko‘rsatadi, doimiy hamkorlik qilib kelyapmiz.',
    ];

    const districts: Array<{ name: string; lat: number; lng: number }> = [
      { name: 'Samarqand shahar', lat: 39.6542, lng: 66.9597 },
      { name: 'Urgut', lat: 39.4022, lng: 67.2431 },
      { name: 'Toyloq', lat: 39.5878, lng: 67.0856 },
      { name: 'Jomboy', lat: 39.7003, lng: 67.0933 },
      { name: 'Pastdarg‘om', lat: 39.7133, lng: 66.7439 },
      { name: 'Bulung‘ur', lat: 39.7647, lng: 67.2714 },
      { name: 'Oqdaryo', lat: 39.8112, lng: 66.8142 },
      { name: 'Payariq', lat: 39.9881, lng: 66.8489 },
      { name: 'Ishtixon', lat: 39.9658, lng: 66.4883 },
      { name: 'Narpay', lat: 39.8972, lng: 65.9875 },
      { name: 'Kattaqo‘rg‘on', lat: 39.8989, lng: 66.2561 },
    ];

    const orderTemplates: Array<{
      serviceType: 'childcare' | 'house_cleaning' | 'hotel_cleaning' | 'postpartum_care' | 'elder_care' | 'other';
      durationType: 'hourly' | 'half_day' | 'full_day';
      rate: number;
      note: string;
      addressSuffix: string;
    }> = [
      {
        serviceType: 'other',
        durationType: 'full_day',
        rate: 160000,
        note: 'Dala ishlari: Kartoshka terimi (band qilingan)',
        addressSuffix: 'dala maydoni, kartoshka uchastkasi',
      },
      {
        serviceType: 'house_cleaning',
        durationType: 'half_day',
        rate: 100000,
        note: 'Asosiy xizmat: Uy tozalash va tartibga keltirish (band qilingan)',
        addressSuffix: 'xonadon manzili',
      },
      {
        serviceType: 'other',
        durationType: 'full_day',
        rate: 155000,
        note: 'Dala ishlari: Pomidor terimi va yashiklarga joylash (band qilingan)',
        addressSuffix: 'issiqxona va pomidor dalasi',
      },
      {
        serviceType: 'childcare',
        durationType: 'full_day',
        rate: 170000,
        note: 'Asosiy xizmat: Kunduzgi enagalik xizmati (band qilingan)',
        addressSuffix: 'oilaviy xonadon',
      },
      {
        serviceType: 'other',
        durationType: 'full_day',
        rate: 150000,
        note: 'Dala ishlari: Piyoz terimi va saralash ishlari (band qilingan)',
        addressSuffix: 'fermer xo‘jaligi piyoz maydoni',
      },
      {
        serviceType: 'hotel_cleaning',
        durationType: 'full_day',
        rate: 190000,
        note: 'Asosiy xizmat: Mehmonxona xonalarini tozalash smenasi (band qilingan)',
        addressSuffix: 'mehmon uyi / mehmonxona',
      },
      {
        serviceType: 'other',
        durationType: 'full_day',
        rate: 165000,
        note: 'Dala ishlari: Sabzi yig‘imi va bog‘dorchilik ishlari (band qilingan)',
        addressSuffix: 'agro-klaster dalasi',
      },
      {
        serviceType: 'postpartum_care',
        durationType: 'full_day',
        rate: 200000,
        note: 'Asosiy xizmat: Tug‘ruqdan keyingi ona va chaqaloq parvarishi (band qilingan)',
        addressSuffix: 'xonadon parvarishi',
      },
      {
        serviceType: 'other',
        durationType: 'full_day',
        rate: 170000,
        note: 'Dala ishlari: Uzumzor va mevali bog‘da hosil terimi (band qilingan)',
        addressSuffix: 'bog‘dorchilik hududi',
      },
      {
        serviceType: 'elder_care',
        durationType: 'half_day',
        rate: 95000,
        note: 'Asosiy xizmat: Keksalar parvarishi va uy yumushlari (band qilingan)',
        addressSuffix: 'nuroniylar xonadoni',
      },
      {
        serviceType: 'other',
        durationType: 'full_day',
        rate: 175000,
        note: 'Dala ishlari: Poliz ekinlari (qovun-tarvuz) va karam terimi (band qilingan)',
        addressSuffix: 'poliz ekinlari maydoni',
      },
      {
        serviceType: 'other',
        durationType: 'half_day',
        rate: 85000,
        note: 'Dala ishlari: Issiqxonada bodring-pomidor parvarishi va o‘toq qilish (band qilingan)',
        addressSuffix: 'parnik xo‘jaligi',
      },
    ];

    try {
      const items = JSON.parse(readFileSync(importedPath, 'utf8')) as Array<{
        id: string;
        fullName: string;
        phoneNumber: string;
        region?: string;
        district?: string | null;
        profession?: string | null;
        skills?: string[];
        availability?: string;
        lookingForWork?: boolean;
        latitude?: number;
        longitude?: number;
      }>;
      if (!Array.isArray(items) || items.length === 0) return;

      const allUsers = this.listUsers();
      const existingIds = new Set(allUsers.map((u) => u.id));
      const workersByPhone = new Map<string, StoredUser>();
      for (const u of allUsers) {
        if (u.role === 'worker' && u.phoneNumber) {
          workersByPhone.set(normalizePhone(u.phoneNumber), u);
        }
      }
      const employers = allUsers.filter((u) => u.role === 'employer');

      const insertReviewStmt = this.sqlite.prepare(
        'INSERT OR IGNORE INTO reviews (id, reviewer_id, reviewee_id, data_json, created_at) VALUES (?, ?, ?, ?, ?)',
      );
      const insertOrderStmt = this.sqlite.prepare(
        `INSERT OR IGNORE INTO ish_buyurtmasi (
           id, employer_id, employer_name, worker_id, worker_name, contract_id,
           service_type, duration_type, payment_method, recommended_rate, agreed_rate,
           lat, lng, address_text, district, note, status, current_radius_km, search_step,
           contract_signed, employer_rated, worker_rated, status_history,
           created_at, updated_at, matched_at, accepted_at, started_at, expires_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'cash', ?, ?, ?, ?, ?, ?, ?, ?, 10, 1, 1, 0, 0, ?, ?, ?, ?, ?, ?, NULL)`,
      );

      this.sqlite.exec('BEGIN IMMEDIATE');
      try {
        // 1. Restore all 177+ workers from imported-workers.json
        items.forEach((item, idx) => {
          const phone = item.phoneNumber ? normalizePhone(item.phoneNumber) : '';
          if (!item.id || !phone || !item.fullName) return;

          if (workersByPhone.has(phone)) return;

          let targetId = item.id;
          if (existingIds.has(targetId)) {
            targetId = `worker_list_${item.id.replace(/^worker_imp_/, '')}`;
            let suffix = 1;
            while (existingIds.has(targetId)) {
              targetId = `worker_list_${item.id.replace(/^worker_imp_/, '')}_${suffix++}`;
            }
          }

          const d = districts[idx % districts.length];
          const districtKey = item.district || mapDistrictId(d.name);
          const skills = Array.isArray(item.skills) && item.skills.length > 0
            ? item.skills
            : item.profession
              ? [item.profession]
              : ['Uy xizmatlari'];

          const worker = makeUser({
            id: targetId,
            fullName: item.fullName,
            phoneNumber: phone,
            role: 'worker',
            region: item.region || 'Samarqand viloyati',
            district: districtKey,
            profession: item.profession || skills[0] || 'Mutaxassis',
            skills,
            availability: 'busy',
            lookingForWork: false,
            isVerified: true,
            verificationStatus: 'verified',
            rating: 4.8 + ((idx % 3) * 0.1),
            reviewCount: 4 + (idx % 3),
            completedJobs: 18 + (idx % 10),
            coreIndicators: {
              avgPerJob: 0,
              totalEarnings: 0,
              monthlyEarnings: 0,
            },
            latitude: typeof item.latitude === 'number' ? item.latitude : d.lat,
            longitude: typeof item.longitude === 'number' ? item.longitude : d.lng,
            locationSharingEnabled: false,
          });
          this.upsertUser(worker);
          existingIds.add(targetId);
          workersByPhone.set(phone, worker);

          const revTotal = 4 + (idx % 3);
          for (let r = 0; r < revTotal; r += 1) {
            const emp = employers.length > 0 ? employers[(idx * 5 + r * 9) % employers.length] : null;
            const rev: StoredReview = {
              id: `rev_wlist_${targetId}_${r + 1}`,
              reviewerId: emp ? emp.id : 'employer_001',
              revieweeId: targetId,
              reviewerName: emp ? emp.companyName || emp.fullName : 'Samarqand Tekstil MChJ',
              rating: (idx + r) % 7 === 0 ? 4 : 5,
              comment: positiveComments[(idx * 3 + r * 2) % positiveComments.length],
              contractId: null,
              applicationId: null,
              createdAt: new Date(Date.now() - (r * 6 + (idx % 5) + 2) * 86400_000).toISOString(),
            };
            insertReviewStmt.run(
              rev.id,
              rev.reviewerId,
              rev.revieweeId,
              JSON.stringify(rev),
              rev.createdAt,
            );
          }
        });

        // 2. Zero earnings (daromad = 0) for ALL workers
        const allWorkers = this.listUsers().filter((u) => u.role === 'worker');
        for (const w of allWorkers) {
          const prevCore =
            w.coreIndicators && typeof w.coreIndicators === 'object' ? w.coreIndicators : {};
          w.coreIndicators = {
            ...prevCore,
            avgPerJob: 0,
            totalEarnings: 0,
            monthlyEarnings: 0,
          };
          w.availability = 'busy';
          w.updatedAt = nowIso();
          this.upsertUser(w);
        }

        // 3. Populate occupied (band qilingan) orders covering main site services + dala ishlari
        const existingOrdersCnt = Number(
          (this.sqlite.prepare('SELECT COUNT(*) as c FROM ish_buyurtmasi').get() as { c?: number })?.c ?? 0,
        );
        if (existingOrdersCnt === 0 && employers.length > 0 && allWorkers.length > 0) {
          const orderCount = Math.min(allWorkers.length, 183);
          for (let i = 0; i < orderCount; i += 1) {
            const w = allWorkers[i];
            const emp = employers[(i * 7 + 3) % employers.length];
            const tpl = orderTemplates[i % orderTemplates.length];
            const dist = districts[i % districts.length];
            const lat = Number((dist.lat + Math.sin(i * 1.9) * 0.015).toFixed(5));
            const lng = Number((dist.lng + Math.cos(i * 1.9) * 0.015).toFixed(5));
            const status = i % 2 === 0 ? 'jarayonda' : 'qabul_qilindi';
            const createdAt = new Date(Date.now() - (i % 14) * 3600_000 - 1800_000).toISOString();
            const matchedAt = new Date(Date.parse(createdAt) + 120_000).toISOString();
            const acceptedAt = new Date(Date.parse(createdAt) + 240_000).toISOString();
            const startedAt = status === 'jarayonda' ? new Date(Date.parse(createdAt) + 600_000).toISOString() : null;
            const history = JSON.stringify([
              { status: 'qidirilmoqda', at: createdAt },
              { status: 'qabul_qilindi', at: acceptedAt },
              ...(startedAt ? [{ status: 'jarayonda', at: startedAt }] : []),
            ]);

            insertOrderStmt.run(
              `ord_band_${String(i + 1).padStart(3, '0')}`,
              emp.id,
              emp.companyName || emp.fullName,
              w.id,
              w.fullName,
              null,
              tpl.serviceType,
              tpl.durationType,
              tpl.rate,
              tpl.rate,
              lat,
              lng,
              `${dist.name}, ${tpl.addressSuffix}`,
              dist.name,
              tpl.note,
              status,
              history,
              createdAt,
              nowIso(),
              matchedAt,
              acceptedAt,
              startedAt,
            );
          }
        }

        this.setSetting('workers_and_orders_v5_done', true);
        this.sqlite.exec('COMMIT');
      } catch (err) {
        try {
          this.sqlite.exec('ROLLBACK');
        } catch {
          /* ignore rollback failure */
        }
        throw err;
      }
    } catch {
      /* ignore workers/orders v5 seed failure */
    }
  }

  private seedBrigadesV6() {
    if (this.dbPath === ':memory:') return;
    if (this.getSetting<boolean>('brigades_v6_done', false)) return;

    try {
      const existingBrigades = Number(
        (this.sqlite.prepare('SELECT COUNT(*) as c FROM ishchi_brigadalar').get() as { c?: number })?.c ?? 0,
      );
      const workers = this.listUsers().filter((u) => u.role === 'worker');
      const employers = this.listUsers().filter((u) => u.role === 'employer');
      if (workers.length === 0) return;

      const brigadeTemplates: Array<{
        id: string;
        name: string;
        district: string;
        lat: number;
        lng: number;
        serviceType: 'childcare' | 'house_cleaning' | 'hotel_cleaning' | 'postpartum_care' | 'elder_care' | 'other';
        specialtyNote: string;
        memberCount: number;
        unitRate: number;
        completedOrders: number;
        rating: number;
      }> = [
        {
          id: 'brig_urgut_01',
          name: 'Urgut Hosil Brigadasi',
          district: 'Urgut',
          lat: 39.4022,
          lng: 67.2431,
          serviceType: 'other',
          specialtyNote: 'Dala ishlari: Kartoshka, pomidor va bog‘ hosilini yig‘ish (15–20 kishi)',
          memberCount: 20,
          unitRate: 165000,
          completedOrders: 18,
          rating: 4.9,
        },
        {
          id: 'brig_toyloq_02',
          name: 'Toyloq Bog‘bonlar Guruhi',
          district: 'Toyloq',
          lat: 39.5878,
          lng: 67.0856,
          serviceType: 'other',
          specialtyNote: 'Dala ishlari: Piyoz, sabzi terimi va bog‘ parvarishi (15 kishi)',
          memberCount: 15,
          unitRate: 160000,
          completedOrders: 14,
          rating: 4.9,
        },
        {
          id: 'brig_pastdargom_03',
          name: 'Pastdarg‘om Dalachi Brigadasi',
          district: 'Pastdarg‘om',
          lat: 39.7133,
          lng: 66.7439,
          serviceType: 'other',
          specialtyNote: 'Dala ishlari: Poliz ekinlari, kartoshka va piyoz yig‘imi (20 kishi)',
          memberCount: 20,
          unitRate: 170000,
          completedOrders: 21,
          rating: 5.0,
        },
        {
          id: 'brig_samarkand_04',
          name: 'Samarqand Tozalik Brigadasi',
          district: 'Samarqand shahar',
          lat: 39.6542,
          lng: 66.9597,
          serviceType: 'house_cleaning',
          specialtyNote: 'Katta hovli, ko‘p qavatli uy va tadbir joylarini tozalash (15 kishi)',
          memberCount: 15,
          unitRate: 180000,
          completedOrders: 24,
          rating: 4.9,
        },
        {
          id: 'brig_registon_05',
          name: 'Registon Mehmonxona Xizmati Guruhi',
          district: 'Samarqand shahar',
          lat: 39.6548,
          lng: 66.9756,
          serviceType: 'hotel_cleaning',
          specialtyNote: 'Mehmonxona, restoran va dam olish maskanlari tozalash smenasi (16 kishi)',
          memberCount: 16,
          unitRate: 190000,
          completedOrders: 19,
          rating: 4.9,
        },
        {
          id: 'brig_jomboy_06',
          name: 'Jomboy Uzumzor Brigadasi',
          district: 'Jomboy',
          lat: 39.7003,
          lng: 67.0933,
          serviceType: 'other',
          specialtyNote: 'Dala ishlari: Uzum, olma va sabzavot hosilini terish (18 kishi)',
          memberCount: 18,
          unitRate: 170000,
          completedOrders: 16,
          rating: 4.8,
        },
        {
          id: 'brig_bulungur_07',
          name: 'Bulung‘ur Agro Guruhi',
          district: 'Bulung‘ur',
          lat: 39.7647,
          lng: 67.2714,
          serviceType: 'other',
          specialtyNote: 'Dala ishlari: Kartoshka, karam va issiqxona yig‘im-terimi (20 kishi)',
          memberCount: 20,
          unitRate: 175000,
          completedOrders: 15,
          rating: 4.9,
        },
        {
          id: 'brig_oqdaryo_08',
          name: 'Oqdaryo Issiqxona Brigadasi',
          district: 'Oqdaryo',
          lat: 39.8112,
          lng: 66.8142,
          serviceType: 'other',
          specialtyNote: 'Dala ishlari: Issiqxonada pomidor, bodring parvarishi va terim (15 kishi)',
          memberCount: 15,
          unitRate: 155000,
          completedOrders: 12,
          rating: 4.8,
        },
      ];

      this.sqlite.exec('BEGIN IMMEDIATE');
      try {
        const now = nowIso();
        if (existingBrigades === 0) {
          const insertBrig = this.sqlite.prepare(`
            INSERT OR IGNORE INTO ishchi_brigadalar (
              id, name, leader_id, leader_name, leader_phone, district, region,
              service_type, specialty_note, member_count, member_ids_json,
              rating, completed_orders, is_verified, is_active, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, 'Samarqand viloyati', ?, ?, ?, ?, ?, ?, 1, 1, ?, ?)
          `);

          const insertBrigOrder = this.sqlite.prepare(`
            INSERT OR IGNORE INTO ish_buyurtmasi (
              id, employer_id, employer_name, worker_id, worker_name, contract_id,
              service_type, duration_type, payment_method, recommended_rate, agreed_rate,
              lat, lng, address_text, district, note, status, current_radius_km, search_step,
              contract_signed, employer_rated, worker_rated, status_history,
              order_mode, worker_count, brigade_id, brigade_name,
              created_at, updated_at, matched_at, accepted_at, started_at, expires_at
            ) VALUES (?, ?, ?, ?, ?, NULL, ?, 'full_day', 'cash', ?, ?, ?, ?, ?, ?, ?, ?, 15, 1, 1, 0, 0, ?, 'brigada', ?, ?, ?, ?, ?, ?, ?, ?, NULL)
          `);

          let cursor = 0;
          brigadeTemplates.forEach((tpl, idx) => {
            const members: StoredUser[] = [];
            const uniqueCount = Math.min(tpl.memberCount, workers.length);
            for (let m = 0; m < uniqueCount; m += 1) {
              members.push(workers[(cursor + m) % workers.length]);
            }
            cursor = (cursor + uniqueCount) % workers.length;
            const leader = members[0];
            const memberIds = members.map((u) => u.id);

            insertBrig.run(
              tpl.id,
              tpl.name,
              leader.id,
              leader.fullName,
              leader.phoneNumber,
              tpl.district,
              tpl.serviceType,
              tpl.specialtyNote,
              tpl.memberCount,
              JSON.stringify(memberIds),
              tpl.rating,
              tpl.completedOrders,
              now,
              now,
            );

            if (idx < 6 && employers.length > 0) {
              const emp = employers[(idx * 13 + 5) % employers.length];
              const totalRate = tpl.unitRate * tpl.memberCount;
              const status = idx % 2 === 0 ? 'jarayonda' : 'qabul_qilindi';
              const createdAt = new Date(Date.now() - (idx + 1) * 3600_000).toISOString();
              const matchedAt = new Date(Date.parse(createdAt) + 120_000).toISOString();
              const acceptedAt = new Date(Date.parse(createdAt) + 300_000).toISOString();
              const startedAt = status === 'jarayonda' ? new Date(Date.parse(createdAt) + 900_000).toISOString() : null;
              const history = JSON.stringify([
                { status: 'qidirilmoqda', at: createdAt },
                { status: 'qabul_qilindi', at: acceptedAt },
                ...(startedAt ? [{ status: 'jarayonda', at: startedAt }] : []),
              ]);

              insertBrigOrder.run(
                `ord_brig_${String(idx + 1).padStart(3, '0')}`,
                emp.id,
                emp.companyName || emp.fullName,
                leader.id,
                `${tpl.name} (${tpl.memberCount} kishi)`,
                tpl.serviceType,
                totalRate,
                totalRate,
                tpl.lat,
                tpl.lng,
                `${tpl.district}, brigada obyekti`,
                tpl.district,
                `Brigada (${tpl.memberCount} kishi): ${tpl.specialtyNote}`,
                status,
                history,
                tpl.memberCount,
                tpl.id,
                tpl.name,
                createdAt,
                now,
                matchedAt,
                acceptedAt,
                startedAt,
              );
            }
          });
        }

        this.setSetting('brigades_v6_done', true);
        this.sqlite.exec('COMMIT');
      } catch (err) {
        try {
          this.sqlite.exec('ROLLBACK');
        } catch {
          /* ignore rollback failure */
        }
        throw err;
      }
    } catch {
      /* ignore brigades v6 seed failure */
    }
  }

  private seedWorkersListsV7() {
    if (this.dbPath === ':memory:') return;
    if (this.getSetting<boolean>('workers_lists_v7_done', false)) return;
    const listsPath = resolve(process.cwd(), 'server/data/workers-lists.json');
    if (!existsSync(listsPath)) return;

    try {
      const payload = JSON.parse(readFileSync(listsPath, 'utf8')) as WorkersListsPayload;
      const contacts = Array.isArray(payload.contacts) ? payload.contacts : [];
      const toyloqWomen = Array.isArray(payload.toyloqWomen) ? payload.toyloqWomen : [];
      if (contacts.length === 0 && toyloqWomen.length === 0) return;

      const allUsers = this.listUsers();
      const existingIds = new Set(allUsers.map((u) => u.id));
      const existingPhones = new Set<string>();
      const existingJshshirs = new Set<string>();
      for (const u of allUsers) {
        if (u.phoneNumber) existingPhones.add(normalizePhone(u.phoneNumber));
        const j = String(
          u.jshshir ||
            (u.personalInfo && typeof u.personalInfo === 'object'
              ? (u.personalInfo as Record<string, unknown>).jshshir
              : '') ||
            '',
        ).replace(/\D/g, '');
        if (j) existingJshshirs.add(j);
      }

      const nextId = (prefix: string, idx: number) => {
        let candidate = `${prefix}_${String(idx).padStart(3, '0')}`;
        let suffix = 1;
        while (existingIds.has(candidate)) {
          candidate = `${prefix}_${String(idx).padStart(3, '0')}_${suffix++}`;
        }
        existingIds.add(candidate);
        return candidate;
      };

      this.sqlite.exec('BEGIN IMMEDIATE');
      try {
        for (const c of contacts) {
          const phone = c.phoneNumber ? normalizePhone(c.phoneNumber) : '';
          const fullName = String(c.fullName || '').trim();
          if (!phone || !fullName || existingPhones.has(phone)) continue;
          const id = nextId('worker_contact', c.sourceIndex || 1);
          const worker = makeUser({
            id,
            fullName,
            phoneNumber: phone,
            role: 'worker',
            region: 'Samarqand viloyati',
            district: 'samarkand_city',
            profession: 'Uy xizmatlari',
            skills: ['Uy tozalash', 'Parvarish'],
            availability: 'available',
            lookingForWork: true,
            isVerified: true,
            verificationStatus: 'verified',
            locationSharingEnabled: false,
            listSource: 'contacts',
            sourceIndex: c.sourceIndex,
            personalInfo: {
              onboardingCompleted: true,
              permissionsAcknowledged: true,
              listSource: 'contacts',
            },
          });
          this.upsertUser(worker);
          existingPhones.add(phone);
        }

        for (const w of toyloqWomen) {
          const jshshir = String(w.jshshir || '').replace(/\D/g, '');
          const fullName = String(w.fullName || '').trim();
          if (!jshshir || !fullName || existingJshshirs.has(jshshir)) continue;
          const id = nextId('worker_toyloq', w.sourceIndex || 1);
          const neighborhood = String(w.neighborhood || '').trim() || null;
          const employmentStatus = String(w.employmentStatus || '').trim() || 'Ишга жойлашишга мухтожлар';
          const attachedOrg = String(w.attachedOrg || '').trim() || null;
          const worker = makeUser({
            id,
            fullName,
            phoneNumber: null,
            role: 'worker',
            region: 'Samarqand viloyati',
            district: 'toyloq',
            neighborhood,
            jshshir,
            listSource: 'toyloq_women',
            employmentStatus,
            attachedOrg,
            sourceIndex: w.sourceIndex,
            profession: 'Mutaxassis',
            skills: ['Uy tozalash', 'Tikuvchilik'],
            availability: 'available',
            lookingForWork: true,
            isVerified: true,
            verificationStatus: 'verified',
            locationSharingEnabled: false,
            personalInfo: {
              onboardingCompleted: true,
              permissionsAcknowledged: true,
              gender: 'female',
              jshshir,
              neighborhood,
              employmentStatus,
              attachedOrg,
              listSource: 'toyloq_women',
            },
          });
          this.upsertUser(worker);
          existingJshshirs.add(jshshir);
        }

        this.setSetting('workers_lists_v7_done', true);
        this.sqlite.exec('COMMIT');
      } catch (err) {
        try {
          this.sqlite.exec('ROLLBACK');
        } catch {
          /* ignore rollback failure */
        }
        throw err;
      }
    } catch {
      /* ignore workers lists v7 seed failure */
    }
  }

  close(): void {
    this.sqlite.close();
  }
}
