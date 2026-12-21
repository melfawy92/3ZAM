import { Clock, Trash2 } from 'lucide-react';
import { formatLocalPriceRange } from '../data/countries.ts';
import type { ProductAnalysis, UiLanguage } from '../types/product.ts';

interface HistoryViewProps {
  items: ProductAnalysis[];
  uiLang: UiLanguage;
  onSelect: (item: ProductAnalysis) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
  onStartScan: () => void;
}

const AVAILABILITY_SHORT: Record<ProductAnalysis['availability']['status'], { ar: string; en: string }> = {
  available: { ar: 'متوفر', en: 'Available' },
  limited: { ar: 'توفر محدود', en: 'Limited' },
  rare: { ar: 'نادر', en: 'Rare' },
  unavailable: { ar: 'غير متوفر', en: 'Unavailable' },
};

function formatDate(ts: number, lang: UiLanguage): string {
  try {
    return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
      month: 'short',
      day: 'numeric',
    }).format(new Date(ts));
  } catch {
    return '';
  }
}

export function HistoryView({
  items,
  uiLang,
  onSelect,
  onDelete,
  onClearAll,
  onStartScan,
}: HistoryViewProps) {
  if (items.length === 0) {
    return (
      <div className="bg-white border border-zinc-200 rounded-xl p-12 text-center">
        <div className="w-12 h-12 rounded-xl bg-[#F6F6F4] flex items-center justify-center mx-auto mb-4 text-zinc-500">
          <Clock className="w-5 h-5" />
        </div>
        <h2 className="text-lg font-bold text-[#111113] mb-1.5">
          {uiLang === 'ar' ? 'لا يوجد سجل فحص بعد' : 'No scan history yet'}
        </h2>
        <p className="text-sm text-zinc-500 max-w-sm mx-auto mb-6">
          {uiLang === 'ar'
            ? 'المنتجات التي تقوم بفحصها تُحفظ تلقائياً على جهازك للرجوع إليها في أي وقت.'
            : 'Products you scan are saved locally on this device so you can revisit them anytime.'}
        </p>
        <button
          type="button"
          onClick={onStartScan}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0F5132] hover:bg-[#0B3D25] rounded-lg transition-colors"
        >
          {uiLang === 'ar' ? 'ابدأ أول فحص' : 'Scan your first product'}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#111113]">
            {uiLang === 'ar' ? 'سجل المنتجات المفحوصة' : 'Scanned History'}
          </h2>
          <p className="text-sm text-zinc-500 mt-1 tabular-nums">
            {uiLang === 'ar' ? `${items.length} منتجات محفوظة محلياً` : `${items.length} saved locally`}
          </p>
        </div>
        <button
          type="button"
          onClick={onClearAll}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-zinc-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap"
        >
          <Trash2 className="w-3.5 h-3.5" />
          {uiLang === 'ar' ? 'مسح السجل' : 'Clear history'}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {items.map((item) => {
          const avail = AVAILABILITY_SHORT[item.availability.status] ?? AVAILABILITY_SHORT.limited;
          return (
            <div
              key={item.id}
              className="group bg-white border border-zinc-200 hover:border-zinc-300 rounded-xl overflow-hidden transition-transform duration-150 hover:-translate-y-0.5 flex flex-col"
            >
              <button
                type="button"
                onClick={() => onSelect(item)}
                className="text-start flex-1 flex flex-col"
              >
                <div className="aspect-[4/3] w-full bg-[#EFEEEA] overflow-hidden flex items-center justify-center">
                  {item.imagePreview ? (
                    <img
                      src={item.imagePreview}
                      alt={uiLang === 'ar' ? item.name.ar : item.name.en}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-xs font-semibold text-zinc-400">
                      {item.brand || (uiLang === 'ar' ? 'منتج' : 'Product')}
                    </span>
                  )}
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 mb-1">
                      <span className="truncate">{item.brand || (uiLang === 'ar' ? item.category.ar : item.category.en)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="shrink-0">{formatDate(item.timestamp, uiLang)}</span>
                    </div>
                    <h3 className="text-sm font-bold text-[#111113] line-clamp-1">
                      {uiLang === 'ar' ? item.name.ar : item.name.en}
                    </h3>
                    <p className="text-xs text-zinc-500 line-clamp-1 mt-0.5" dir={uiLang === 'ar' ? 'ltr' : 'rtl'}>
                      {uiLang === 'ar' ? item.name.en : item.name.ar}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-zinc-100 text-xs">
                    <span className="font-semibold text-[#111113] tabular-nums truncate" dir={uiLang === 'ar' ? 'rtl' : 'ltr'}>
                      {formatLocalPriceRange(
                        item.pricing.localMin,
                        item.pricing.localMax,
                        item.countryCode,
                        uiLang,
                        item.pricing.localRange
                      )}
                    </span>
                    <span className="text-zinc-500 shrink-0">
                      {uiLang === 'ar' ? item.countryNameAr : item.countryNameEn} · {uiLang === 'ar' ? avail.ar : avail.en}
                    </span>
                  </div>
                </div>
              </button>

              <div className="px-4 py-2 border-t border-zinc-100 flex justify-end bg-[#FAFAF8]">
                <button
                  type="button"
                  onClick={() => onDelete(item.id)}
                  className="text-[11px] font-semibold text-zinc-400 hover:text-red-700 transition-colors"
                >
                  {uiLang === 'ar' ? 'حذف' : 'Remove'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
