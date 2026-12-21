import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  HelpCircle,
  Loader2,
  MapPin,
  RotateCcw,
  Store,
  XCircle,
} from 'lucide-react';
import { CountrySelector } from './CountrySelector.tsx';
import { formatLocalPriceRange, getCountryByCode } from '../data/countries.ts';
import {
  buildGoogleBuyUrl,
  buildGoogleShoppingUrl,
  buildProductSearchQuery,
  resolveRetailerLink,
} from '../utils/retailerLinks.ts';
import type {
  ContentLanguageMode,
  ProductAnalysis,
  UiLanguage,
} from '../types/product.ts';

interface ProductResultProps {
  result: ProductAnalysis;
  uiLang: UiLanguage;
  contentLang: ContentLanguageMode;
  isRecheckingCountry: boolean;
  onRecheckCountry: (newCountryCode: string) => void;
  onNewScan: () => void;
}

const AVAILABILITY_META: Record<
  ProductAnalysis['availability']['status'],
  {
    labelAr: string;
    labelEn: string;
    textClass: string;
    surfaceClass: string;
    icon: typeof CheckCircle2;
  }
> = {
  available: {
    labelAr: 'متوفر في السوق المحلي',
    labelEn: 'Available locally',
    textClass: 'text-[#0F5132]',
    surfaceClass: 'bg-[#0F5132]/7 border-[#0F5132]/20',
    icon: CheckCircle2,
  },
  limited: {
    labelAr: 'توفر محدود',
    labelEn: 'Limited availability',
    textClass: 'text-amber-800',
    surfaceClass: 'bg-amber-50 border-amber-200',
    icon: AlertTriangle,
  },
  rare: {
    labelAr: 'نادر / بالاستيراد فقط',
    labelEn: 'Rare / Import only',
    textClass: 'text-amber-900',
    surfaceClass: 'bg-amber-50/70 border-amber-200',
    icon: HelpCircle,
  },
  unavailable: {
    labelAr: 'غير متوفر حالياً',
    labelEn: 'Currently unavailable',
    textClass: 'text-red-800',
    surfaceClass: 'bg-red-50 border-red-200',
    icon: XCircle,
  },
};

const RETAILER_TYPE_LABELS: Record<string, { ar: string; en: string }> = {
  online: { ar: 'متجر إلكتروني', en: 'Online Store' },
  pharmacy: { ar: 'صيدلية', en: 'Pharmacy' },
  retail: { ar: 'متجر تجزئة', en: 'Retail Store' },
  official: { ar: 'وكيل / متجر رسمي', en: 'Official Store' },
  marketplace: { ar: 'منصة تسوق', en: 'Marketplace' },
};

const CONFIDENCE_LABELS: Record<ProductAnalysis['confidence'], { ar: string; en: string }> = {
  high: { ar: 'دقة تطابق عالية', en: 'High match confidence' },
  medium: { ar: 'دقة تطابق متوسطة', en: 'Medium match confidence' },
  low: { ar: 'دقة تطابق منخفضة', en: 'Low match confidence' },
};

function getHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function ProductResult({
  result,
  uiLang,
  contentLang,
  isRecheckingCountry,
  onRecheckCountry,
  onNewScan,
}: ProductResultProps) {
  const [copied, setCopied] = useState(false);

  const showAr = contentLang === 'both' || contentLang === 'ar';
  const showEn = contentLang === 'both' || contentLang === 'en';
  const availability = AVAILABILITY_META[result.availability.status] ?? AVAILABILITY_META.limited;
  const AvailabilityIcon = availability.icon;
  const confidenceLabel = CONFIDENCE_LABELS[result.confidence] ?? CONFIDENCE_LABELS.medium;
  const countryInfo = getCountryByCode(result.countryCode);
  const formattedPrice = formatLocalPriceRange(
    result.pricing.localMin,
    result.pricing.localMax,
    result.countryCode,
    uiLang,
    result.pricing.localRange
  );
  const productQuery = buildProductSearchQuery(
    result.brand,
    result.name.en,
    result.name.ar,
    result.modelOrVariant
  );
  const shoppingUrl = buildGoogleShoppingUrl(productQuery, countryInfo.nameEn);
  const buySearchUrl = buildGoogleBuyUrl(productQuery, countryInfo.nameEn);

  const handleCopy = async () => {
    const lines: string[] = [];
    if (showAr && result.name.ar) lines.push(result.name.ar);
    if (showEn && result.name.en) lines.push(result.name.en);
    if (result.brand) lines.push(`Brand: ${result.brand}${result.modelOrVariant ? ` · ${result.modelOrVariant}` : ''}`);
    lines.push('');
    if (showAr && result.description.ar) lines.push(result.description.ar);
    if (showEn && result.description.en) lines.push(result.description.en);
    lines.push('');
    lines.push(
      `${uiLang === 'ar' ? 'السعر التقريبي' : 'Est. Price'} (${uiLang === 'ar' ? countryInfo.nameAr : countryInfo.nameEn}): ${formattedPrice}${result.pricing.usdEstimate ? ` (${result.pricing.usdEstimate})` : ''}`
    );
    lines.push(
      `${uiLang === 'ar' ? 'التوفر' : 'Availability'}: ${uiLang === 'ar' ? availability.labelAr : availability.labelEn}`
    );

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  if (!result.detected) {
    return (
      <section className="bg-white border border-zinc-200 rounded-xl p-8 md:p-10 text-center">
        <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-800 flex items-center justify-center mx-auto mb-4">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-[#111113] mb-2">
          {uiLang === 'ar' ? 'لم نتمكن من تحديد منتج واضح في الصورة' : 'No clear product detected'}
        </h2>
        <div className="max-w-lg mx-auto space-y-2 text-sm text-zinc-600 mb-6">
          {showAr && result.description.ar && <p dir="rtl">{result.description.ar}</p>}
          {showEn && result.description.en && <p dir="ltr">{result.description.en}</p>}
        </div>
        <button
          type="button"
          onClick={onNewScan}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0F5132] hover:bg-[#0B3D25] rounded-lg transition-colors"
        >
          <RotateCcw className="w-4 h-4" />
          {uiLang === 'ar' ? 'جرّب صورة أخرى' : 'Try another photo'}
        </button>
      </section>
    );
  }

  return (
    <article className="space-y-8">
      {/* Top Product Identity & Purchase/Availability Split */}
      <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Primary Info Column */}
          <div className="lg:col-span-7 p-6 md:p-8 flex flex-col justify-between gap-6">
            <div>
              {/* Quiet unboxed metadata line */}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-500 mb-4">
                {result.brand && <span className="font-semibold text-[#111113]">{result.brand}</span>}
                {result.brand && result.modelOrVariant && <span aria-hidden="true">·</span>}
                {result.modelOrVariant && <span>{result.modelOrVariant}</span>}
                {(result.brand || result.modelOrVariant) && <span aria-hidden="true">·</span>}
                <span>{uiLang === 'ar' ? result.category.ar : result.category.en}</span>
                <span aria-hidden="true">·</span>
                <span>{uiLang === 'ar' ? confidenceLabel.ar : confidenceLabel.en}</span>
              </div>

              {/* Product Name (Arabic & English) */}
              <div className="space-y-2.5">
                {showAr && result.name.ar && (
                  <h2
                    dir="rtl"
                    className="text-2xl md:text-3xl font-bold text-[#111113] leading-snug text-balance"
                  >
                    {result.name.ar}
                  </h2>
                )}
                {showEn && result.name.en && (
                  <h3
                    dir="ltr"
                    className={
                      showAr
                        ? 'text-lg md:text-xl font-semibold text-zinc-600 leading-snug text-start'
                        : 'text-2xl md:text-3xl font-bold text-[#111113] leading-snug text-balance text-start'
                    }
                  >
                    {result.name.en}
                  </h3>
                )}
              </div>

              {/* Description */}
              <div className="mt-6 pt-6 border-t border-zinc-100 space-y-4">
                <div className="text-xs font-semibold text-zinc-500">
                  {uiLang === 'ar' ? 'وصف المنتج' : 'Product Description'}
                </div>
                {showAr && result.description.ar && (
                  <p dir="rtl" className="text-[15px] leading-[1.75] text-zinc-700">
                    {result.description.ar}
                  </p>
                )}
                {showEn && result.description.en && (
                  <p
                    dir="ltr"
                    className={`text-[15px] leading-[1.7] text-start ${
                      showAr ? 'text-zinc-600 pt-3 border-t border-zinc-100' : 'text-zinc-700'
                    }`}
                  >
                    {result.description.en}
                  </p>
                )}
              </div>
            </div>

            {/* Subtle Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-zinc-100">
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#111113] bg-[#F6F6F4] hover:bg-zinc-200/75 rounded-lg transition-colors whitespace-nowrap"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#0F5132]" /> : <Copy className="w-3.5 h-3.5" />}
                {copied
                  ? uiLang === 'ar' ? 'تم النسخ' : 'Copied'
                  : uiLang === 'ar' ? 'نسخ الملخص' : 'Copy summary'}
              </button>
              <button
                type="button"
                onClick={onNewScan}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-zinc-600 hover:text-[#111113] hover:bg-[#F6F6F4] rounded-lg transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {uiLang === 'ar' ? 'فحص منتج آخر' : 'Scan another product'}
              </button>
            </div>
          </div>

          {/* Price & Regional Availability Module */}
          <div className="lg:col-span-5 bg-[#FAFAF8] border-t lg:border-t-0 lg:border-s border-zinc-200 p-6 md:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-6">
              {/* Target country switcher for instant re-check */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-600">
                  <MapPin className="w-3.5 h-3.5 text-[#0F5132]" />
                  <span>{uiLang === 'ar' ? 'السعر والتوفر في:' : 'Price & availability in:'}</span>
                </div>
                <CountrySelector
                  value={result.countryCode}
                  onChange={onRecheckCountry}
                  uiLang={uiLang}
                  compact
                  disabled={isRecheckingCountry}
                />
              </div>

              {isRecheckingCountry ? (
                <div className="py-10 flex flex-col items-center justify-center text-center gap-3">
                  <Loader2 className="w-6 h-6 animate-spin text-[#0F5132]" />
                  <p className="text-sm font-semibold text-[#111113]">
                    {uiLang === 'ar' ? 'جاري التحقق من السعر والتوفر...' : 'Checking local price & availability...'}
                  </p>
                </div>
              ) : (
                <>
                  {/* Estimated Price */}
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-zinc-500 mb-1.5">
                      <span>{uiLang === 'ar' ? 'السعر التقريبي' : 'Estimated Price'}</span>
                      <span className="font-normal text-zinc-400">
                        {uiLang === 'ar' ? countryInfo.currencyNameAr : countryInfo.currencyNameEn} ({countryInfo.currencyCode})
                      </span>
                    </div>
                    <div className="text-3xl font-bold text-[#111113] tabular-nums tracking-tight" dir={uiLang === 'ar' ? 'rtl' : 'ltr'}>
                      {formattedPrice}
                    </div>
                    {result.pricing.usdEstimate && countryInfo.currencyCode !== 'USD' && (
                      <div className="text-xs text-zinc-500 mt-1 tabular-nums" dir="ltr">
                        ≈ {result.pricing.usdEstimate} USD
                      </div>
                    )}
                    <div className="mt-2.5 space-y-1 text-xs text-zinc-600 leading-relaxed">
                      {showAr && result.pricing.noteAr && <p dir="rtl">{result.pricing.noteAr}</p>}
                      {showEn && result.pricing.noteEn && (
                        <p dir="ltr" className="text-start text-zinc-500">
                          {result.pricing.noteEn}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Availability Status */}
                  <div className={`p-4 rounded-xl border ${availability.surfaceClass}`}>
                    <div className={`flex items-center gap-2 text-sm font-bold mb-1.5 ${availability.textClass}`}>
                      <AvailabilityIcon className="w-4 h-4 shrink-0" />
                      <span>
                        {uiLang === 'ar' ? availability.labelAr : availability.labelEn}
                      </span>
                    </div>
                    <div className="space-y-1.5 text-xs text-zinc-700 leading-relaxed">
                      {showAr && result.availability.summaryAr && (
                        <p dir="rtl">{result.availability.summaryAr}</p>
                      )}
                      {showEn && result.availability.summaryEn && (
                        <p dir="ltr" className="text-start">
                          {result.availability.summaryEn}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Local Retailers with real clickable links */}
                  {result.availability.retailers.length > 0 && (
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-500 mb-3">
                        <Store className="w-3.5 h-3.5" />
                        <span>
                          {uiLang === 'ar'
                            ? `أماكن التوفر وروابط الشراء في ${result.countryNameAr}`
                            : `Stores & links in ${result.countryNameEn}`}
                        </span>
                      </div>
                      <ul className="divide-y divide-zinc-200/70">
                        {result.availability.retailers.map((retailer, idx) => {
                          const rType = RETAILER_TYPE_LABELS[retailer.type] ?? RETAILER_TYPE_LABELS.retail;
                          const link = resolveRetailerLink({
                            retailerName: retailer.name,
                            verifiedUrl: retailer.url,
                            productQuery,
                            countryCode: result.countryCode,
                            countryNameEn: countryInfo.nameEn,
                          });
                          return (
                            <li key={`${retailer.name}-${idx}`} className="py-3 first:pt-0 last:pb-0">
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <a
                                    href={link.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F5132] hover:underline"
                                  >
                                    <span className="truncate">{retailer.name}</span>
                                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                                  </a>
                                  <div className="text-[11px] text-zinc-400 mt-0.5 flex items-center gap-1.5">
                                    <span>{uiLang === 'ar' ? rType.ar : rType.en}</span>
                                    <span aria-hidden="true">·</span>
                                    <span dir="ltr">{link.hostname}</span>
                                  </div>
                                </div>
                                <a
                                  href={link.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-2.5 py-1 text-[11px] font-semibold text-[#111113] bg-white border border-zinc-200 hover:border-[#0F5132] hover:text-[#0F5132] rounded-md transition-colors whitespace-nowrap shrink-0"
                                >
                                  {uiLang === 'ar' ? link.labelAr : link.labelEn}
                                </a>
                              </div>
                              {(showAr ? retailer.noteAr : retailer.noteEn) && (
                                <p className="text-xs text-zinc-500 mt-1.5 leading-relaxed">
                                  {uiLang === 'ar' ? retailer.noteAr : retailer.noteEn}
                                </p>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}

                  {/* Quick Web & Shopping Comparison Links */}
                  <div className="pt-4 border-t border-zinc-200/70 flex flex-wrap items-center gap-2.5">
                    <a
                      href={shoppingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F5132] hover:bg-[#0B3D25] rounded-lg transition-colors whitespace-nowrap"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>
                        {uiLang === 'ar'
                          ? `مقارنة الأسعار في ${countryInfo.nameAr}`
                          : `Compare prices in ${countryInfo.nameEn}`}
                      </span>
                    </a>
                    <a
                      href={buySearchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#111113] bg-white border border-zinc-200 hover:border-zinc-400 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-zinc-500" />
                      <span>{uiLang === 'ar' ? 'بحث عن متاجر أخرى' : 'More stores online'}</span>
                    </a>
                  </div>

                  {/* Alternatives note when unavailable or limited */}
                  {(result.availability.alternativesNoteAr || result.availability.alternativesNoteEn) && (
                    <div className="pt-4 border-t border-zinc-200/70 text-xs text-zinc-600 leading-relaxed space-y-1">
                      <div className="font-semibold text-zinc-700">
                        {uiLang === 'ar' ? 'ملاحظة حول البدائل والشراء' : 'Alternatives & buying note'}
                      </div>
                      {showAr && result.availability.alternativesNoteAr && (
                        <p dir="rtl">{result.availability.alternativesNoteAr}</p>
                      )}
                      {showEn && result.availability.alternativesNoteEn && (
                        <p dir="ltr" className="text-start text-zinc-500">
                          {result.availability.alternativesNoteEn}
                        </p>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Usage Guide & Specifications */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Usage Section */}
        <section className="lg:col-span-7 bg-white border border-zinc-200 rounded-xl p-6 md:p-8 space-y-6">
          <h3 className="text-lg font-bold text-[#111113]">
            {uiLang === 'ar' ? 'الاستخدام وطريقة التطبيق' : 'Usage & How to Use'}
          </h3>

          <div className="space-y-3 text-sm leading-relaxed text-zinc-700">
            {showAr && result.usage.summaryAr && <p dir="rtl">{result.usage.summaryAr}</p>}
            {showEn && result.usage.summaryEn && (
              <p dir="ltr" className={`text-start ${showAr ? 'text-zinc-600' : 'text-zinc-700'}`}>
                {result.usage.summaryEn}
              </p>
            )}
          </div>

          {(result.usage.stepsAr.length > 0 || result.usage.stepsEn.length > 0) && (
            <div className="pt-4 border-t border-zinc-100">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {showAr && result.usage.stepsAr.length > 0 && (
                  <ol dir="rtl" className={`space-y-2.5 ${!showEn ? 'md:col-span-2' : ''}`}>
                    {result.usage.stepsAr.map((step, i) => (
                      <li key={i} className="flex items-start gap-3 text-sm text-zinc-700 leading-relaxed">
                        <span className="text-xs font-bold text-[#0F5132] tabular-nums mt-1 shrink-0">
                          {String(i + 1).padStart(2, '0')}.
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                )}
                {showEn && result.usage.stepsEn.length > 0 && (
                  <ol dir="ltr" className={`space-y-2.5 text-start ${!showAr ? 'md:col-span-2' : ''}`}>
                    {result.usage.stepsEn.map((step, i) => (
                      <li key={i} className="flex items-start gap-3 text-sm text-zinc-600 leading-relaxed">
                        <span className="text-xs font-bold text-[#0F5132] tabular-nums mt-1 shrink-0">
                          {String(i + 1).padStart(2, '0')}.
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
          )}

          {(result.usage.warningsAr || result.usage.warningsEn) && (
            <div className="pt-4 border-t border-zinc-100 text-xs text-zinc-600 leading-relaxed space-y-1.5">
              <div className="font-semibold text-amber-800">
                {uiLang === 'ar' ? 'تنبيهات الاستخدام والتخزين' : 'Usage & storage notes'}
              </div>
              {showAr && result.usage.warningsAr && <p dir="rtl">{result.usage.warningsAr}</p>}
              {showEn && result.usage.warningsEn && (
                <p dir="ltr" className="text-start text-zinc-500">
                  {result.usage.warningsEn}
                </p>
              )}
            </div>
          )}
        </section>

        {/* Specs & Grounded Sources */}
        <section className="lg:col-span-5 space-y-6">
          {result.keySpecs.length > 0 && (
            <div className="bg-white border border-zinc-200 rounded-xl p-6 md:p-8">
              <h3 className="text-lg font-bold text-[#111113] mb-4">
                {uiLang === 'ar' ? 'المواصفات الأساسية' : 'Key Specifications'}
              </h3>
              <dl className="divide-y divide-zinc-100">
                {result.keySpecs.map((spec, idx) => (
                  <div key={idx} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                    <dt className="text-xs text-zinc-500 shrink-0 max-w-[45%]">
                      {uiLang === 'ar' ? spec.labelAr : spec.labelEn}
                    </dt>
                    <dd className="text-xs font-semibold text-[#111113] text-end">
                      {showAr && <div>{spec.valueAr}</div>}
                      {showEn && spec.valueEn && spec.valueEn !== spec.valueAr && (
                        <div className={showAr ? 'text-zinc-500 font-normal mt-0.5' : ''} dir="ltr">
                          {spec.valueEn}
                        </div>
                      )}
                      {showEn && spec.valueEn === spec.valueAr && !showAr && (
                        <div dir="ltr">{spec.valueEn}</div>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {result.sources.length > 0 && (
            <div className="bg-white border border-zinc-200 rounded-xl p-6">
              <h3 className="text-sm font-bold text-[#111113] mb-3">
                {uiLang === 'ar' ? 'مصادر البحث والتحقق' : 'Verified Web Sources'}
              </h3>
              <ul className="space-y-2">
                {result.sources.map((src, idx) => (
                  <li key={`${src.url}-${idx}`}>
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-start justify-between gap-3 text-xs text-zinc-600 hover:text-[#0F5132] transition-colors group"
                    >
                      <span className="truncate group-hover:underline">
                        {src.title || getHostname(src.url)}
                      </span>
                      <span className="flex items-center gap-1 text-[11px] text-zinc-400 shrink-0" dir="ltr">
                        <span>{getHostname(src.url)}</span>
                        <ExternalLink className="w-3 h-3" />
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
    </article>
  );
}
