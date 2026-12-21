import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

const MAX_BASE64_LENGTH = 11_000_000; // ~8 MB binary

// Canonical server-side country -> currency map so every country always uses its exact official currency
interface ServerCountryCurrency {
  nameAr: string;
  nameEn: string;
  currencyCode: string;
  currencySymbol: string;
  currencyNameAr: string;
  currencyNameEn: string;
  decimals: number;
}

const COUNTRY_CURRENCIES: Record<string, ServerCountryCurrency> = {
  EG: { nameAr: 'مصر', nameEn: 'Egypt', currencyCode: 'EGP', currencySymbol: 'ج.م', currencyNameAr: 'الجنيه المصري', currencyNameEn: 'Egyptian Pound', decimals: 0 },
  SA: { nameAr: 'السعودية', nameEn: 'Saudi Arabia', currencyCode: 'SAR', currencySymbol: 'ر.س', currencyNameAr: 'الريال السعودي', currencyNameEn: 'Saudi Riyal', decimals: 0 },
  AE: { nameAr: 'الإمارات', nameEn: 'United Arab Emirates', currencyCode: 'AED', currencySymbol: 'د.إ', currencyNameAr: 'الدرهم الإماراتي', currencyNameEn: 'UAE Dirham', decimals: 0 },
  KW: { nameAr: 'الكويت', nameEn: 'Kuwait', currencyCode: 'KWD', currencySymbol: 'د.ك', currencyNameAr: 'الدينار الكويتي', currencyNameEn: 'Kuwaiti Dinar', decimals: 3 },
  QA: { nameAr: 'قطر', nameEn: 'Qatar', currencyCode: 'QAR', currencySymbol: 'ر.ق', currencyNameAr: 'الريال القطري', currencyNameEn: 'Qatari Riyal', decimals: 0 },
  BH: { nameAr: 'البحرين', nameEn: 'Bahrain', currencyCode: 'BHD', currencySymbol: 'د.ب', currencyNameAr: 'الدينار البحريني', currencyNameEn: 'Bahraini Dinar', decimals: 3 },
  OM: { nameAr: 'عُمان', nameEn: 'Oman', currencyCode: 'OMR', currencySymbol: 'ر.ع', currencyNameAr: 'الريال العُماني', currencyNameEn: 'Omani Rial', decimals: 3 },
  JO: { nameAr: 'الأردن', nameEn: 'Jordan', currencyCode: 'JOD', currencySymbol: 'د.أ', currencyNameAr: 'الدينار الأردني', currencyNameEn: 'Jordanian Dinar', decimals: 2 },
  LB: { nameAr: 'لبنان', nameEn: 'Lebanon', currencyCode: 'LBP', currencySymbol: 'ل.ل', currencyNameAr: 'الليرة اللبنانية', currencyNameEn: 'Lebanese Pound', decimals: 0 },
  IQ: { nameAr: 'العراق', nameEn: 'Iraq', currencyCode: 'IQD', currencySymbol: 'د.ع', currencyNameAr: 'الدينار العراقي', currencyNameEn: 'Iraqi Dinar', decimals: 0 },
  MA: { nameAr: 'المغرب', nameEn: 'Morocco', currencyCode: 'MAD', currencySymbol: 'د.م', currencyNameAr: 'الدرهم المغربي', currencyNameEn: 'Moroccan Dirham', decimals: 0 },
  DZ: { nameAr: 'الجزائر', nameEn: 'Algeria', currencyCode: 'DZD', currencySymbol: 'د.ج', currencyNameAr: 'الدينار الجزائري', currencyNameEn: 'Algerian Dinar', decimals: 0 },
  TN: { nameAr: 'تونس', nameEn: 'Tunisia', currencyCode: 'TND', currencySymbol: 'د.ت', currencyNameAr: 'الدينار التونسي', currencyNameEn: 'Tunisian Dinar', decimals: 3 },
  LY: { nameAr: 'ليبيا', nameEn: 'Libya', currencyCode: 'LYD', currencySymbol: 'د.ل', currencyNameAr: 'الدينار الليبي', currencyNameEn: 'Libyan Dinar', decimals: 2 },
  SD: { nameAr: 'السودان', nameEn: 'Sudan', currencyCode: 'SDG', currencySymbol: 'ج.س', currencyNameAr: 'الجنيه السوداني', currencyNameEn: 'Sudanese Pound', decimals: 0 },
  PS: { nameAr: 'فلسطين', nameEn: 'Palestine', currencyCode: 'ILS', currencySymbol: '₪', currencyNameAr: 'الشيكل', currencyNameEn: 'Israeli Shekel', decimals: 0 },
  YE: { nameAr: 'اليمن', nameEn: 'Yemen', currencyCode: 'YER', currencySymbol: 'ر.ي', currencyNameAr: 'الريال اليمني', currencyNameEn: 'Yemeni Rial', decimals: 0 },
  SY: { nameAr: 'سوريا', nameEn: 'Syria', currencyCode: 'SYP', currencySymbol: 'ل.س', currencyNameAr: 'الليرة السورية', currencyNameEn: 'Syrian Pound', decimals: 0 },
  US: { nameAr: 'الولايات المتحدة', nameEn: 'United States', currencyCode: 'USD', currencySymbol: '$', currencyNameAr: 'الدولار الأمريكي', currencyNameEn: 'US Dollar', decimals: 2 },
  GB: { nameAr: 'المملكة المتحدة', nameEn: 'United Kingdom', currencyCode: 'GBP', currencySymbol: '£', currencyNameAr: 'الجنيه الإسترليني', currencyNameEn: 'British Pound', decimals: 2 },
  DE: { nameAr: 'ألمانيا', nameEn: 'Germany', currencyCode: 'EUR', currencySymbol: '€', currencyNameAr: 'اليورو', currencyNameEn: 'Euro', decimals: 2 },
  FR: { nameAr: 'فرنسا', nameEn: 'France', currencyCode: 'EUR', currencySymbol: '€', currencyNameAr: 'اليورو', currencyNameEn: 'Euro', decimals: 2 },
  IT: { nameAr: 'إيطاليا', nameEn: 'Italy', currencyCode: 'EUR', currencySymbol: '€', currencyNameAr: 'اليورو', currencyNameEn: 'Euro', decimals: 2 },
  ES: { nameAr: 'إسبانيا', nameEn: 'Spain', currencyCode: 'EUR', currencySymbol: '€', currencyNameAr: 'اليورو', currencyNameEn: 'Euro', decimals: 2 },
  NL: { nameAr: 'هولندا', nameEn: 'Netherlands', currencyCode: 'EUR', currencySymbol: '€', currencyNameAr: 'اليورو', currencyNameEn: 'Euro', decimals: 2 },
  CA: { nameAr: 'كندا', nameEn: 'Canada', currencyCode: 'CAD', currencySymbol: 'CA$', currencyNameAr: 'الدولار الكندي', currencyNameEn: 'Canadian Dollar', decimals: 2 },
  AU: { nameAr: 'أستراليا', nameEn: 'Australia', currencyCode: 'AUD', currencySymbol: 'A$', currencyNameAr: 'الدولار الأسترالي', currencyNameEn: 'Australian Dollar', decimals: 2 },
  TR: { nameAr: 'تركيا', nameEn: 'Turkey', currencyCode: 'TRY', currencySymbol: '₺', currencyNameAr: 'الليرة التركية', currencyNameEn: 'Turkish Lira', decimals: 0 },
  MY: { nameAr: 'ماليزيا', nameEn: 'Malaysia', currencyCode: 'MYR', currencySymbol: 'RM', currencyNameAr: 'الرينغيت الماليزي', currencyNameEn: 'Malaysian Ringgit', decimals: 2 },
  ID: { nameAr: 'إندونيسيا', nameEn: 'Indonesia', currencyCode: 'IDR', currencySymbol: 'Rp', currencyNameAr: 'الروبية الإندونيسية', currencyNameEn: 'Indonesian Rupiah', decimals: 0 },
  JP: { nameAr: 'اليابان', nameEn: 'Japan', currencyCode: 'JPY', currencySymbol: '¥', currencyNameAr: 'الين الياباني', currencyNameEn: 'Japanese Yen', decimals: 0 },
  KR: { nameAr: 'كوريا الجنوبية', nameEn: 'South Korea', currencyCode: 'KRW', currencySymbol: '₩', currencyNameAr: 'الوون الكوري', currencyNameEn: 'South Korean Won', decimals: 0 },
  CN: { nameAr: 'الصين', nameEn: 'China', currencyCode: 'CNY', currencySymbol: '¥', currencyNameAr: 'اليوان الصيني', currencyNameEn: 'Chinese Yuan', decimals: 2 },
  IN: { nameAr: 'الهند', nameEn: 'India', currencyCode: 'INR', currencySymbol: '₹', currencyNameAr: 'الروبية الهندية', currencyNameEn: 'Indian Rupee', decimals: 0 },
};

