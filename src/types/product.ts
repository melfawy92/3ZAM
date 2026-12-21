export interface LocalizedText {
  ar: string;
  en: string;
}

export interface CountryInfo {
  code: string;
  nameAr: string;
  nameEn: string;
  currencyCode: string;
  currencySymbol: string;
  currencyNameAr: string;
  currencyNameEn: string;
  decimals: number;
  region: 'arab' | 'global';
  keywords: string;
}

export interface ProductSpec {
  labelAr: string;
  labelEn: string;
  valueAr: string;
  valueEn: string;
}

export interface RetailerInfo {
  name: string;
  type: 'online' | 'pharmacy' | 'retail' | 'official' | 'marketplace';
  noteAr: string;
  noteEn: string;
  url?: string;
}

export interface GroundedSource {
  url: string;
  title?: string;
}

export interface ProductAnalysis {
  id: string;
  timestamp: number;
  imagePreview?: string;
  countryCode: string;
  countryNameAr: string;
  countryNameEn: string;
  currencyCode: string;
  currencyNameAr?: string;
  currencyNameEn?: string;
  currencySymbol?: string;
  grounded?: boolean;
  detected: boolean;
  confidence: 'high' | 'medium' | 'low';
  brand: string;
  modelOrVariant: string;
  category: LocalizedText;
  name: LocalizedText;
  description: LocalizedText;
  usage: {
    summaryAr: string;
    summaryEn: string;
    stepsAr: string[];
    stepsEn: string[];
    warningsAr: string;
    warningsEn: string;
  };
  keySpecs: ProductSpec[];
  pricing: {
    localRange: string;
    localMin: number | null;
    localMax: number | null;
    currency: string;
    usdEstimate: string;
    noteAr: string;
    noteEn: string;
  };
  availability: {
    status: 'available' | 'limited' | 'rare' | 'unavailable';
    summaryAr: string;
    summaryEn: string;
    retailers: RetailerInfo[];
    alternativesNoteAr: string;
    alternativesNoteEn: string;
  };
  sources: GroundedSource[];
}

export type UiLanguage = 'ar' | 'en';
export type ContentLanguageMode = 'both' | 'ar' | 'en';
export type ActiveView = 'scan' | 'history' | 'guide';
