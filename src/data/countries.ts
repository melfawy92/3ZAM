import type { CountryInfo, UiLanguage } from '../types/product.ts';

export const COUNTRIES: CountryInfo[] = [
  // Arab countries
  { code: 'EG', nameAr: 'مصر', nameEn: 'Egypt', currencyCode: 'EGP', currencySymbol: 'ج.م', currencyNameAr: 'الجنيه المصري', currencyNameEn: 'Egyptian Pound', decimals: 0, region: 'arab', keywords: 'egypt cairo egyptian مصر القاهرة جنيه مصري' },
  { code: 'SA', nameAr: 'السعودية', nameEn: 'Saudi Arabia', currencyCode: 'SAR', currencySymbol: 'ر.س', currencyNameAr: 'الريال السعودي', currencyNameEn: 'Saudi Riyal', decimals: 0, region: 'arab', keywords: 'saudi arabia ksa riyadh jeddah السعودية الرياض جدة ريال' },
  { code: 'AE', nameAr: 'الإمارات', nameEn: 'United Arab Emirates', currencyCode: 'AED', currencySymbol: 'د.إ', currencyNameAr: 'الدرهم الإماراتي', currencyNameEn: 'UAE Dirham', decimals: 0, region: 'arab', keywords: 'uae dubai abu dhabi الامارات الإمارات دبي أبوظبي درهم' },
  { code: 'KW', nameAr: 'الكويت', nameEn: 'Kuwait', currencyCode: 'KWD', currencySymbol: 'د.ك', currencyNameAr: 'الدينار الكويتي', currencyNameEn: 'Kuwaiti Dinar', decimals: 3, region: 'arab', keywords: 'kuwait الكويت دينار كويتي' },
  { code: 'QA', nameAr: 'قطر', nameEn: 'Qatar', currencyCode: 'QAR', currencySymbol: 'ر.ق', currencyNameAr: 'الريال القطري', currencyNameEn: 'Qatari Riyal', decimals: 0, region: 'arab', keywords: 'qatar doha قطر الدوحة ريال' },
  { code: 'BH', nameAr: 'البحرين', nameEn: 'Bahrain', currencyCode: 'BHD', currencySymbol: 'د.ب', currencyNameAr: 'الدينار البحريني', currencyNameEn: 'Bahraini Dinar', decimals: 3, region: 'arab', keywords: 'bahrain البحرين دينار بحريني' },
  { code: 'OM', nameAr: 'عُمان', nameEn: 'Oman', currencyCode: 'OMR', currencySymbol: 'ر.ع', currencyNameAr: 'الريال العُماني', currencyNameEn: 'Omani Rial', decimals: 3, region: 'arab', keywords: 'oman muscat عمان عُمان مسقط ريال عماني' },
  { code: 'JO', nameAr: 'الأردن', nameEn: 'Jordan', currencyCode: 'JOD', currencySymbol: 'د.أ', currencyNameAr: 'الدينار الأردني', currencyNameEn: 'Jordanian Dinar', decimals: 2, region: 'arab', keywords: 'jordan amman الاردن الأردن عمان دينار أردني' },
  { code: 'LB', nameAr: 'لبنان', nameEn: 'Lebanon', currencyCode: 'LBP', currencySymbol: 'ل.ل', currencyNameAr: 'الليرة اللبنانية', currencyNameEn: 'Lebanese Pound', decimals: 0, region: 'arab', keywords: 'lebanon beirut لبنان بيروت ليرة' },
  { code: 'IQ', nameAr: 'العراق', nameEn: 'Iraq', currencyCode: 'IQD', currencySymbol: 'د.ع', currencyNameAr: 'الدينار العراقي', currencyNameEn: 'Iraqi Dinar', decimals: 0, region: 'arab', keywords: 'iraq baghdad العراق بغداد دينار عراقي' },
  { code: 'MA', nameAr: 'المغرب', nameEn: 'Morocco', currencyCode: 'MAD', currencySymbol: 'د.م', currencyNameAr: 'الدرهم المغربي', currencyNameEn: 'Moroccan Dirham', decimals: 0, region: 'arab', keywords: 'morocco casablanca rabat المغرب الدار البيضاء درهم مغربي' },
  { code: 'DZ', nameAr: 'الجزائر', nameEn: 'Algeria', currencyCode: 'DZD', currencySymbol: 'د.ج', currencyNameAr: 'الدينار الجزائري', currencyNameEn: 'Algerian Dinar', decimals: 0, region: 'arab', keywords: 'algeria algiers الجزائر دينار جزائري' },
  { code: 'TN', nameAr: 'تونس', nameEn: 'Tunisia', currencyCode: 'TND', currencySymbol: 'د.ت', currencyNameAr: 'الدينار التونسي', currencyNameEn: 'Tunisian Dinar', decimals: 3, region: 'arab', keywords: 'tunisia تونس دينار تونسي' },
  { code: 'LY', nameAr: 'ليبيا', nameEn: 'Libya', currencyCode: 'LYD', currencySymbol: 'د.ل', currencyNameAr: 'الدينار الليبي', currencyNameEn: 'Libyan Dinar', decimals: 2, region: 'arab', keywords: 'libya tripoli ليبيا طرابلس دينار ليبي' },
  { code: 'SD', nameAr: 'السودان', nameEn: 'Sudan', currencyCode: 'SDG', currencySymbol: 'ج.س', currencyNameAr: 'الجنيه السوداني', currencyNameEn: 'Sudanese Pound', decimals: 0, region: 'arab', keywords: 'sudan khartoum السودان جنيه سوداني' },
  { code: 'PS', nameAr: 'فلسطين', nameEn: 'Palestine', currencyCode: 'ILS', currencySymbol: '₪', currencyNameAr: 'الشيكل', currencyNameEn: 'Israeli Shekel', decimals: 0, region: 'arab', keywords: 'palestine فلسطين شيكل' },
  { code: 'YE', nameAr: 'اليمن', nameEn: 'Yemen', currencyCode: 'YER', currencySymbol: 'ر.ي', currencyNameAr: 'الريال اليمني', currencyNameEn: 'Yemeni Rial', decimals: 0, region: 'arab', keywords: 'yemen اليمن ريال يمني' },
  { code: 'SY', nameAr: 'سوريا', nameEn: 'Syria', currencyCode: 'SYP', currencySymbol: 'ل.س', currencyNameAr: 'الليرة السورية', currencyNameEn: 'Syrian Pound', decimals: 0, region: 'arab', keywords: 'syria damascus سوريا ليرة سورية' },

  // Global countries
  { code: 'US', nameAr: 'الولايات المتحدة', nameEn: 'United States', currencyCode: 'USD', currencySymbol: '$', currencyNameAr: 'الدولار الأمريكي', currencyNameEn: 'US Dollar', decimals: 2, region: 'global', keywords: 'usa united states america امريكا أمريكا دولار' },
  { code: 'GB', nameAr: 'المملكة المتحدة', nameEn: 'United Kingdom', currencyCode: 'GBP', currencySymbol: '£', currencyNameAr: 'الجنيه الإسترليني', currencyNameEn: 'British Pound', decimals: 2, region: 'global', keywords: 'uk britain london england بريطانيا لندن استرليني' },
  { code: 'DE', nameAr: 'ألمانيا', nameEn: 'Germany', currencyCode: 'EUR', currencySymbol: '€', currencyNameAr: 'اليورو', currencyNameEn: 'Euro', decimals: 2, region: 'global', keywords: 'germany berlin المانيا ألمانيا يورو' },
  { code: 'FR', nameAr: 'فرنسا', nameEn: 'France', currencyCode: 'EUR', currencySymbol: '€', currencyNameAr: 'اليورو', currencyNameEn: 'Euro', decimals: 2, region: 'global', keywords: 'france paris فرنسا باريس يورو' },
  { code: 'IT', nameAr: 'إيطاليا', nameEn: 'Italy', currencyCode: 'EUR', currencySymbol: '€', currencyNameAr: 'اليورو', currencyNameEn: 'Euro', decimals: 2, region: 'global', keywords: 'italy rome ايطاليا إيطاليا يورو' },
  { code: 'ES', nameAr: 'إسبانيا', nameEn: 'Spain', currencyCode: 'EUR', currencySymbol: '€', currencyNameAr: 'اليورو', currencyNameEn: 'Euro', decimals: 2, region: 'global', keywords: 'spain madrid اسبانيا إسبانيا يورو' },
  { code: 'NL', nameAr: 'هولندا', nameEn: 'Netherlands', currencyCode: 'EUR', currencySymbol: '€', currencyNameAr: 'اليورو', currencyNameEn: 'Euro', decimals: 2, region: 'global', keywords: 'netherlands holland amsterdam هولندا يورو' },
  { code: 'CA', nameAr: 'كندا', nameEn: 'Canada', currencyCode: 'CAD', currencySymbol: 'CA$', currencyNameAr: 'الدولار الكندي', currencyNameEn: 'Canadian Dollar', decimals: 2, region: 'global', keywords: 'canada toronto كندا دولار كندي' },
  { code: 'AU', nameAr: 'أستراليا', nameEn: 'Australia', currencyCode: 'AUD', currencySymbol: 'A$', currencyNameAr: 'الدولار الأسترالي', currencyNameEn: 'Australian Dollar', decimals: 2, region: 'global', keywords: 'australia sydney استراليا أستراليا دولار أسترالي' },
  { code: 'TR', nameAr: 'تركيا', nameEn: 'Turkey', currencyCode: 'TRY', currencySymbol: '₺', currencyNameAr: 'الليرة التركية', currencyNameEn: 'Turkish Lira', decimals: 0, region: 'global', keywords: 'turkey istanbul turkiye تركيا اسطنبول ليرة تركية' },
  { code: 'MY', nameAr: 'ماليزيا', nameEn: 'Malaysia', currencyCode: 'MYR', currencySymbol: 'RM', currencyNameAr: 'الرينغيت الماليزي', currencyNameEn: 'Malaysian Ringgit', decimals: 2, region: 'global', keywords: 'malaysia ماليزيا رينغيت' },
  { code: 'ID', nameAr: 'إندونيسيا', nameEn: 'Indonesia', currencyCode: 'IDR', currencySymbol: 'Rp', currencyNameAr: 'الروبية الإندونيسية', currencyNameEn: 'Indonesian Rupiah', decimals: 0, region: 'global', keywords: 'indonesia اندونيسيا إندونيسيا روبية' },
  { code: 'JP', nameAr: 'اليابان', nameEn: 'Japan', currencyCode: 'JPY', currencySymbol: '¥', currencyNameAr: 'الين الياباني', currencyNameEn: 'Japanese Yen', decimals: 0, region: 'global', keywords: 'japan tokyo اليابان ين' },
  { code: 'KR', nameAr: 'كوريا الجنوبية', nameEn: 'South Korea', currencyCode: 'KRW', currencySymbol: '₩', currencyNameAr: 'الوون الكوري', currencyNameEn: 'South Korean Won', decimals: 0, region: 'global', keywords: 'south korea seoul كوريا وون' },
  { code: 'CN', nameAr: 'الصين', nameEn: 'China', currencyCode: 'CNY', currencySymbol: '¥', currencyNameAr: 'اليوان الصيني', currencyNameEn: 'Chinese Yuan', decimals: 2, region: 'global', keywords: 'china beijing الصين يوان' },
  { code: 'IN', nameAr: 'الهند', nameEn: 'India', currencyCode: 'INR', currencySymbol: '₹', currencyNameAr: 'الروبية الهندية', currencyNameEn: 'Indian Rupee', decimals: 0, region: 'global', keywords: 'india الهند روبية' },
];