function resolveCountry(codeInput: unknown, fallbackEn?: unknown, fallbackAr?: unknown, fallbackCurrency?: unknown): { code: string } & ServerCountryCurrency {
  const code = sanitizeText(codeInput, 5).toUpperCase();
  if (code && COUNTRY_CURRENCIES[code]) {
    return { code, ...COUNTRY_CURRENCIES[code] };
  }
  const cleanCode = code || 'EG';
  const defaultMeta = COUNTRY_CURRENCIES.EG;
  return {
    code: cleanCode,
    nameAr: sanitizeText(fallbackAr, 60) || defaultMeta.nameAr,
    nameEn: sanitizeText(fallbackEn, 60) || defaultMeta.nameEn,
    currencyCode: sanitizeText(fallbackCurrency, 8).toUpperCase() || defaultMeta.currencyCode,
    currencySymbol: sanitizeText(fallbackCurrency, 8).toUpperCase() || defaultMeta.currencySymbol,
    currencyNameAr: defaultMeta.currencyNameAr,
    currencyNameEn: defaultMeta.currencyNameEn,
    decimals: 2,
  };
}

// Optional live Google Search grounding (off by default to avoid 20-40s 429 quota stalls on keys without grounding quota)
const ENABLE_SEARCH_GROUNDING = process.env.ENABLE_SEARCH_GROUNDING === 'true';
let searchGroundingCooldownUntil = 0;

let cachedGeminiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (cachedGeminiClient) return cachedGeminiClient;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('MISSING_GEMINI_API_KEY');
  }
  cachedGeminiClient = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
  return cachedGeminiClient;
}

// Fast in-memory cache for repeated country price/availability lookups (30 min TTL, max 100 entries)
const COUNTRY_CACHE_TTL_MS = 30 * 60 * 1000;
const COUNTRY_CACHE_MAX = 100;
const countryResultCache = new Map<string, { expiresAt: number; payload: Record<string, unknown> }>();

function getCachedCountryResult(key: string): Record<string, unknown> | null {
  const entry = countryResultCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    countryResultCache.delete(key);
    return null;
  }
  return entry.payload;
}

function setCachedCountryResult(key: string, payload: Record<string, unknown>): void {
  if (countryResultCache.size >= COUNTRY_CACHE_MAX) {
    const oldestKey = countryResultCache.keys().next().value;
    if (oldestKey) countryResultCache.delete(oldestKey);
  }
  countryResultCache.set(key, { expiresAt: Date.now() + COUNTRY_CACHE_TTL_MS, payload });
}

// Clean JSON Schema without array type unions (compatible with Gemini Interactions API)
const PRICING_SCHEMA = {
  type: 'object',
  properties: {
    localRange: {
      type: 'string',
      description: 'Human-readable estimated price range strictly in the requested country local currency code.',
    },
    localMin: {
      type: 'number',
      description: 'Numeric minimum estimated price strictly in the requested country local currency.',
    },
    localMax: {
      type: 'number',
      description: 'Numeric maximum estimated price strictly in the requested country local currency.',
    },
    currency: {
      type: 'string',
      description: 'Exact 3-letter ISO currency code matching the requested country.',
    },
    usdEstimate: {
      type: 'string',
      description: 'Approximate USD equivalent, e.g. "$13 - $17".',
    },
    noteAr: {
      type: 'string',
      description: 'Brief Arabic note about price variation, taxes, or import fees mentioning the local currency name.',
    },
    noteEn: {
      type: 'string',
      description: 'Brief English note about price variation, taxes, or import fees.',
    },
  },
  required: ['localRange', 'currency', 'usdEstimate', 'noteAr', 'noteEn'],
};

