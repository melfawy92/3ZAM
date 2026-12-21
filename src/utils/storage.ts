import type { ContentLanguageMode, ProductAnalysis, UiLanguage } from '../types/product.ts';
import { DEFAULT_COUNTRY_CODE } from '../data/countries.ts';

const KEYS = {
  HISTORY: 'kashif_history_v1',
  COUNTRY: 'kashif_country_v1',
  UI_LANG: 'kashif_ui_lang_v1',
  CONTENT_LANG: 'kashif_content_lang_v1',
};

const MAX_HISTORY = 20;

export function loadHistory(): ProductAnalysis[] {
  try {
    const raw = localStorage.getItem(KEYS.HISTORY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHistory(items: ProductAnalysis[]): void {
  try {
    const trimmed = items.slice(0, MAX_HISTORY);
    localStorage.setItem(KEYS.HISTORY, JSON.stringify(trimmed));
  } catch {
    // If quota exceeded, strip thumbnails from older entries and retry once
    try {
      const lighter = items.slice(0, MAX_HISTORY).map((item, idx) =>
        idx > 5 ? { ...item, imagePreview: undefined } : item
      );
      localStorage.setItem(KEYS.HISTORY, JSON.stringify(lighter));
    } catch {
      // Ignore storage failures silently
    }
  }
}

export function loadCountryCode(): string {
  try {
    return localStorage.getItem(KEYS.COUNTRY) || DEFAULT_COUNTRY_CODE;
  } catch {
    return DEFAULT_COUNTRY_CODE;
  }
}

export function saveCountryCode(code: string): void {
  try {
    localStorage.setItem(KEYS.COUNTRY, code);
  } catch {
    // Ignore
  }
}

export function loadUiLanguage(): UiLanguage {
  try {
    const val = localStorage.getItem(KEYS.UI_LANG);
    return val === 'en' ? 'en' : 'ar';
  } catch {
    return 'ar';
  }
}

export function saveUiLanguage(lang: UiLanguage): void {
  try {
    localStorage.setItem(KEYS.UI_LANG, lang);
  } catch {
    // Ignore
  }
}

export function loadContentLanguageMode(): ContentLanguageMode {
  try {
    const val = localStorage.getItem(KEYS.CONTENT_LANG);
    if (val === 'ar' || val === 'en' || val === 'both') return val;
    return 'both';
  } catch {
    return 'both';
  }
}

export function saveContentLanguageMode(mode: ContentLanguageMode): void {
  try {
    localStorage.setItem(KEYS.CONTENT_LANG, mode);
  } catch {
    // Ignore
  }
}