export const DEFAULT_COUNTRY_CODE = 'EG';

export function getCountryByCode(code: string): CountryInfo {
  return COUNTRIES.find((c) => c.code === code) ?? COUNTRIES[0];
}

function formatNumber(amount: number, decimals: number): string {
  const isWhole = Math.abs(amount - Math.round(amount)) < 0.001;
  const maxFrac = isWhole ? 0 : Math.min(decimals, 3);
  const minFrac = isWhole ? 0 : Math.min(decimals, 2);
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: minFrac,
    maximumFractionDigits: maxFrac,
  }).format(amount);
}

/**
 * Formats a product price range strictly using the selected country's currency.
 * Ensures Egypt always shows EGP / ج.م, Kuwait always shows KWD / د.ك, etc.
 */
export function formatLocalPriceRange(
  localMin: number | null | undefined,
  localMax: number | null | undefined,
  countryCode: string,
  uiLang: UiLanguage,
  fallbackRange?: string
): string {
  const country = getCountryByCode(countryCode);
  const unit = uiLang === 'ar' ? country.currencySymbol : country.currencyCode;

  const hasMin = typeof localMin === 'number' && Number.isFinite(localMin) && localMin > 0;
  const hasMax = typeof localMax === 'number' && Number.isFinite(localMax) && localMax > 0;

  if (hasMin && hasMax) {
    const low = Math.min(localMin, localMax);
    const high = Math.max(localMin, localMax);
    if (Math.abs(high - low) < 0.001) {
      return `${formatNumber(low, country.decimals)} ${unit}`;
    }
    return `${formatNumber(low, country.decimals)} – ${formatNumber(high, country.decimals)} ${unit}`;
  }

  if (hasMin) {
    return `${formatNumber(localMin, country.decimals)} ${unit}`;
  }

  if (hasMax) {
    return `${formatNumber(localMax, country.decimals)} ${unit}`;
  }

  if (fallbackRange && fallbackRange.trim() && fallbackRange.trim() !== '—') {
    const cleaned = fallbackRange
      .replace(/\b(USD|EUR|GBP|SAR|AED|EGP|KWD|QAR|BHD|OMR|JOD|LBP|IQD|MAD|DZD|TND|LYD|SDG|ILS|YER|SYP|TRY|CAD|AUD|MYR|IDR|JPY|KRW|CNY|INR)\b/gi, '')
      .replace(/[\$€£₺₹¥₩]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (cleaned) {
      return `${cleaned} ${unit}`;
    }
  }

  return '—';
}