const AVAILABILITY_SCHEMA = {
  type: 'object',
  properties: {
    status: {
      type: 'string',
      enum: ['available', 'limited', 'rare', 'unavailable'],
    },
    summaryAr: { type: 'string' },
    summaryEn: { type: 'string' },
    retailers: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          type: {
            type: 'string',
            enum: ['online', 'pharmacy', 'retail', 'official', 'marketplace'],
          },
          noteAr: { type: 'string' },
          noteEn: { type: 'string' },
          url: { type: 'string' },
        },
        required: ['name', 'type', 'noteAr', 'noteEn'],
      },
    },
    alternativesNoteAr: { type: 'string' },
    alternativesNoteEn: { type: 'string' },
  },
  required: ['status', 'summaryAr', 'summaryEn', 'retailers', 'alternativesNoteAr', 'alternativesNoteEn'],
};

const PRODUCT_ANALYSIS_SCHEMA = {
  type: 'object',
  properties: {
    detected: {
      type: 'boolean',
      description: 'True if the image clearly shows an identifiable commercial product or item. False if blurry, blank, or not a product.',
    },
    confidence: {
      type: 'string',
      enum: ['high', 'medium', 'low'],
      description: 'Confidence level of exact product identification.',
    },
    brand: {
      type: 'string',
      description: 'Brand or manufacturer name in standard English/Latin form, or empty string if unknown.',
    },
    modelOrVariant: {
      type: 'string',
      description: 'Specific model, size, shade, or variant visible (e.g. 50ml, Pro Max, SPF 50+).',
    },
    category: {
      type: 'object',
      properties: {
        ar: { type: 'string' },
        en: { type: 'string' },
      },
      required: ['ar', 'en'],
    },
    name: {
      type: 'object',
      properties: {
        ar: { type: 'string', description: 'Clear accurate Arabic product name.' },
        en: { type: 'string', description: 'Clear accurate English product name.' },
      },
      required: ['ar', 'en'],
    },
    description: {
      type: 'object',
      properties: {
        ar: { type: 'string', description: 'Detailed, natural Arabic description explaining what the product is, its key benefits, and materials/ingredients.' },
        en: { type: 'string', description: 'Detailed, natural English description explaining what the product is, its key benefits, and materials/ingredients.' },
      },
      required: ['ar', 'en'],
    },
    usage: {
      type: 'object',
      properties: {
        summaryAr: { type: 'string' },
        summaryEn: { type: 'string' },
        stepsAr: { type: 'array', items: { type: 'string' } },
        stepsEn: { type: 'array', items: { type: 'string' } },
        warningsAr: { type: 'string' },
        warningsEn: { type: 'string' },
      },
      required: ['summaryAr', 'summaryEn', 'stepsAr', 'stepsEn', 'warningsAr', 'warningsEn'],
    },
    keySpecs: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          labelAr: { type: 'string' },
          labelEn: { type: 'string' },
          valueAr: { type: 'string' },
          valueEn: { type: 'string' },
        },
        required: ['labelAr', 'labelEn', 'valueAr', 'valueEn'],
      },
    },
    pricing: PRICING_SCHEMA,
    availability: AVAILABILITY_SCHEMA,
  },
  required: [
    'detected',
    'confidence',
    'brand',
    'modelOrVariant',
    'category',
    'name',
    'description',
    'usage',
    'keySpecs',
    'pricing',
    'availability',
  ],
};

const COUNTRY_RECHECK_SCHEMA = {
  type: 'object',
  properties: {
    pricing: PRICING_SCHEMA,
    availability: AVAILABILITY_SCHEMA,
  },
  required: ['pricing', 'availability'],
};

interface GroundedSource {
  url: string;
  title?: string;
}

interface SdkErrorLike {
  statusCode?: number;
  message?: string;
  data$?: {
    error?: {
      code?: string;
      message?: string;
    };
  };
}

