import type { TariffRate, YandexServiceType } from '../types';
import {
  DEFAULT_MINIMUM_WAGE_TARIFFS,
  MIN_ORDER_RATE_SOM,
  SAMARKAND_DISTRICTS,
  formatSom,
} from '../constants/yandexServices';

export type PortalLang = 'uz' | 'ru' | 'en';

export interface PortalLiveStats {
  workers: number;
  employers: number;
  activeJobs: number;
  activeContracts: number;
  completedContracts: number;
}

export interface PortalDistrictPin {
  id: string;
  name: string;
  regionLabel: string;
  lat: number;
  lng: number;
  xPercent: number;
  yPercent: number;
  districtParam: string;
  tone: 'primary' | 'secondary' | 'gold';
}

export const PORTAL_DISTRICT_PINS: PortalDistrictPin[] = [
  {
    id: 'samarkand_city',
    name: 'Samarqand',
    regionLabel: 'Samarqand şahri · boşlanğiç markaz',
    lat: 39.6542,
    lng: 66.9597,
    xPercent: 48,
    yPercent: 44,
    districtParam: 'Samarqand şahar',
    tone: 'primary',
  },
  {
    id: 'toyloq',
    name: 'Toyloq',
    regionLabel: 'Toyloq tumani hokimligi hamkorligi',
    lat: 39.5878,
    lng: 67.0856,
    xPercent: 72,
    yPercent: 49,
    districtParam: 'Toyloq',
    tone: 'gold',
  },
  {
    id: 'urgut',
    name: 'Urgut',
    regionLabel: 'Urgut tumani · hududiy qamrov',
    lat: 39.4022,
    lng: 67.2431,
    xPercent: 30,
    yPercent: 66,
    districtParam: 'Urgut',
    tone: 'secondary',
  },
  {
    id: 'jomboy',
    name: 'Jomboy',
    regionLabel: 'Jomboy tumani · hududiy qamrov',
    lat: 39.7003,
    lng: 67.0933,
    xPercent: 64,
    yPercent: 28,
    districtParam: 'Jomboy',
    tone: 'secondary',
  },
];

export interface UzbekistanMapNode {
  id: string;
  nameUz: string;
  nameRu: string;
  nameEn: string;
  shortName: string;
  shortNameRu: string;
  shortNameEn: string;
  cx: number;
  cy: number;
  lat: number;
  lng: number;
  isCapital?: boolean;
}

