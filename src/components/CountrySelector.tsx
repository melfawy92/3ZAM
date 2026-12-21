import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Globe, Search } from 'lucide-react';
import { COUNTRIES, getCountryByCode } from '../data/countries.ts';
import type { UiLanguage } from '../types/product.ts';

interface CountrySelectorProps {
  value: string;
  onChange: (countryCode: string) => void;
  uiLang: UiLanguage;
  disabled?: boolean;
  compact?: boolean;
  id?: string;
}

export function CountrySelector({
  value,
  onChange,
  uiLang,
  disabled = false,
  compact = false,
  id,
}: CountrySelectorProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selected = useMemo(() => getCountryByCode(value), [value]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COUNTRIES;
    return COUNTRIES.filter(
      (c) =>
        c.nameAr.includes(q) ||
        c.nameEn.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.currencyCode.toLowerCase().includes(q) ||
        c.keywords.toLowerCase().includes(q)
    );
  }, [query]);

  const arabCountries = useMemo(() => filtered.filter((c) => c.region === 'arab'), [filtered]);
  const globalCountries = useMemo(() => filtered.filter((c) => c.region === 'global'), [filtered]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    requestAnimationFrame(() => searchInputRef.current?.focus());
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  const handleSelect = (code: string) => {
    onChange(code);
    setOpen(false);
    setQuery('');
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`flex items-center justify-between gap-2.5 bg-white border border-zinc-200 hover:border-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F5132]/30 focus-visible:border-[#0F5132] rounded-lg transition-colors text-start disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap ${
          compact ? 'px-3 py-2 text-xs min-h-[38px]' : 'px-3.5 py-2.5 text-sm min-h-[44px] w-full sm:w-auto sm:min-w-[210px]'
        }`}
      >
        <span className="flex items-center gap-2 truncate">
          <Globe className="w-4 h-4 text-zinc-500 shrink-0" />
          <span className="font-semibold text-[#111113] truncate">
            {uiLang === 'ar' ? selected.nameAr : selected.nameEn}
          </span>
          <span className="text-zinc-500 font-normal shrink-0">
            · {uiLang === 'ar' ? selected.currencyNameAr : selected.currencyCode}
          </span>
        </span>
        <ChevronDown
          className={`w-4 h-4 text-zinc-500 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className={`absolute z-40 mt-1.5 w-80 max-w-[calc(100vw-2rem)] bg-white border border-zinc-200 rounded-xl shadow-lg overflow-hidden ${
            uiLang === 'ar' ? 'right-0' : 'left-0'
          }`}
        >
          <div className="p-2.5 border-b border-zinc-100">
            <div className="flex items-center gap-2 px-2.5 py-1.5 bg-[#F6F6F4] rounded-lg">
              <Search className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={uiLang === 'ar' ? 'ابحث عن الدولة أو العملة...' : 'Search country or currency...'}
                className="w-full bg-transparent text-xs text-[#111113] placeholder:text-zinc-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="max-h-72 overflow-y-auto py-1.5">
            {arabCountries.length > 0 && (
              <div>
                <div className="px-3.5 py-1.5 text-[11px] font-semibold text-zinc-400">
                  {uiLang === 'ar' ? 'الدول العربية' : 'Arab Region'}
                </div>
                {arabCountries.map((country) => {
                  const isActive = country.code === value;
                  return (
                    <button
                      key={country.code}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onClick={() => handleSelect(country.code)}
                      className={`w-full flex items-center justify-between gap-3 px-3.5 py-2 text-xs transition-colors ${
                        isActive
                          ? 'bg-[#0F5132]/8 text-[#0F5132] font-semibold'
                          : 'text-[#111113] hover:bg-[#F6F6F4]'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <span className="truncate">
                          {uiLang === 'ar' ? country.nameAr : country.nameEn}
                        </span>
                        <span className="text-zinc-400 font-normal truncate">
                          {uiLang === 'ar' ? country.nameEn : country.nameAr}
                        </span>
                      </span>
                      <span className="flex items-center gap-1.5 shrink-0 tabular-nums text-zinc-500">
                        <span>{uiLang === 'ar' ? country.currencyNameAr : country.currencyCode}</span>
                        {isActive && <Check className="w-3.5 h-3.5 text-[#0F5132]" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {globalCountries.length > 0 && (
              <div className={arabCountries.length > 0 ? 'mt-1 pt-1 border-t border-zinc-100' : ''}>
                <div className="px-3.5 py-1.5 text-[11px] font-semibold text-zinc-400">
                  {uiLang === 'ar' ? 'دول أخرى' : 'Global'}
                </div>
                {globalCountries.map((country) => {
                  const isActive = country.code === value;
                  return (
                    <button
                      key={country.code}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onClick={() => handleSelect(country.code)}
                      className={`w-full flex items-center justify-between gap-3 px-3.5 py-2 text-xs transition-colors ${
                        isActive
                          ? 'bg-[#0F5132]/8 text-[#0F5132] font-semibold'
                          : 'text-[#111113] hover:bg-[#F6F6F4]'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <span className="truncate">
                          {uiLang === 'ar' ? country.nameAr : country.nameEn}
                        </span>
                        <span className="text-zinc-400 font-normal truncate">
                          {uiLang === 'ar' ? country.nameEn : country.nameAr}
                        </span>
                      </span>
                      <span className="flex items-center gap-1.5 shrink-0 tabular-nums text-zinc-500">
                        <span>{uiLang === 'ar' ? country.currencyNameAr : country.currencyCode}</span>
                        {isActive && <Check className="w-3.5 h-3.5 text-[#0F5132]" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {filtered.length === 0 && (
              <div className="px-4 py-6 text-center text-xs text-zinc-400">
                {uiLang === 'ar' ? 'لا توجد دولة مطابقة' : 'No matching country found'}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