function getSdkErrorInfo(err: unknown): { status: number; code: string; message: string } {
  const e = (err ?? {}) as SdkErrorLike;
  const status = typeof e.statusCode === 'number' ? e.statusCode : 0;
  const code = String(e.data$?.error?.code ?? '');
  const message = String(e.data$?.error?.message ?? e.message ?? err ?? '');
  return { status, code, message };
}

function extractSources(interaction: { steps?: Array<Record<string, unknown>> }): GroundedSource[] {
  const seen = new Set<string>();
  const sources: GroundedSource[] = [];
  const steps = Array.isArray(interaction.steps) ? interaction.steps : [];

  for (const step of steps) {
    if (step?.type === 'model_output' && Array.isArray(step.content)) {
      for (const block of step.content) {
        if (block?.type === 'text' && Array.isArray(block.annotations)) {
          for (const ann of block.annotations) {
            if (ann?.type === 'url_citation' && typeof ann.url === 'string' && ann.url.startsWith('http')) {
              if (!seen.has(ann.url)) {
                seen.add(ann.url);
                sources.push({
                  url: ann.url,
                  title: typeof ann.title === 'string' ? ann.title : undefined,
                });
              }
            }
          }
        }
      }
    }
  }
  return sources.slice(0, 8);
}

function extractAllOutputText(interaction: {
  output_text?: string;
  steps?: Array<Record<string, unknown>>;
}): string {
  if (typeof interaction.output_text === 'string' && interaction.output_text.trim()) {
    return interaction.output_text.trim();
  }
  const steps = Array.isArray(interaction.steps) ? interaction.steps : [];
  let combined = '';
  for (const step of steps) {
    if (step?.type === 'model_output' && Array.isArray(step.content)) {
      for (const block of step.content) {
        if (block?.type === 'text' && typeof block.text === 'string') {
          combined += block.text;
        }
      }
    }
  }
  return combined.trim();
}

function parseJsonSafe<T>(rawText: string): T {
  const trimmed = rawText.trim();
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (fenced && fenced[1]) {
      return JSON.parse(fenced[1].trim()) as T;
    }
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1)) as T;
    }
    throw new Error('INVALID_JSON_RESPONSE');
  }
}

function normalizePricing(
  rawPricing: unknown,
  country: { code: string } & ServerCountryCurrency
): {
  localRange: string;
  localMin: number | null;
  localMax: number | null;
  currency: string;
  usdEstimate: string;
  noteAr: string;
  noteEn: string;
} {
  const p = (rawPricing ?? {}) as Record<string, unknown>;
  const minVal = typeof p.localMin === 'number' && Number.isFinite(p.localMin) && p.localMin > 0 ? p.localMin : null;
  const maxVal = typeof p.localMax === 'number' && Number.isFinite(p.localMax) && p.localMax > 0 ? p.localMax : null;

  let localRange = typeof p.localRange === 'string' ? p.localRange.trim() : '';
  const fmt = (n: number) => {
    const isWhole = Math.abs(n - Math.round(n)) < 0.001;
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: isWhole ? 0 : Math.min(country.decimals, 2),
      maximumFractionDigits: isWhole ? 0 : Math.min(country.decimals, 3),
    }).format(n);
  };

  if (minVal !== null && maxVal !== null) {
    const lo = Math.min(minVal, maxVal);
    const hi = Math.max(minVal, maxVal);
    localRange = Math.abs(hi - lo) < 0.001
      ? `${fmt(lo)} ${country.currencyCode}`
      : `${fmt(lo)} – ${fmt(hi)} ${country.currencyCode}`;
  } else if (minVal !== null) {
    localRange = `${fmt(minVal)} ${country.currencyCode}`;
  } else if (maxVal !== null) {
    localRange = `${fmt(maxVal)} ${country.currencyCode}`;
  } else if (localRange) {
    const stripped = localRange
      .replace(/\b(USD|EUR|GBP|SAR|AED|EGP|KWD|QAR|BHD|OMR|JOD|LBP|IQD|MAD|DZD|TND|LYD|SDG|ILS|YER|SYP|TRY|CAD|AUD|MYR|IDR|JPY|KRW|CNY|INR)\b/gi, '')
      .replace(/[\$€£₺₹¥₩]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    localRange = stripped ? `${stripped} ${country.currencyCode}` : '—';
  } else {
    localRange = '—';
  }

  return {
    localRange,
    localMin: minVal,
    localMax: maxVal,
    currency: country.currencyCode,
    usdEstimate: typeof p.usdEstimate === 'string' ? p.usdEstimate.trim() : '',
    noteAr: typeof p.noteAr === 'string' ? p.noteAr.trim() : '',
    noteEn: typeof p.noteEn === 'string' ? p.noteEn.trim() : '',
  };
}

