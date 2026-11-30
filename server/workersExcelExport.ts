import ExcelJS from 'exceljs';

export type ExportLang = 'uz' | 'ru' | 'en';

export interface ExportWorkerRecord {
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
  profession: string | null;
  skills: string[];
  isVerified: boolean;
  verificationStatus: string;
  isBlocked: boolean;
  rating: number;
  reviewCount: number;
  completedJobs: number;
  totalEarnings: number;
  acceptanceRate: number;
  totalOffers: number;
  acceptedOffers: number;
  isOnline: boolean;
  createdAt: string;
}

const PHONE_LIKE_REGEX = /^\+\d[\d\s()-]{6,}$/;

export function normalizeExportLang(raw: unknown): ExportLang {
  const val = String(raw || '').trim().toLowerCase().slice(0, 2);
  if (val === 'ru') return 'ru';
  if (val === 'en') return 'en';
  return 'uz';
}

/**
 * Neutralizes spreadsheet formula injection (CWE-1236) while keeping valid
 * international phone numbers (+998...) clean as plain string values.
 */
export function sanitizeExcelCellText(value: unknown): string {
  if (value === null || value === undefined) return '';
  const text = String(value).replace(/\r\n/g, '\n').trim();
  if (!text) return '';
  const first = text[0];
  if (first === '=' || first === '@' || first === '\t' || first === '\r') {
    return `'${text}`;
  }
  if ((first === '+' || first === '-') && !PHONE_LIKE_REGEX.test(text)) {
    return `'${text}`;
  }
  return text;
}

export function normalizeAcceptancePercent(rate: number): number {
  const num = Number(rate);
  if (!Number.isFinite(num) || num < 0) return 0;
  if (num <= 1) return Math.round(num * 100);
  return Math.min(100, Math.round(num));
}

export function filterWorkersForExport(
  workers: ExportWorkerRecord[],
  search?: string,
): ExportWorkerRecord[] {
  const q = String(search || '').trim().toLowerCase();
  if (!q) return workers;
  return workers.filter(
    (w) =>
      w.fullName.toLowerCase().includes(q) ||
      (w.phoneNumber || '').toLowerCase().includes(q) ||
      (w.jshshir || '').toLowerCase().includes(q) ||
      (w.neighborhood || '').toLowerCase().includes(q) ||
      (w.attachedOrg || '').toLowerCase().includes(q) ||
      (w.employmentStatus || '').toLowerCase().includes(q) ||
      (w.email || '').toLowerCase().includes(q) ||
      (w.district || '').toLowerCase().includes(q) ||
      (w.region || '').toLowerCase().includes(q) ||
      (w.profession || '').toLowerCase().includes(q) ||
      w.uid.toLowerCase().includes(q),
  );
}

interface ExportLabels {
  sheetName: string;
  headers: string[];
  verified: string;
  unverified: string;
  online: string;
  offline: string;
  blocked: string;
  totalLabel: string;
}

const LABELS: Record<ExportLang, ExportLabels> = {
  uz: {
    sheetName: 'Ishchilar',
    headers: [
      '№',
      'F.I.SH',
      'Telefon raqam',
      'Email',
      'Viloyat',
      'Tuman / Shahar',
      'Mutaxassislik',
      'Ko‘nikmalar',
      'KYC holati',
      'Reyting',
      'Sharhlar',
      'Bajarilgan ishlar',
      'Jami daromad (so‘m)',
      'Qabul foizi (%)',
      'Holati',
      'Ro‘yxatdan o‘tgan sana',
      'MFY / Mahalla',
      'JSHSHIR',
      'Bandlik holati',
      'Biriktirilgan tashkilot',
    ],
    verified: 'Tasdiqlangan',
    unverified: 'Tasdiqlanmagan',
    online: 'Onlayn',
    offline: 'Oflayn',
    blocked: 'Bloklangan',
    totalLabel: 'JAMI',
  },
  ru: {
    sheetName: 'Работники',
    headers: [
      '№',
      'Ф.И.О.',
      'Телефон',
      'Email',
      'Область',
      'Район / Город',
      'Специализация',
      'Навыки',
      'Статус KYC',
      'Рейтинг',
      'Отзывы',
      'Выполнено работ',
      'Общий доход (сум)',
      'Принятие (%)',
      'Статус',
      'Дата регистрации',
      'МФЙ / Махалля',
      'ПИНФЛ (ЖШШИР)',
      'Статус занятости',
      'Закреплённая организация',
    ],
    verified: 'Подтверждён',
    unverified: 'Не подтверждён',
    online: 'Онлайн',
    offline: 'Офлайн',
    blocked: 'Заблокирован',
    totalLabel: 'ИТОГО',
  },
  en: {
    sheetName: 'Workers',
    headers: [
      '#',
      'Full Name',
      'Phone Number',
      'Email',
      'Region',
      'District / City',
      'Profession',
      'Skills',
      'KYC Status',
      'Rating',
      'Reviews',
      'Completed Jobs',
      'Total Earnings (UZS)',
      'Acceptance (%)',
      'Status',
      'Registered At',
      'Neighborhood / MFY',
      'PINFL (JSHSHIR)',
      'Employment Status',
      'Attached Organization',
    ],
    verified: 'Verified',
    unverified: 'Unverified',
    online: 'Online',
    offline: 'Offline',
    blocked: 'Blocked',
    totalLabel: 'TOTAL',
  },
};