export const UZBEKISTAN_MAP_NODES: UzbekistanMapNode[] = [
  { id: 'toshkent_sh', nameUz: 'Toşkent şahri', nameRu: 'г. Ташкент', nameEn: 'Tashkent City', shortName: 'Toshkent (Poytaxt)', shortNameRu: 'Ташкент (Столица)', shortNameEn: 'Tashkent (Capital)', cx: 495, cy: 155, lat: 41.2995, lng: 69.2401, isCapital: true },
  { id: 'toshkent_vil', nameUz: 'Toşkent viloyati', nameRu: 'Ташкентская область', nameEn: 'Tashkent Region', shortName: 'Toshkent vil.', shortNameRu: 'Ташкентская обл.', shortNameEn: 'Tashkent Reg.', cx: 480, cy: 125, lat: 41.1500, lng: 69.8500 },
  { id: 'samarqand', nameUz: 'Samarqand viloyati', nameRu: 'Самаркандская область', nameEn: 'Samarkand Region', shortName: 'Samarqand', shortNameRu: 'Самарканд', shortNameEn: 'Samarkand', cx: 380, cy: 235, lat: 39.6542, lng: 66.9597 },
  { id: 'fargona', nameUz: 'Farğona viloyati', nameRu: 'Ферганская область', nameEn: 'Fergana Region', shortName: 'Farğona', shortNameRu: 'Фергана', shortNameEn: 'Fergana', cx: 550, cy: 215, lat: 40.3842, lng: 71.7843 },
  { id: 'andijon', nameUz: 'Andijon viloyati', nameRu: 'Андижанская область', nameEn: 'Andijan Region', shortName: 'Andijon', shortNameRu: 'Андижан', shortNameEn: 'Andijan', cx: 585, cy: 185, lat: 40.7821, lng: 72.3442 },
  { id: 'namangan', nameUz: 'Namangan viloyati', nameRu: 'Наманганская область', nameEn: 'Namangan Region', shortName: 'Namangan', shortNameRu: 'Наманган', shortNameEn: 'Namangan', cx: 540, cy: 165, lat: 40.9983, lng: 71.6726 },
  { id: 'buxoro', nameUz: 'Buxoro viloyati', nameRu: 'Бухарская область', nameEn: 'Bukhara Region', shortName: 'Buxoro', shortNameRu: 'Бухара', shortNameEn: 'Bukhara', cx: 290, cy: 245, lat: 39.7681, lng: 64.4217 },
  { id: 'qashqadaryo', nameUz: 'Qaşqadaryo viloyati', nameRu: 'Кашкадарьинская область', nameEn: 'Kashkadarya Region', shortName: 'Qashqadaryo (Qarshi)', shortNameRu: 'Кашкадарья (Карши)', shortNameEn: 'Kashkadarya (Qarshi)', cx: 375, cy: 295, lat: 38.8606, lng: 65.7891 },
  { id: 'surxondaryo', nameUz: 'Surxondaryo viloyati', nameRu: 'Сурхандарьинская область', nameEn: 'Surkhandarya Region', shortName: 'Surxondaryo (Termiz)', shortNameRu: 'Сурхандарья (Термез)', shortNameEn: 'Surkhandarya (Termez)', cx: 420, cy: 345, lat: 37.2242, lng: 67.2783 },
  { id: 'navoiy', nameUz: 'Navoiy viloyati', nameRu: 'Навоийская область', nameEn: 'Navoi Region', shortName: 'Navoiy', shortNameRu: 'Навои', shortNameEn: 'Navoi', cx: 330, cy: 185, lat: 40.0844, lng: 65.3792 },
  { id: 'jizzax', nameUz: 'Jizzax viloyati', nameRu: 'Джизакская область', nameEn: 'Jizzakh Region', shortName: 'Jizzax', shortNameRu: 'Джизак', shortNameEn: 'Jizzakh', cx: 435, cy: 215, lat: 40.1158, lng: 67.8422 },
  { id: 'sirdaryo', nameUz: 'Sirdaryo viloyati', nameRu: 'Сырдарьинская область', nameEn: 'Syrdarya Region', shortName: 'Sirdaryo (Guliston)', shortNameRu: 'Сырдарья (Гулистан)', shortNameEn: 'Syrdarya (Gulistan)', cx: 465, cy: 190, lat: 40.4897, lng: 68.7842 },
  { id: 'xorazm', nameUz: 'Xorazm viloyati', nameRu: 'Хорезмская область', nameEn: 'Khorezm Region', shortName: 'Xorazm (Urganch)', shortNameRu: 'Хорезм (Ургенч)', shortNameEn: 'Khorezm (Urgench)', cx: 185, cy: 195, lat: 41.5562, lng: 60.6317 },
  { id: 'qoraqalpogiston', nameUz: 'Qoraqalpoğiston Respublikasi', nameRu: 'Республика Каракалпакстан', nameEn: 'Republic of Karakalpakstan', shortName: 'Qoraqalpoğiston (Nukus)', shortNameRu: 'Каракалпакстан (Нукус)', shortNameEn: 'Karakalpakstan (Nukus)', cx: 125, cy: 125, lat: 42.4603, lng: 59.6166 },
];

export const VALID_SERVICE_TYPES: readonly YandexServiceType[] = [
  'childcare',
  'house_cleaning',
  'hotel_cleaning',
  'postpartum_care',
  'elder_care',
  'other',
];

export function resolveInitialServiceParam(raw: string | null | undefined): YandexServiceType | null {
  if (!raw) return null;
  const cleaned = raw.trim() as YandexServiceType;
  return VALID_SERVICE_TYPES.includes(cleaned) ? cleaned : null;
}

export function resolveInitialDistrictPreset(
  raw: string | null | undefined,
): { name: string; lat: number; lng: number } | null {
  if (!raw) return null;
  const norm = (s: string) =>
    s.trim().toLowerCase().replace(/ö/g, 'o').replace(/ğ/g, 'g').replace(/ş/g, 'sh').replace(/ç/g, 'ch');
  const target = norm(raw);
  const matched = SAMARKAND_DISTRICTS.find((d) => norm(d.name) === target);
  return matched ? { name: matched.name, lat: matched.lat, lng: matched.lng } : null;
}

export function getServicePriceRangeLabel(
  serviceId: YandexServiceType,
  rates: TariffRate[],
  lang: PortalLang,
): string {
  const hourly =
    rates.find((r) => r.serviceType === serviceId && r.durationType === 'hourly')?.rateSom ??
    DEFAULT_MINIMUM_WAGE_TARIFFS[serviceId].hourly;
  const fullDay =
    rates.find((r) => r.serviceType === serviceId && r.durationType === 'full_day')?.rateSom ??
    DEFAULT_MINIMUM_WAGE_TARIFFS[serviceId].full_day;

  const safeMin = Math.max(MIN_ORDER_RATE_SOM, Math.round(hourly));
  const safeMax = Math.max(safeMin, Math.round(fullDay));
  return `${formatSom(safeMin, lang)} – ${formatSom(safeMax, lang)}`;
}