async function runProductJsonInteraction<T>(params: {
  ai: GoogleGenAI;
  systemInstruction: string;
  input: Array<Record<string, unknown>> | string;
  schema: Record<string, unknown>;
}): Promise<{ data: T; sources: GroundedSource[]; grounded: boolean }> {
  const { ai, systemInstruction, input, schema } = params;

  const canTrySearch = ENABLE_SEARCH_GROUNDING && Date.now() >= searchGroundingCooldownUntil;

  // Optional Attempt 1: Live Google Search grounding + structured JSON (only when ENABLE_SEARCH_GROUNDING=true)
  if (canTrySearch) {
    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: systemInstruction,
        input: input as never,
        tools: [{ type: 'google_search' }],
        generation_config: { thinking_level: 'minimal' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema,
        },
        store: false,
      });

      const rawText = extractAllOutputText(interaction as never);
      const data = parseJsonSafe<T>(rawText);
      const sources = extractSources(interaction as never);
      return { data, sources, grounded: true };
    } catch (err) {
      const info = getSdkErrorInfo(err);
      const isKeyError = info.status === 401 || info.status === 403 || info.message.includes('API_KEY_INVALID');
      if (isKeyError) {
        throw err;
      }

      const isQuotaError = info.status === 429 || info.code === 'too_many_requests' || info.message.includes('quota') || info.message.includes('RESOURCE_EXHAUSTED');
      if (isQuotaError) {
        searchGroundingCooldownUntil = Date.now() + 60 * 60 * 1000;
        console.warn('Google Search grounding quota reached; switching to fast direct Gemini analysis.');
      } else {
        console.warn(`Grounded JSON request failed (${info.status || info.code}); falling back to fast direct analysis.`);
      }
    }
  }

  // Fast Primary Path: gemini-helium with thinking_level: 'minimal' (~2-4s latency)
  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    system_instruction: systemInstruction,
    input: input as never,
    generation_config: { thinking_level: 'minimal' },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema,
    },
    store: false,
  });

  const rawText = extractAllOutputText(interaction as never);
  const data = parseJsonSafe<T>(rawText);
  return { data, sources: [], grounded: false };
}

function mapApiError(err: unknown): { status: number; code: string; messageAr: string; messageEn: string } {
  const info = getSdkErrorInfo(err);
  const raw = info.message;

  if (raw === 'MISSING_GEMINI_API_KEY') {
    return {
      status: 500,
      code: 'MISSING_KEY',
      messageAr: 'مفتاح Gemini غير مهيأ على الخادم. يرجى التأكد من إضافته في إعدادات الأسرار.',
      messageEn: 'Gemini API key is not configured on the server. Please check Settings > Secrets.',
    };
  }
  if (info.status === 403 || raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      code: 'AUTH_ERROR',
      messageAr: 'مفتاح API غير صالح أو لا يملك الصلاحية المطلوبة. تحقق من لوحة Settings > Secrets.',
      messageEn: 'API key is invalid or lacks permission. Please verify it in Settings > Secrets.',
    };
  }
  if (info.status === 429 || info.code === 'too_many_requests' || raw.includes('RESOURCE_EXHAUSTED') || raw.includes('quota')) {
    return {
      status: 429,
      code: 'RATE_LIMIT',
      messageAr: 'تم الوصول إلى حد الاستخدام المؤقت لخدمة التحليل. يرجى الانتظار دقيقة ثم المحاولة مرة أخرى.',
      messageEn: 'Temporary quota or rate limit reached. Please wait a moment and try again.',
    };
  }
  if (raw === 'INVALID_JSON_RESPONSE') {
    return {
      status: 502,
      code: 'PARSE_ERROR',
      messageAr: 'تعذر قراءة تفاصيل المنتج بشكل منظم. يرجى إعادة المحاولة بصورة أوضح.',
      messageEn: 'Could not parse the structured product details. Please try again with a clearer photo.',
    };
  }

  return {
    status: 502,
    code: 'UPSTREAM_ERROR',
    messageAr: 'حدث خطأ أثناء تحليل الصورة. يرجى المحاولة مرة أخرى.',
    messageEn: 'An error occurred while analyzing the image. Please try again.',
  };
}