function formatDateCell(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return sanitizeExcelCellText(iso);
  return d.toISOString().slice(0, 10);
}

/**
 * Generates a styled, production-ready Excel (.xlsx) workbook buffer containing
 * worker records for Super Admin export.
 */
export async function buildWorkersExcelBuffer(
  workers: ExportWorkerRecord[],
  lang: ExportLang = 'uz',
): Promise<Buffer> {
  const L = LABELS[lang] || LABELS.uz;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Mehrli qo‘llar';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(L.sheetName, {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  const colWidths = [6, 26, 18, 24, 18, 18, 20, 30, 15, 10, 10, 16, 20, 14, 16, 16, 20, 18, 26, 36];
  sheet.columns = L.headers.map((header, idx) => ({
    header,
    key: `c${idx}`,
    width: colWidths[idx] ?? 16,
  }));

  const headerRow = sheet.getRow(1);
  headerRow.height = 28;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11, name: 'Calibri' };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1A7C78' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF146460' } },
      bottom: { style: 'medium', color: { argb: 'FF102833' } },
      left: { style: 'thin', color: { argb: 'FF146460' } },
      right: { style: 'thin', color: { argb: 'FF146460' } },
    };
  });

  let sumCompleted = 0;
  let sumEarnings = 0;

  workers.forEach((w, idx) => {
    const completed = Math.max(0, Math.round(Number(w.completedJobs || 0)));
    const earnings = Math.max(0, Math.round(Number(w.totalEarnings || 0)));
    const rating = Math.round(Number(w.rating || 0) * 10) / 10;
    const reviews = Math.max(0, Math.round(Number(w.reviewCount || 0)));
    const acceptancePct = normalizeAcceptancePercent(w.acceptanceRate);
    sumCompleted += completed;
    sumEarnings += earnings;

    const statusText = w.isBlocked
      ? L.blocked
      : w.isOnline
        ? L.online
        : L.offline;
    const kycText = w.isVerified ? L.verified : L.unverified;

    const row = sheet.addRow([
      idx + 1,
      sanitizeExcelCellText(w.fullName),
      sanitizeExcelCellText(w.phoneNumber || ''),
      sanitizeExcelCellText(w.email || ''),
      sanitizeExcelCellText(w.region || ''),
      sanitizeExcelCellText(w.district || ''),
      sanitizeExcelCellText(w.profession || ''),
      sanitizeExcelCellText(Array.isArray(w.skills) ? w.skills.join(', ') : ''),
      kycText,
      rating,
      reviews,
      completed,
      earnings,
      acceptancePct,
      statusText,
      formatDateCell(w.createdAt),
      sanitizeExcelCellText(w.neighborhood || ''),
      sanitizeExcelCellText(w.jshshir || ''),
      sanitizeExcelCellText(w.employmentStatus || ''),
      sanitizeExcelCellText(w.attachedOrg || ''),
    ]);

    row.height = 22;
    const isEven = idx % 2 === 1;
    row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      cell.font = { size: 10, name: 'Calibri', color: { argb: 'FF102833' } };
      if (isEven) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAF8F4' } };
      }
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE5E7EB' } },
        bottom: { style: 'thin', color: { argb: 'FFE5E7EB' } },
        left: { style: 'thin', color: { argb: 'FFE5E7EB' } },
        right: { style: 'thin', color: { argb: 'FFE5E7EB' } },
      };
      if (colNumber === 1 || colNumber === 9 || colNumber === 10 || colNumber === 11 || colNumber === 12 || colNumber === 14 || colNumber === 15 || colNumber === 16) {
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      } else if (colNumber === 13) {
        cell.alignment = { vertical: 'middle', horizontal: 'right' };
        cell.numFmt = '#,##0';
      } else {
        cell.alignment = { vertical: 'middle', horizontal: 'left' };
      }
      if (colNumber === 10) {
        cell.numFmt = '0.0';
      }
    });
  });

  // Summary footer row
  const summaryRow = sheet.addRow([
    '',
    `${L.totalLabel}: ${workers.length}`,
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    sumCompleted,
    sumEarnings,
    '',
    '',
    '',
    '',
    '',
    '',
    '',
  ]);
  summaryRow.height = 24;
  summaryRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
    cell.font = { bold: true, size: 10, name: 'Calibri', color: { argb: 'FF102833' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE6F4F1' } };
    cell.border = {
      top: { style: 'medium', color: { argb: 'FF1A7C78' } },
      bottom: { style: 'medium', color: { argb: 'FF1A7C78' } },
      left: { style: 'thin', color: { argb: 'FFD1D5DB' } },
      right: { style: 'thin', color: { argb: 'FFD1D5DB' } },
    };
    if (colNumber === 12) {
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
    } else if (colNumber === 13) {
      cell.alignment = { vertical: 'middle', horizontal: 'right' };
      cell.numFmt = '#,##0';
    } else {
      cell.alignment = { vertical: 'middle', horizontal: 'left' };
    }
  });

  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: Math.max(1, workers.length + 1), column: L.headers.length },
  };

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