export function formatLiveImpactSummary(stats: PortalLiveStats | null, lang: PortalLang): {
  workersDisplay: string;
  ordersDisplay: string;
  ready: boolean;
} {
  if (!stats) {
    return {
      workersDisplay: '—',
      ordersDisplay: '—',
      ready: false,
    };
  }
  const locale = lang === 'ru' ? 'ru-RU' : lang === 'en' ? 'en-US' : 'uz-UZ';
  const totalCompletedOrActive = Number(stats.activeContracts || 0) + Number(stats.completedContracts || 0);
  return {
    workersDisplay: Number(stats.workers || 0).toLocaleString(locale),
    ordersDisplay: totalCompletedOrActive.toLocaleString(locale),
    ready: true,
  };
}

export interface PortalCopy {
  topBar: {
    identity: string;
    aboutLink: string;
    fontScaleLabel: string;
  };
  nav: {
    platform: string;
    services: string;
    process: string;
    documents: string;
    safety: string;
    enterCta: string;
    openMapCta: string;
    menuLabel: string;
  };
  hero: {
    eyebrow: string;
    titleLead: string;
    titleAccent: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    trustLine: string;
    mapCardTitle: string;
    mapCardFooter: string;
    mapConfigLabel: string;
    mapConfigValue: string;
    mapAllActiveLabel: string;
    coverageStripRegions: string[];
    coverageStripMore: string;
    mapZoomIn: string;
    mapZoomOut: string;
    mapResetBounds: string;
    mapNationalSubtitle: string;
    mapTooltipActive: string;
  };
  trustStrip: {
    col1Label: string;
    col1Sub: string;
    col2Title: string;
    col2Sub: string;
    col3Title: string;
    col3Sub: string;
    col4Title: string;
    col4Sub: string;
  };
  servicesSection: {
    kicker: string;
    title: string;
    aside: string;
    ratePrefix: string;
    items: Record<YandexServiceType, { title: string; desc: string }>;
  };
  overviewSection: {
    kicker: string;
    title: string;
    body: string;
    cta: string;
    civicCaption: string;
    hubCaption: string;
    steps: Array<{ num: string; title: string; desc: string }>;
  };
  safetySection: {
    kicker: string;
    title: string;
    body: string;
    points: string[];
  };
  documentsSection: {
    kicker: string;
    title: string;
    aside: string;
    cards: Array<{ title: string; desc: string; linkLabel: string; to: string }>;
  };
  finalCta: {
    title: string;
    subtitle: string;
    cta: string;
  };
  footer: {
    tagline: string;
    colPlatform: string;
    colUsers: string;
    linksPlatform: Array<{ label: string; href: string }>;
    linksUsers: Array<{ label: string; to: string }>;
    copyright: string;
    scopeNote: string;
  };
}