function sanitizeText(val: unknown, maxLen = 120): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

const app = express();
app.use(express.json({ limit: '14mb' }));

app.post('/api/analyze', async (req: Request, res: Response) => {
  try {
    const { imageBase64, mimeType, countryCode, countryNameAr, countryNameEn, currencyCode } = req.body ?? {};

    if (typeof imageBase64 !== 'string' || !imageBase64.trim()) {
      res.status(400).json({
        code: 'MISSING_IMAGE',
        messageAr: 'يرجى رفع صورة للمنتج أولاً.',
        messageEn: 'Please upload a product image first.',
      });
      return;
    }

    if (imageBase64.length > MAX_BASE64_LENGTH) {
      res.status(413).json({
        code: 'IMAGE_TOO_LARGE',
        messageAr: 'حجم الصورة كبير جداً. يرجى اختيار صورة أصغر من 8 ميجابايت.',
        messageEn: 'Image is too large. Please choose an image smaller than 8 MB.',
      });
      return;
    }

    const cleanMime = typeof mimeType === 'string' && ALLOWED_MIME_TYPES.has(mimeType)
      ? mimeType
      : 'image/jpeg';

    const country = resolveCountry(countryCode, countryNameEn, countryNameAr, currencyCode);
    const ai = getGeminiClient();

    const systemInstruction = [
      'You are a fast, accurate bilingual (Arabic & English) product analyst.',
      'Read visible packaging text, logos, labels, sizes, and variants from the photo.',
      'Write concise, natural Arabic AND English for every bilingual field (2 short sentences max for description, 2-4 crisp usage steps, 3-5 keySpecs, 3-4 real retailers).',
      'If not a recognizable product or too blurry, set detected to false.',
      `STRICT CURRENCY RULE: Country is ${country.nameEn} (${country.nameAr}). Local currency MUST be ${country.currencyNameEn} (${country.currencyNameAr}, ${country.currencyCode}). Put localMin, localMax, currency, and localRange strictly in ${country.currencyCode}. Put USD equivalent only in usdEstimate.`,
      `List genuine retailers operating in ${country.nameEn}. Omit retailer url unless verified.`,
    ].join(' ');

    const promptText = `Identify this product concisely in Arabic & English. Country: ${country.nameEn} (${country.nameAr}). Currency: ${country.currencyCode} (${country.currencyNameAr}).`;

    const { data, sources, grounded } = await runProductJsonInteraction<Record<string, unknown>>({
      ai,
      systemInstruction,
      input: [
        {
          type: 'image',
          mime_type: cleanMime,
          data: imageBase64.trim(),
        },
        {
          type: 'text',
          text: promptText,
        },
      ],
      schema: PRODUCT_ANALYSIS_SCHEMA,
    });

    res.json({
      ...data,
      pricing: normalizePricing(data.pricing, country),
      countryCode: country.code,
      countryNameAr: country.nameAr,
      countryNameEn: country.nameEn,
      currencyCode: country.currencyCode,
      currencyNameAr: country.currencyNameAr,
      currencyNameEn: country.currencyNameEn,
      currencySymbol: country.currencySymbol,
      grounded,
      sources,
    });
  } catch (err) {
    const info = getSdkErrorInfo(err);
    console.error(`Error in /api/analyze (${info.status || info.code}): ${info.message.slice(0, 180)}`);
    const mapped = mapApiError(err);
    res.status(mapped.status).json(mapped);
  }
});

app.post('/api/check-country', async (req: Request, res: Response) => {
  try {
    const {
      productNameEn,
      productNameAr,
      brand,
      modelOrVariant,
      countryCode,
      countryNameAr,
      countryNameEn,
      currencyCode,
    } = req.body ?? {};

    const cleanNameEn = sanitizeText(productNameEn, 160);
    const cleanNameAr = sanitizeText(productNameAr, 160);
    const cleanBrand = sanitizeText(brand, 80);
    const cleanVariant = sanitizeText(modelOrVariant, 80);

    if (!cleanNameEn && !cleanNameAr) {
      res.status(400).json({
        code: 'MISSING_PRODUCT',
        messageAr: 'اسم المنتج غير متوفر لإعادة التحقق من الدولة.',
        messageEn: 'Product name is required to check another country.',
      });
      return;
    }

    const country = resolveCountry(countryCode, countryNameEn, countryNameAr, currencyCode);
    const cacheKey = `${country.code}|${cleanBrand.toLowerCase()}|${cleanNameEn.toLowerCase()}|${cleanNameAr.toLowerCase()}|${cleanVariant.toLowerCase()}`;
    const cached = getCachedCountryResult(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    const ai = getGeminiClient();

    const systemInstruction = [
      'You are a fast regional retail pricing & availability analyst.',
      `STRICT CURRENCY RULE: Country is ${country.nameEn} (${country.nameAr}). Local currency MUST be ${country.currencyNameEn} (${country.currencyNameAr}, ${country.currencyCode}). Express localMin, localMax, currency, and localRange strictly in ${country.currencyCode}. USD equivalent only in usdEstimate.`,
      `Keep notes concise and list 3-4 genuine retailers operating in ${country.nameEn}. Omit retailer url unless verified.`,
    ].join(' ');

    const promptText = `Product: ${cleanBrand ? cleanBrand + ' ' : ''}${cleanNameEn || cleanNameAr}${cleanVariant ? ' (' + cleanVariant + ')' : ''}. Country: ${country.nameEn} (${country.nameAr}). Currency: ${country.currencyCode} (${country.currencyNameAr}).`;

    const { data, sources, grounded } = await runProductJsonInteraction<Record<string, unknown>>({
      ai,
      systemInstruction,
      input: promptText,
      schema: COUNTRY_RECHECK_SCHEMA,
    });

    const responsePayload = {
      ...data,
      pricing: normalizePricing(data.pricing, country),
      countryCode: country.code,
      countryNameAr: country.nameAr,
      countryNameEn: country.nameEn,
      currencyCode: country.currencyCode,
      currencyNameAr: country.currencyNameAr,
      currencyNameEn: country.currencyNameEn,
      currencySymbol: country.currencySymbol,
      grounded,
      sources,
    };
    setCachedCountryResult(cacheKey, responsePayload);
    res.json(responsePayload);
  } catch (err) {
    const info = getSdkErrorInfo(err);
    console.error(`Error in /api/check-country (${info.status || info.code}): ${info.message.slice(0, 180)}`);
    const mapped = mapApiError(err);
    res.status(mapped.status).json(mapped);
  }
});

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    // Prevent Vite's middleware server from opening an unreachable HMR WebSocket
    if (process.env.DISABLE_HMR === undefined) {
      process.env.DISABLE_HMR = 'true';
    }
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });

    // Vite 8 still calls transport.connect() inside /@vite/client even with ws: false.
    // Keep all real Vite client exports intact while skipping the unreachable WebSocket connect
    // and turning HMR send() calls (e.g. from vite-plugin-pwa dev SW registration) into safe no-ops.
    app.get('/@vite/client', async (_req: Request, res: Response, next) => {
      try {
        const mod = await vite.transformRequest('/@vite/client');
        if (!mod?.code) {
          next();
          return;
        }
        const patched = mod.code
          .replace(
            'transport.connect(createHMRHandler(handleMessage));',
            '/* HMR WebSocket disabled */'
          )
          .replace(
            'else throw new SendBeforeConnectError("send was called before connect");',
            'else return;'
          );
        res.type('application/javascript').send(patched);
      } catch {
        next();
      }
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`3ZAM server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