export const PORTAL_COPY: Record<PortalLang, PortalCopy> = {
  uz: {
    topBar: {
      identity: 'Özbekiston böylab ayollar bandligi va xavfsiz mehnat platformasi',
      aboutLink: 'Loyiha haqida',
      fontScaleLabel: 'Matn ölçamini kattalaştiriş',
    },
    nav: {
      platform: 'Platforma',
      services: 'Xizmatlar',
      process: 'Qanday ishlaydi',
      documents: 'Hujjatlar',
      safety: 'Xavfsizlik',
      enterCta: 'Platformaga kiriş',
      openMapCta: 'Xaritani ochish',
      menuLabel: 'Menyuni ochish',
    },
    hero: {
      eyebrow: 'Ayollar mehnati uchun ishonchli raqamli infratuzilma',
      titleLead: 'Mehnatga yöl oçadigan ',
      titleAccent: 'mehrli qöllar.',
      subtitle:
        'Ayollarni KYC tekşiruvidan ötgan mutaxassislar va brigadalar safida, oilalar hamda taşkilotlarni esa yaqin hududdagi işonçli xizmatlar bilan boğlaymiz.',
      primaryCta: 'Xizmatlarni köriş',
      secondaryCta: 'Ish izlayman',
      trustLine: 'Şaxsiy ma’lumotlar himoyasi va SOS xavfsizlik vositalari bilan.',
      mapCardTitle: 'Özbekiston Respublikasi',
      mapCardFooter: '14 ta ma’muriy hudud · Yagona qamrov',
      mapConfigLabel: 'Qamrov hududi: Butun Özbekiston',
      mapConfigValue: '12 viloyat, Qoraqalpoğiston va Toşkent şahri',
      mapAllActiveLabel: 'Barcha 14 ta hududda faol',
      coverageStripRegions: [
        'Toshkent',
        'Samarqand',
        'Farğona',
        'Andijon',
        'Namangan',
        'Buxoro',
        'Qaşqadaryo',
        'Qoraqalpoğiston',
      ],
      coverageStripMore: '+6 hudud',
      mapZoomIn: 'Kattalashtirish',
      mapZoomOut: 'Kichiklashtirish',
      mapResetBounds: 'Özbekiston xaritasiga qaytiş',
      mapNationalSubtitle: 'Ayollar bandligi yagona milliy raqamli infratuzilmasi',
      mapTooltipActive: 'Yagona qamrovda faol',
    },
    trustStrip: {
      col1Label: 'Röyxatdan ötgan mutaxassis va buyurtmalar',
      col1Sub: 'Jonli ma’lumotlar bazasi körsatkiçlari',
      col2Title: 'Hamkorlik: Toyloq tumani hokimligi',
      col2Sub: 'Tasdiqlangan mahalliy hamkorlik va Ayollar daftari kömagi',
      col3Title: 'Xodimlar uchun bepul',
      col3Sub: 'Röyxatdan ötiş va takliflarni qabul qiliş tölovsiz',
      col4Title: 'Özbekiston böylab arxitektura',
      col4Sub: '12 viloyat, Qoraqalpoğiston va Toşkent şahri uçun tayyor',
    },
    servicesSection: {
      kicker: 'Platforma imkoniyatlari',
      title: 'Ishonchli xizmat. Yaqin hududda.',
      aside:
        'Oilalar va taşkilotlar tekşirilgan mutaxassis yoki 15–20 kişilik brigadani tanlaydi. Iş izlovçilar öz könikmalariga mos xavfsiz buyurtma oladi.',
      ratePrefix: 'Bozor stavkasi:',
      items: {
        childcare: {
          title: 'Bola parvarishi',
          desc: 'Tajribali enagalar, boğça va maktabdan keyingi parvariş hamda nazorat.',
        },
        house_cleaning: {
          title: 'Uy tozalash',
          desc: 'Muntazam va chuqur uy tozalash, ta’mirdan keyingi tartibga keltirish ishlari.',
        },
        hotel_cleaning: {
          title: 'Mehmonxona tozalash',
          desc: 'Mehmonxona, mehmon uyi va umumiy ovqatlanish obyektlari uchun xizmatlar.',
        },
        postpartum_care: {
          title: 'Chilla parvarishi',
          desc: 'Tuğruqdan keyingi davrda ona va çaqaloqqa uy şaroitida kömak.',
        },
        elder_care: {
          title: 'Keksalar parvarishi',
          desc: 'Kundalik hamrohlik, uy yumuşlari va tibbiy bölmagan ehtiyotkor ğamxörlik.',
        },
        other: {
          title: 'Boşqa uy xizmatlari',
          desc: 'Tikuvchilik, taom tayyorlash, mavsumiy brigada va kelishilgan maxsus ishlar.',
        },
      },
    },
    overviewSection: {
      kicker: 'Oddiy va tushunarli jarayon',
      title: 'Mos ishni topish — bir necha qadam.',
      body:
        'Xarita asosidagi qidiruv, Samarqand va Özbekiston mehnat bozori stavkalari hamda KYC tekşiruv mexanizmlari buyurtmaçi va mutaxassis örtasida şaffof kelişuvni ta’minlaydi.',
      cta: 'Xaritada buyurtma beriş',
      civicCaption: 'Özbekiston böylab şahar, tuman va mahallalar kesimida işlaşga möljallangan raqamli infratuzilma.',
      hubCaption: 'Mahallalar va Toyloq tumani hamkorligida ayollarni raqamli könikmalar va xavfsiz bandlikka yönaltiriş.',
      steps: [
        {
          num: '01',
          title: 'Hududni va xizmatni belgilang',
          desc: 'Buyurtmaçi xaritada nuqta qöyadi, yakka işçi yoki brigada, davomiylik (soatlik, yarim kun, töliq kun) hamda stavkani tanlaydi.',
        },
        {
          num: '02',
          title: 'Tekshirilgan mutaxassis topiladi',
          desc: 'Tizim 5–15 km radiusdagi KYC tasdiqlangan böş işçilarga taklif yuboradi; qabul qilingunça aniq manzil oşkor etilmaydi.',
        },
        {
          num: '03',
          title: 'Kelişuvni xavfsiz yakunlang',
          desc: 'Jonli holat kuzatuvi, bir tegişda SOS xabarnomasi va iş yakunida özaro baholaş orqali şaffof natija olinadi.',
        },
      ],
    },
    safetySection: {
      kicker: 'Ishonch — har bir bosqichda',
      title: 'Xavfsizlik va şaxsiy hayot ustuvor.',
      body:
        'Şaxsni tasdiqlaş (KYC) va sertifikatlarni tekşiriş jarayoni mutaxassis profillarini işonçli qiladi. Iş boşlanişidan oldin aniq uy manzili maxfiy saqlanadi.',
      points: [
        'Shaxs va sertifikat tekshiruvi (ID + selfi + OCR)',
        'Iş boşlangunça ~250 m taxminiy joylaşuv himoyasi',
        'Bir tegishda SOS va ishonchli kontaktlarga xabar',
        'Bank darajasidagi 4 xonali PIN va himoyalangan takliflar',
      ],
    },
    documentsSection: {
      kicker: 'Me’yoriy asos va hujjatlar',
      title: 'Şaffof qoidalar va oçiq yöriqnomalar.',
      aside:
        'Platformaning barça tariflari, şaxsiy ma’lumotlarni saqlaş siyosati va xavfsizlik talablari foydalanuvçilar uçun oçiq taqdim etiladi.',
      cards: [
        {
          title: 'Maxfiylik siyosati va ma’lumotlar himoyasi',
          desc: 'Joylaşuv koordinatalarini yaşiriş (~250 m), KYC hujjatlari xavfsizligi va şaxsiy ma’lumotlarni qayta işlaş tartibi.',
          linkLabel: 'Hujjatni öqiş',
          to: '/privacy',
        },
        {
          title: 'Mehnat haqi me’yorlari va kundalik tariflar',
          desc: 'Özbekiston Mehnat kodeksi (÷ 25,3) va bozor amaliyoti asosidagi soatlik (50–60 ming), yarim kunlik va töliq kunlik (150–200 ming söm) stavkalar.',
          linkLabel: 'Tariflarni xaritada köriş',
          to: '/xarita',
        },
        {
          title: 'KYC tekşiruvi va SOS xavfsizlik tartibi',
          desc: 'Mutaxassislarni pasport va jonli selfi orqali tasdiqlaş, işonçli kontaktlar va tezkor SOS signal mexanizmi.',
          linkLabel: 'Röyxatdan ötiş va tasdiqlaş',
          to: '/auth',
        },
      ],
    },
    finalCta: {
      title: 'Sizga kerakli xizmat yaqinroq.',
      subtitle: 'Platformada xizmat tanlang yoki tekşirilgan mutaxassis sifatida röyxatdan öting.',
      cta: 'Xizmat izlash',
    },
    footer: {
      tagline: 'Ayollar uçun munosib bandlik va xavfsiz mehnat imkoniyatlarini boğlovçi raqamli platforma.',
      colPlatform: 'Platforma',
      colUsers: 'Foydalanuvchilar uchun',
      linksPlatform: [
        { label: 'Xizmatlar', href: '#xizmatlar' },
        { label: 'Qanday ishlaydi', href: '#jarayon' },
        { label: 'Xavfsizlik va SOS', href: '#xavfsizlik' },
        { label: 'Hujjatlar', href: '#hujjatlar' },
      ],
      linksUsers: [
        { label: 'Buyurtma beriş (Xarita)', to: '/xarita' },
        { label: 'Mutaxassis bölib kiriş', to: '/auth?mode=register' },
        { label: 'Platformaga kiriş', to: '/auth' },
        { label: 'Maxfiylik siyosati', to: '/privacy' },
      ],
      copyright: '© 2026 Mehrli Qöllar. Barça huquqlar himoyalangan.',
      scopeNote:
        'Platforma Özbekiston böylab işlaş uçun möljallangan. Hozirgi hududiy boşlanğiç hamkorlik Samarqand viloyati va Toyloq tumani hokimligi bilan yölga qöyilgan.',
    },
  },
  ru: {
    topBar: {
      identity: 'Платформа женской занятости и безопасного труда по всему Узбекистану',
      aboutLink: 'О проекте',
      fontScaleLabel: 'Увеличить размер текста',
    },
    nav: {
      platform: 'Платформа',
      services: 'Услуги',
      process: 'Как работает',
      documents: 'Документы',
      safety: 'Безопасность',
      enterCta: 'Войти на платформу',
      openMapCta: 'Открыть карту',
      menuLabel: 'Открыть меню',
    },
    hero: {
      eyebrow: 'Надёжная цифровая инфраструктура для женской занятости',
      titleLead: 'Забота и труд на платформе ',
      titleAccent: 'Mehrli Qöllar.',
      subtitle:
        'Объединяем прошедших KYC-проверку специалисток и бригады с семьями и организациями через прозрачный подбор на карте.',
      primaryCta: 'Смотреть услуги',
      secondaryCta: 'Ищу работу',
      trustLine: 'С защитой персональных данных и экстренной кнопкой SOS.',
      mapCardTitle: 'Республика Узбекистан',
      mapCardFooter: '14 административных регионов · Единый охват',
      mapConfigLabel: 'Зона охвата: Весь Узбекистан',
      mapConfigValue: '12 областей, Каракалпакстан и г. Ташкент',
      mapAllActiveLabel: 'Активно во всех 14 регионах',
      coverageStripRegions: [
        'Ташкент',
        'Самарканд',
        'Фергана',
        'Андижан',
        'Наманган',
        'Бухара',
        'Кашкадарья',
        'Каракалпакстан',
      ],
      coverageStripMore: '+6 регионов',
      mapZoomIn: 'Приблизить',
      mapZoomOut: 'Отдалить',
      mapResetBounds: 'Вернуться к карте Узбекистана',
      mapNationalSubtitle: 'Единая цифровая инфраструктура женской занятости',
      mapTooltipActive: 'Активный охват платформы',
    },
    trustStrip: {
      col1Label: 'Специалисты и оформленные договоры',
      col1Sub: 'Актуальные данные из базы платформы',
      col2Title: 'Партнёрство: хокимият Тайлакского района',
      col2Sub: 'Подтверждённое районное взаимодействие и поддержка «Аёллар дафтари»',
      col3Title: 'Бесплатно для работниц',
      col3Sub: 'Регистрация, KYC-проверка и отклики без комиссии',
      col4Title: 'Готовность по всему Узбекистану',
      col4Sub: 'Архитектура для 12 областей, Каракалпакстана и Ташкента',
    },
    servicesSection: {
      kicker: 'Возможности платформы',
      title: 'Надёжный сервис. Рядом с вами.',
      aside:
        'Семьи и организации выбирают проверенных специалисток или бригады из 15–20 человек. Ищущие работу получают прозрачные заказы рядом с домом.',
      ratePrefix: 'Рыночная ставка:',
      items: {
        childcare: {
          title: 'Присмотр за детьми',
          desc: 'Проверенные няни, уход за малышами и сопровождение после школы.',
        },
        house_cleaning: {
          title: 'Уборка дома',
          desc: 'Регулярная, генеральная уборка и наведение порядка после ремонта.',
        },
        hotel_cleaning: {
          title: 'Уборка гостиниц',
          desc: 'Сервис для гостиниц, гостевых домов и заведений общественного питания.',
        },
        postpartum_care: {
          title: 'Послеродовой уход',
          desc: 'Деликатная помощь маме и новорождённому в домашних условиях.',
        },
        elder_care: {
          title: 'Уход за пожилыми',
          desc: 'Ежедневное сопровождение, помощь по дому и внимательный немедицинский уход.',
        },
        other: {
          title: 'Другие бытовые услуги',
          desc: 'Шитьё, приготовление еды, выезд бригады и согласованные работы.',
        },
      },
    },
    overviewSection: {
      kicker: 'Простой и понятный процесс',
      title: 'Найти подходящую работу — за несколько шагов.',
      body:
        'Поиск по карте, ориентиры оплаты труда по Узбекистану и обязательная проверка личности делают сотрудничество прозрачным для обеих сторон.',
      cta: 'Оформить заказ на карте',
      civicCaption: 'Единая цифровая инфраструктура, спроектированная для регионов, районов и махаллей Узбекистана.',
      hubCaption: 'Совместная работа с махаллями и Тайлакским районом для обучения и безопасного трудоустройства женщин.',
      steps: [
        {
          num: '01',
          title: 'Выберите услугу и район',
          desc: 'Заказчик ставит точку на карте, выбирает одного специалиста или бригаду, длительность и желаемую ставку.',
        },
        {
          num: '02',
          title: 'Подбор проверенного исполнителя',
          desc: 'Система находит свободных специалисток в радиусе 5–15 км; точный адрес скрыт до принятия заказа.',
        },
        {
          num: '03',
          title: 'Безопасное выполнение заказа',
          desc: 'Отслеживание этапов, кнопка SOS в одно касание и взаимная оценка по завершении работы.',
        },
      ],
    },
    safetySection: {
      kicker: 'Доверие на каждом этапе',
      title: 'Безопасность и приватность в приоритете.',
      body:
        'Верификация паспорта и сертификатов повышает доверие к анкетам, а точные координаты заказчика остаются скрытыми до подтверждения выхода.',
      points: [
        'Проверка личности и сертификатов (ID + селфи + OCR)',
        'Маскировка координат (~250 м) до принятия заказа',
        'Сигнал SOS в одно нажатие и доверенные контакты',
        'Банковский 4-значный PIN-код и защита учётных записей',
      ],
    },
    documentsSection: {
      kicker: 'Прозрачные правила и документы',
      title: 'Открытые стандарты и руководства.',
      aside:
        'Правила расчёта тарифов, защиты персональных данных и регламент верификации доступны каждому пользователю.',
      cards: [
        {
          title: 'Политика конфиденциальности и защиты данных',
          desc: 'Механизм скрытия точных координат (~250 м), хранение KYC-документов и права пользователей.',
          linkLabel: 'Открыть документ',
          to: '/privacy',
        },
        {
          title: 'Стандарты оплаты труда и тарифная сетка',
          desc: 'Ориентиры по Трудовому кодексу РУз (÷ 25,3) и дневным ставкам (150–200 тыс. сум/день, минимум 50 000 сум).',
          linkLabel: 'Смотреть тарифы на карте',
          to: '/xarita',
        },
        {
          title: 'Порядок KYC-верификации и протокол SOS',
          desc: 'Регистрация по номеру +998, проверка документов и настройка контактов экстренного оповещения.',
          linkLabel: 'Перейти к регистрации',
          to: '/auth',
        },
      ],
    },
    finalCta: {
      title: 'Нужный специалист ближе, чем кажется.',
      subtitle: 'Выберите услугу на карте или зарегистрируйтесь как проверенный специалист.',
      cta: 'Найти услугу',
    },
    footer: {
      tagline: 'Цифровая платформа достойной занятости и безопасного труда для женщин Узбекистана.',
      colPlatform: 'Платформа',
      colUsers: 'Пользователям',
      linksPlatform: [
        { label: 'Услуги', href: '#xizmatlar' },
        { label: 'Как работает', href: '#jarayon' },
        { label: 'Безопасность и SOS', href: '#xavfsizlik' },
        { label: 'Документы', href: '#hujjatlar' },
      ],
      linksUsers: [
        { label: 'Заказать на карте', to: '/xarita' },
        { label: 'Стать специалистом', to: '/auth?mode=register' },
        { label: 'Войти в кабинет', to: '/auth' },
        { label: 'Политика конфиденциальности', to: '/privacy' },
      ],
      copyright: '© 2026 Mehrli Qöllar. Все права защищены.',
      scopeNote:
        'Платформа спроектирована для работы по всему Узбекистану. Пилотное сотрудничество развёрнуто в Самаркандской области совместно с хокимиятом Тайлакского района.',
    },
  },
  en: {
    topBar: {
      identity: 'Nationwide women’s employment & safe labor platform for Uzbekistan',
      aboutLink: 'About platform',
      fontScaleLabel: 'Toggle larger text size',
    },
    nav: {
      platform: 'Platform',
      services: 'Services',
      process: 'How it works',
      documents: 'Documents',
      safety: 'Safety',
      enterCta: 'Sign in',
      openMapCta: 'Open live map',
      menuLabel: 'Open menu',
    },
    hero: {
      eyebrow: 'Trusted digital infrastructure for women’s employment',
      titleLead: 'Dignified work enabled by ',
      titleAccent: 'Mehrli Qöllar.',
      subtitle:
        'Connecting KYC-verified women specialists and organized brigades with households and institutions through map-based local coordination.',
      primaryCta: 'Browse services',
      secondaryCta: 'Find work',
      trustLine: 'Built with privacy-first coordinate protection and one-tap SOS alerts.',
      mapCardTitle: 'Republic of Uzbekistan',
      mapCardFooter: '14 administrative regions · Unified coverage',
      mapConfigLabel: 'Coverage zone: All of Uzbekistan',
      mapConfigValue: '12 regions, Karakalpakstan & Tashkent City',
      mapAllActiveLabel: 'Active across all 14 regions',
      coverageStripRegions: [
        'Tashkent',
        'Samarkand',
        'Fergana',
        'Andijan',
        'Namangan',
        'Bukhara',
        'Kashkadarya',
        'Karakalpakstan',
      ],
      coverageStripMore: '+6 regions',
      mapZoomIn: 'Zoom in',
      mapZoomOut: 'Zoom out',
      mapResetBounds: 'Reset map view',
      mapNationalSubtitle: 'Unified nationwide digital employment infrastructure',
      mapTooltipActive: 'Active platform coverage',
    },
    trustStrip: {
      col1Label: 'Verified specialists & completed agreements',
      col1Sub: 'Live counts directly from platform database',
      col2Title: 'Partner: Toyloq District Hokimligi',
      col2Sub: 'Confirmed municipal coordination & Ayollar daftari outreach',
      col3Title: 'Free for job seekers',
      col3Sub: 'Zero registration or commission fees for women workers',
      col4Title: 'Built for all of Uzbekistan',
      col4Sub: 'Ready across 12 regions, Karakalpakstan & Tashkent city',
    },
    servicesSection: {
      kicker: 'Platform capabilities',
      title: 'Trusted service. Close to home.',
      aside:
        'Families and organizations book vetted specialists or 15–20 worker brigades. Specialists receive safe, transparent local offers.',
      ratePrefix: 'Market rate:',
      items: {
        childcare: {
          title: 'Childcare',
          desc: 'Vetted babysitters, infant supervision, and dependable after-school care.',
        },
        house_cleaning: {
          title: 'House cleaning',
          desc: 'Routine residential housekeeping, deep cleaning, and post-renovation cleanup.',
        },
        hotel_cleaning: {
          title: 'Hospitality & hotel care',
          desc: 'Room turnover, guest-house upkeep, and commercial facility support.',
        },
        postpartum_care: {
          title: 'Postpartum care',
          desc: 'Dedicated postnatal home support for mothers and newborns.',
        },
        elder_care: {
          title: 'Elder care',
          desc: 'Daily companion support, household errands, and attentive non-medical care.',
        },
        other: {
          title: 'Other home services',
          desc: 'Tailoring, meal prep, seasonal brigade support, and custom tasks with clear briefs.',
        },
      },
    },
    overviewSection: {
      kicker: 'Clear operational workflow',
      title: 'Connecting safe work in three clear steps.',
      body:
        'Map-first discovery, Uzbekistan labor-rate benchmarks, and strict KYC verification ensure transparent agreements between clients and specialists.',
      cta: 'Book on the live map',
      civicCaption: 'Digital employment infrastructure architected for districts and mahallas across the Republic of Uzbekistan.',
      hubCaption: 'Coordinating community outreach, training recognition, and safe local work pathways with Toyloq District.',
      steps: [
        {
          num: '01',
          title: 'Set location and service type',
          desc: 'Place a pin on the map, choose a single specialist or brigade, duration tier, and transparent rate.',
        },
        {
          num: '02',
          title: 'Match with a verified specialist',
          desc: 'Available KYC-verified workers within 5–15 km receive offers while exact addresses stay masked.',
        },
        {
          num: '03',
          title: 'Complete safely with SOS cover',
          desc: 'Track live order status, trigger one-tap SOS alerts if needed, and exchange mutual ratings.',
        },
      ],
    },
    safetySection: {
      kicker: 'Trust at every step',
      title: 'Safety and personal privacy first.',
      body:
        'Passport and certificate verification protects both sides, while exact street locations remain obfuscated until a worker accepts.',
      points: [
        'Identity & certificate KYC verification (ID + selfie + OCR)',
        '~250m approximate location privacy prior to acceptance',
        'One-tap SOS alert to trusted contacts & dispatch center',
        'Bank-style 4-digit PIN lock & protected session tokens',
      ],
    },
    documentsSection: {
      kicker: 'Standards & documentation',
      title: 'Transparent rules and platform guides.',
      aside:
        'Data protection commitments, wage floor standards, and verification guidelines are openly documented for every participant.',
      cards: [
        {
          title: 'Privacy policy & coordinate protection',
          desc: 'How pre-accept coordinate masking (~250m), encrypted KYC files, and session controls protect users.',
          linkLabel: 'Read policy',
          to: '/privacy',
        },
        {
          title: 'Wage benchmarks & tariff rules',
          desc: 'Labor Code daily divisor (÷ 25.3), market daily rates (150k–200k UZS), and 50,000 UZS minimum floor.',
          linkLabel: 'View live tariffs on map',
          to: '/xarita',
        },
        {
          title: 'KYC verification & SOS safety protocol',
          desc: 'Simple +998 onboarding, identity checks, trusted contact registration, and live safety dispatch.',
          linkLabel: 'Go to registration',
          to: '/auth',
        },
      ],
    },
    finalCta: {
      title: 'Trusted help is closer than you think.',
      subtitle: 'Book a verified specialist on the map or register your professional profile today.',
      cta: 'Explore services',
    },
    footer: {
      tagline: 'Digital coordination platform for dignified, safe women’s employment across Uzbekistan.',
      colPlatform: 'Platform',
      colUsers: 'For users',
      linksPlatform: [
        { label: 'Services', href: '#xizmatlar' },
        { label: 'How it works', href: '#jarayon' },
        { label: 'Safety & SOS', href: '#xavfsizlik' },
        { label: 'Documents', href: '#hujjatlar' },
      ],
      linksUsers: [
        { label: 'Book on live map', to: '/xarita' },
        { label: 'Register as specialist', to: '/auth?mode=register' },
        { label: 'Sign in to portal', to: '/auth' },
        { label: 'Privacy policy', to: '/privacy' },
      ],
      copyright: '© 2026 Mehrli Qöllar. All rights reserved.',
      scopeNote:
        'Architected for nationwide deployment across Uzbekistan. Initial municipal partnership operates with Toyloq District Hokimligi in Samarkand Region.',
    },
  },
};
