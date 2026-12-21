import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Globe,
  Languages,
  Loader2,
  ScanSearch,
  Upload,
} from 'lucide-react';
import { CountrySelector } from './components/CountrySelector.tsx';
import { ImageUploader } from './components/ImageUploader.tsx';
import { ProductResult } from './components/ProductResult.tsx';
import { HistoryView } from './components/HistoryView.tsx';
import { PWAInstallButton } from './components/PWAInstallButton.tsx';
import { useOnlineStatus } from './hooks/usePWAInstall.ts';
import { getCountryByCode } from './data/countries.ts';
import { processImageFile, type ProcessedImage } from './utils/image.ts';
import {
  loadContentLanguageMode,
  loadCountryCode,
  loadHistory,
  loadUiLanguage,
  saveContentLanguageMode,
  saveCountryCode,
  saveHistory,
  saveUiLanguage,
} from './utils/storage.ts';
import type {
  ActiveView,
  ContentLanguageMode,
  ProductAnalysis,
  UiLanguage,
} from './types/product.ts';

interface AppError {
  messageAr: string;
  messageEn: string;
}

export default function App() {
  const [uiLang, setUiLang] = useState<UiLanguage>(() => loadUiLanguage());
  const [contentLang, setContentLang] = useState<ContentLanguageMode>(() => loadContentLanguageMode());
  const [countryCode, setCountryCode] = useState<string>(() => loadCountryCode());
  const [activeView, setActiveView] = useState<ActiveView>('scan');

  const [selectedImage, setSelectedImage] = useState<ProcessedImage | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isRecheckingCountry, setIsRecheckingCountry] = useState(false);
  const [result, setResult] = useState<ProductAnalysis | null>(null);
  const [error, setError] = useState<AppError | null>(null);
  const [history, setHistory] = useState<ProductAnalysis[]>(() => loadHistory());
  const isOnline = useOnlineStatus();

  const resultSectionRef = useRef<HTMLDivElement>(null);
  const countryCacheRef = useRef<Map<string, ProductAnalysis>>(new Map());

  // Sync document direction & language with UI preference
  useEffect(() => {
    document.documentElement.lang = uiLang;
    document.documentElement.dir = uiLang === 'ar' ? 'rtl' : 'ltr';
    saveUiLanguage(uiLang);
  }, [uiLang]);

  useEffect(() => {
    saveContentLanguageMode(contentLang);
  }, [contentLang]);

  useEffect(() => {
    saveCountryCode(countryCode);
  }, [countryCode]);

  // Global clipboard paste listener so users can press Ctrl+V anywhere
  useEffect(() => {
    const handlePaste = async (e: ClipboardEvent) => {
      if (isAnalyzing) return;
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            try {
              const processed = await processImageFile(file);
              setSelectedImage(processed);
              setResult(null);
              setError(null);
              setActiveView('scan');
            } catch {
              setError({
                messageAr: 'تعذّر قراءة الصورة الملصوقة.',
                messageEn: 'Could not read the pasted image.',
              });
            }
          }
          break;
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [isAnalyzing]);

  const selectedCountry = getCountryByCode(countryCode);

  const handleAnalyze = async () => {
    if (!selectedImage || isAnalyzing) return;

    setIsAnalyzing(true);
    setError(null);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: selectedImage.base64,
          mimeType: selectedImage.mimeType,
          countryCode: selectedCountry.code,
          countryNameAr: selectedCountry.nameAr,
          countryNameEn: selectedCountry.nameEn,
          currencyCode: selectedCountry.currencyCode,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setError({
          messageAr: data.messageAr || 'حدث خطأ أثناء تحليل الصورة. يرجى المحاولة مرة أخرى.',
          messageEn: data.messageEn || 'Failed to analyze the image. Please try again.',
        });
        return;
      }

      const fullAnalysis: ProductAnalysis = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: Date.now(),
        imagePreview: selectedImage.thumbnailUrl,
        countryCode: data.countryCode || selectedCountry.code,
        countryNameAr: data.countryNameAr || selectedCountry.nameAr,
        countryNameEn: data.countryNameEn || selectedCountry.nameEn,
        currencyCode: data.currencyCode || selectedCountry.currencyCode,
        currencyNameAr: data.currencyNameAr || selectedCountry.currencyNameAr,
        currencyNameEn: data.currencyNameEn || selectedCountry.currencyNameEn,
        currencySymbol: data.currencySymbol || selectedCountry.currencySymbol,
        grounded: Boolean(data.grounded),
        detected: Boolean(data.detected),
        confidence: data.confidence || 'medium',
        brand: data.brand || '',
        modelOrVariant: data.modelOrVariant || '',
        category: data.category || { ar: 'منتج عام', en: 'General Product' },
        name: data.name || { ar: 'منتج غير معروف', en: 'Unknown Product' },
        description: data.description || { ar: '', en: '' },
        usage: {
          summaryAr: data.usage?.summaryAr || '',
          summaryEn: data.usage?.summaryEn || '',
          stepsAr: Array.isArray(data.usage?.stepsAr) ? data.usage.stepsAr : [],
          stepsEn: Array.isArray(data.usage?.stepsEn) ? data.usage.stepsEn : [],
          warningsAr: data.usage?.warningsAr || '',
          warningsEn: data.usage?.warningsEn || '',
        },
        keySpecs: Array.isArray(data.keySpecs) ? data.keySpecs : [],
        pricing: {
          localRange: data.pricing?.localRange || '—',
          localMin: data.pricing?.localMin ?? null,
          localMax: data.pricing?.localMax ?? null,
          currency: data.pricing?.currency || selectedCountry.currencyCode,
          usdEstimate: data.pricing?.usdEstimate || '',
          noteAr: data.pricing?.noteAr || '',
          noteEn: data.pricing?.noteEn || '',
        },
        availability: {
          status: data.availability?.status || 'limited',
          summaryAr: data.availability?.summaryAr || '',
          summaryEn: data.availability?.summaryEn || '',
          retailers: Array.isArray(data.availability?.retailers) ? data.availability.retailers : [],
          alternativesNoteAr: data.availability?.alternativesNoteAr || '',
          alternativesNoteEn: data.availability?.alternativesNoteEn || '',
        },
        sources: Array.isArray(data.sources) ? data.sources : [],
      };

      setResult(fullAnalysis);
      countryCacheRef.current.set(`${fullAnalysis.id}:${fullAnalysis.countryCode}`, fullAnalysis);

      if (fullAnalysis.detected) {
        setHistory((prev) => {
          const next = [fullAnalysis, ...prev.filter((item) => item.id !== fullAnalysis.id)].slice(0, 20);
          saveHistory(next);
          return next;
        });
      }

      setTimeout(() => {
        resultSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    } catch {
      setError({
        messageAr: 'تعذر الاتصال بالخادم. يرجى التحقق من الاتصال والمحاولة مرة أخرى.',
        messageEn: 'Could not reach the server. Please check your connection and try again.',
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleRecheckCountry = async (newCountryCode: string) => {
    setCountryCode(newCountryCode);
    if (!result || !result.detected || newCountryCode === result.countryCode) return;

    const cacheKey = `${result.id}:${newCountryCode}`;
    const cached = countryCacheRef.current.get(cacheKey);
    if (cached) {
      setResult(cached);
      return;
    }

    const target = getCountryByCode(newCountryCode);
    setIsRecheckingCountry(true);
    setError(null);

    try {
      const response = await fetch('/api/check-country', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productNameEn: result.name.en,
          productNameAr: result.name.ar,
          brand: result.brand,
          modelOrVariant: result.modelOrVariant,
          countryCode: target.code,
          countryNameAr: target.nameAr,
          countryNameEn: target.nameEn,
          currencyCode: target.currencyCode,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setError({
          messageAr: data.messageAr || 'تعذّر تحديث التوفر للدولة الجديدة.',
          messageEn: data.messageEn || 'Could not update availability for the selected country.',
        });
        return;
      }

      const updated: ProductAnalysis = {
        ...result,
        countryCode: target.code,
        countryNameAr: target.nameAr,
        countryNameEn: target.nameEn,
        currencyCode: target.currencyCode,
        currencyNameAr: target.currencyNameAr,
        currencyNameEn: target.currencyNameEn,
        currencySymbol: target.currencySymbol,
        grounded: Boolean(data.grounded),
        pricing: {
          localRange: data.pricing?.localRange || '—',
          localMin: data.pricing?.localMin ?? null,
          localMax: data.pricing?.localMax ?? null,
          currency: data.pricing?.currency || target.currencyCode,
          usdEstimate: data.pricing?.usdEstimate || '',
          noteAr: data.pricing?.noteAr || '',
          noteEn: data.pricing?.noteEn || '',
        },
        availability: {
          status: data.availability?.status || 'limited',
          summaryAr: data.availability?.summaryAr || '',
          summaryEn: data.availability?.summaryEn || '',
          retailers: Array.isArray(data.availability?.retailers) ? data.availability.retailers : [],
          alternativesNoteAr: data.availability?.alternativesNoteAr || '',
          alternativesNoteEn: data.availability?.alternativesNoteEn || '',
        },
        sources: Array.isArray(data.sources) && data.sources.length > 0 ? data.sources : result.sources,
      };

      setResult(updated);
      countryCacheRef.current.set(cacheKey, updated);
      setHistory((prev) => {
        const next = prev.map((item) => (item.id === updated.id ? updated : item));
        saveHistory(next);
        return next;
      });
    } catch {
      setError({
        messageAr: 'تعذر تحديث السعر والتوفر حالياً.',
        messageEn: 'Failed to refresh pricing and availability.',
      });
    } finally {
      setIsRecheckingCountry(false);
    }
  };

  const handleNewScan = () => {
    setSelectedImage(null);
    setResult(null);
    setError(null);
    setActiveView('scan');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectHistoryItem = (item: ProductAnalysis) => {
    setResult(item);
    setCountryCode(item.countryCode);
    setError(null);
    setActiveView('scan');
    setTimeout(() => {
      resultSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const handleDeleteHistoryItem = (id: string) => {
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveHistory(next);
      return next;
    });
  };

  const handleClearHistory = () => {
    setHistory([]);
    saveHistory([]);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F6F4] text-[#111113]">
      {/* Strictly 3-zone Top Bar Contract */}
      <header className="border-b border-zinc-200/80 bg-[#F6F6F4]/95 sticky top-0 z-30 backdrop-blur-sm">
        <div className="max-w-[1180px] mx-auto px-5 md:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text wordmark */}
          <button
            type="button"
            onClick={() => setActiveView('scan')}
            className="text-xl font-bold tracking-tight text-[#111113] whitespace-nowrap shrink-0"
          >
            3ZAM
          </button>

          {/* Zone 2: Clean single-line text nav links */}
          <nav className="flex items-center gap-5 md:gap-7 text-sm font-semibold">
            <button
              type="button"
              onClick={() => setActiveView('scan')}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors border-b-2 ${
                activeView === 'scan'
                  ? 'text-[#111113] border-[#0F5132]'
                  : 'text-zinc-500 border-transparent hover:text-[#111113]'
              }`}
            >
              {uiLang === 'ar' ? 'الفحص' : 'Scan'}
            </button>
            <button
              type="button"
              onClick={() => setActiveView('history')}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors border-b-2 ${
                activeView === 'history'
                  ? 'text-[#111113] border-[#0F5132]'
                  : 'text-zinc-500 border-transparent hover:text-[#111113]'
              }`}
            >
              {uiLang === 'ar' ? 'السجل' : 'History'}
              {history.length > 0 && (
                <span className="ms-1.5 text-xs font-normal text-zinc-400 tabular-nums">
                  {history.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveView('guide')}
              className={`hidden sm:inline-block whitespace-nowrap shrink-0 pb-0.5 transition-colors border-b-2 ${
                activeView === 'guide'
                  ? 'text-[#111113] border-[#0F5132]'
                  : 'text-zinc-500 border-transparent hover:text-[#111113]'
              }`}
            >
              {uiLang === 'ar' ? 'كيف يعمل' : 'How it works'}
            </button>
          </nav>

          {/* Zone 3: 1 primary action */}
          <button
            type="button"
            onClick={handleNewScan}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F5132] hover:bg-[#0B3D25] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{uiLang === 'ar' ? 'فحص جديد' : 'New Scan'}</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1180px] w-full mx-auto px-5 md:px-8 py-8 md:py-12">
        {activeView === 'history' ? (
          <HistoryView
            items={history}
            uiLang={uiLang}
            onSelect={handleSelectHistoryItem}
            onDelete={handleDeleteHistoryItem}
            onClearAll={handleClearHistory}
            onStartScan={handleNewScan}
          />
        ) : activeView === 'guide' ? (
          <section className="max-w-3xl space-y-10">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold text-[#111113] tracking-tight text-balance">
                {uiLang === 'ar'
                  ? 'كيف يحدد 3ZAM تفاصيل المنتج؟'
                  : 'How 3ZAM identifies any product'}
              </h1>
              <p className="text-base text-zinc-600 mt-3 leading-relaxed">
                {uiLang === 'ar'
                  ? 'بثلاث خطوات بسيطة تحصل على معلومات دقيقة بالعربية والإنجليزية مع سعر السوق وتوفر المنتج في بلدك.'
                  : 'In three straightforward steps, get accurate bilingual Arabic and English details with local pricing and availability.'}
              </p>
            </div>

            <div className="divide-y divide-zinc-200 border-y border-zinc-200">
              <div className="py-7 grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-3 text-sm font-bold text-[#0F5132] tabular-nums">
                  01.
                </div>
                <div className="md:col-span-9 space-y-1.5">
                  <h2 className="text-lg font-bold text-[#111113]">
                    {uiLang === 'ar' ? 'ارفع صورة المنتج أو التقطها بالكاميرا' : 'Upload or capture a product photo'}
                  </h2>
                  <p className="text-sm text-zinc-600 leading-relaxed">
                    {uiLang === 'ar'
                      ? 'صوّر الواجهة الأمامية للعبوة أو اسم العلامة التجارية بإضاءة واضحة. يمكنك أيضاً لصق الصورة مباشرة من الحافظة.'
                      : 'Take a clear photo of the front packaging or brand label. You can also drag and drop or paste an image from your clipboard.'}
                  </p>
                </div>
              </div>

              <div className="py-7 grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-3 text-sm font-bold text-[#0F5132] tabular-nums">
                  02.
                </div>
                <div className="md:col-span-9 space-y-1.5">
                  <h2 className="text-lg font-bold text-[#111113]">
                    {uiLang === 'ar' ? 'اختر دولتك لمعرفة السعر والتوفر' : 'Select your country for price and availability'}
                  </h2>
                  <p className="text-sm text-zinc-600 leading-relaxed">
                    {uiLang === 'ar'
                      ? 'يبحث التطبيق تلقائياً عن السعر التقديري بالعملة المحلية وأماكن التوفر الحقيقية في الدولة التي تختارها، ويمكنك تبديل الدولة في أي لحظة.'
                      : '3ZAM checks estimated local currency prices and active retailers in your chosen country. Switch countries anytime without re-uploading.'}
                  </p>
                </div>
              </div>

              <div className="py-7 grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-3 text-sm font-bold text-[#0F5132] tabular-nums">
                  03.
                </div>
                <div className="md:col-span-9 space-y-1.5">
                  <h2 className="text-lg font-bold text-[#111113]">
                    {uiLang === 'ar' ? 'اقرأ التفاصيل بالعربية والإنجليزية معاً' : 'Read full details in Arabic and English'}
                  </h2>
                  <p className="text-sm text-zinc-600 leading-relaxed">
                    {uiLang === 'ar'
                      ? 'يعرض التطبيق اسم المنتج ووصفه وطريقة استخدامه ومواصفاته الأساسية باللغتين أو باللغة التي تفضلها، مع روابط المصادر.'
                      : 'View the product name, description, usage guide, key specifications, and web sources side-by-side in both Arabic and English.'}
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleNewScan}
              className="px-6 py-3 text-sm font-semibold text-white bg-[#0F5132] hover:bg-[#0B3D25] rounded-lg transition-colors"
            >
              {uiLang === 'ar' ? 'جرّب الفحص الآن' : 'Start scanning now'}
            </button>
          </section>
        ) : (
          <div className="space-y-10">
            {/* Editorial Headline & Workspace Controls */}
            <section className="space-y-6">
              <div className="max-w-2xl">
                <h1 className="text-3xl md:text-4xl font-bold text-[#111113] leading-tight tracking-tight text-balance">
                  {uiLang === 'ar'
                    ? 'تعرّف على أي منتج من صورته في ثوانٍ'
                    : 'Identify any product from a single photo'}
                </h1>
                <p className="text-[15px] text-zinc-600 mt-2.5 leading-relaxed">
                  {uiLang === 'ar'
                    ? 'ارفع صورة المنتج لتحصل على اسمه ووصفه واستخدامه بالعربية والإنجليزية، مع سعره وتوفره في دولتك.'
                    : 'Upload a product image to get its Arabic and English name, description, usage guide, estimated price, and availability in your country.'}
                </p>
              </div>

              {/* Workspace Toolbar (Country + Output Language + UI Language) */}
              <div className="flex flex-wrap items-center justify-between gap-4 pt-5 border-t border-zinc-200/80">
                <div className="flex flex-wrap items-center gap-3">
                  <label htmlFor="workspace-country-select" className="text-xs font-semibold text-zinc-500">
                    {uiLang === 'ar' ? 'الدولة:' : 'Country:'}
                  </label>
                  <CountrySelector
                    id="workspace-country-select"
                    value={countryCode}
                    onChange={(code) => {
                      if (result && result.detected) {
                        void handleRecheckCountry(code);
                      } else {
                        setCountryCode(code);
                      }
                    }}
                    uiLang={uiLang}
                    disabled={isAnalyzing || isRecheckingCountry}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {/* Content Display Language Mode */}
                  <div
                    role="group"
                    aria-label={uiLang === 'ar' ? 'لغة النتائج' : 'Result language'}
                    className="flex items-center gap-1 p-1 bg-zinc-200/60 rounded-lg"
                  >
                    <button
                      type="button"
                      onClick={() => setContentLang('both')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                        contentLang === 'both'
                          ? 'bg-white text-[#111113] shadow-sm'
                          : 'text-zinc-600 hover:text-[#111113]'
                      }`}
                    >
                      {uiLang === 'ar' ? 'اللغتين' : 'Both'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setContentLang('ar')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                        contentLang === 'ar'
                          ? 'bg-white text-[#111113] shadow-sm'
                          : 'text-zinc-600 hover:text-[#111113]'
                      }`}
                    >
                      العربية
                    </button>
                    <button
                      type="button"
                      onClick={() => setContentLang('en')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                        contentLang === 'en'
                          ? 'bg-white text-[#111113] shadow-sm'
                          : 'text-zinc-600 hover:text-[#111113]'
                      }`}
                    >
                      English
                    </button>
                  </div>

                  {/* UI Language Switch */}
                  <button
                    type="button"
                    onClick={() => setUiLang((prev) => (prev === 'ar' ? 'en' : 'ar'))}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#111113] bg-white border border-zinc-200 hover:border-zinc-400 rounded-lg transition-colors whitespace-nowrap min-h-[38px]"
                  >
                    <Languages className="w-3.5 h-3.5 text-zinc-500" />
                    <span>{uiLang === 'ar' ? 'EN' : 'عربي'}</span>
                  </button>

                  {/* In-app PWA Install Button */}
                  <PWAInstallButton uiLang={uiLang} />
                </div>
              </div>
            </section>

            {/* Primary Upload Studio (2-column balanced split) */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-7">
                <ImageUploader
                  image={selectedImage}
                  onImageSelected={(img) => {
                    setSelectedImage(img);
                    setError(null);
                  }}
                  onClear={() => {
                    setSelectedImage(null);
                    setError(null);
                  }}
                  onError={(msgAr, msgEn) => setError({ messageAr: msgAr, messageEn: msgEn })}
                  uiLang={uiLang}
                  disabled={isAnalyzing}
                />
              </div>

              <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-xl p-6 md:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-5">
                  <div className="space-y-1">
                    <h2 className="text-base font-bold text-[#111113]">
                      {uiLang === 'ar' ? 'ماذا ستحصل عليه؟' : 'What 3ZAM identifies'}
                    </h2>
                    <p className="text-xs text-zinc-500">
                      {uiLang === 'ar'
                        ? `التحقق مهيأ حالياً للسوق في ${selectedCountry.nameAr} بعملة ${selectedCountry.currencyNameAr} (${selectedCountry.currencyCode})`
                        : `Configured for ${selectedCountry.nameEn} in ${selectedCountry.currencyNameEn} (${selectedCountry.currencyCode})`}
                    </p>
                  </div>

                  <ul className="divide-y divide-zinc-100 text-sm">
                    <li className="py-3 first:pt-0 flex items-baseline justify-between gap-3">
                      <span className="font-semibold text-[#111113]">
                        {uiLang === 'ar' ? 'الاسم والعلامة التجارية' : 'Name & Brand'}
                      </span>
                      <span className="text-xs text-zinc-500">
                        {uiLang === 'ar' ? 'عربي / English' : 'Arabic & English'}
                      </span>
                    </li>
                    <li className="py-3 flex items-baseline justify-between gap-3">
                      <span className="font-semibold text-[#111113]">
                        {uiLang === 'ar' ? 'الوصف والمواصفات' : 'Description & Specs'}
                      </span>
                      <span className="text-xs text-zinc-500">
                        {uiLang === 'ar' ? 'تفاصيل واضحة' : 'Clear summary'}
                      </span>
                    </li>
                    <li className="py-3 flex items-baseline justify-between gap-3">
                      <span className="font-semibold text-[#111113]">
                        {uiLang === 'ar' ? 'طريقة الاستخدام' : 'Usage Guide'}
                      </span>
                      <span className="text-xs text-zinc-500">
                        {uiLang === 'ar' ? 'خطوات وتنبيهات' : 'Steps & notes'}
                      </span>
                    </li>
                    <li className="py-3 flex items-baseline justify-between gap-3">
                      <span className="font-semibold text-[#111113]">
                        {uiLang === 'ar' ? 'السعر التقريبي' : 'Estimated Price'}
                      </span>
                      <span className="text-xs text-zinc-500 tabular-nums">
                        {uiLang === 'ar'
                          ? `${selectedCountry.currencyNameAr} (${selectedCountry.currencyCode})`
                          : `${selectedCountry.currencyNameEn} (${selectedCountry.currencyCode})`}
                      </span>
                    </li>
                    <li className="py-3 last:pb-0 flex items-baseline justify-between gap-3">
                      <span className="font-semibold text-[#111113]">
                        {uiLang === 'ar' ? 'التوفر والمتاجر' : 'Local Availability'}
                      </span>
                      <span className="text-xs text-zinc-500 flex items-center gap-1">
                        <Globe className="w-3 h-3" />
                        {uiLang === 'ar' ? selectedCountry.nameAr : selectedCountry.nameEn}
                      </span>
                    </li>
                  </ul>
                </div>

                <div className="space-y-3 pt-4 border-t border-zinc-100">
                  <button
                    type="button"
                    disabled={!selectedImage || isAnalyzing}
                    onClick={() => void handleAnalyze()}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-semibold text-white bg-[#0F5132] hover:bg-[#0B3D25] disabled:bg-zinc-300 disabled:text-zinc-500 rounded-lg transition-colors min-h-[48px]"
                  >
                    {isAnalyzing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>
                          {uiLang === 'ar' ? 'جاري تحليل الصورة والبحث...' : 'Analyzing product & prices...'}
                        </span>
                      </>
                    ) : (
                      <>
                        <ScanSearch className="w-4 h-4" />
                        <span>
                          {uiLang === 'ar' ? 'تحليل المنتج الآن' : 'Analyze Product'}
                        </span>
                      </>
                    )}
                  </button>

                  {!selectedImage && (
                    <p className="text-[11px] text-center text-zinc-400">
                      {uiLang === 'ar'
                        ? 'ارفع صورة أولاً لتفعيل زر التحليل'
                        : 'Upload a photo first to start analysis'}
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* Error Notice */}
            {error && (
              <div
                role="alert"
                className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-900"
              >
                <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold">
                    {uiLang === 'ar' ? error.messageAr : error.messageEn}
                  </p>
                </div>
              </div>
            )}

            {/* Analysis Result */}
            {result && (
              <div ref={resultSectionRef} className="scroll-mt-20">
                <ProductResult
                  result={result}
                  uiLang={uiLang}
                  contentLang={contentLang}
                  isRecheckingCountry={isRecheckingCountry}
                  onRecheckCountry={(code) => void handleRecheckCountry(code)}
                  onNewScan={handleNewScan}
                />
              </div>
            )}
          </div>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-zinc-200/80 mt-16">
        <div className="max-w-[1180px] mx-auto px-5 md:px-8 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-zinc-500">
          <span>
            {uiLang === 'ar'
              ? '3ZAM — الأسعار وتوفر المنتجات تقديرية وتعتمد على المعلومات المتاحة وقد تختلف حسب المتجر.'
              : '3ZAM — Prices and availability are estimates and may vary by retailer.'}
          </span>
          <div className="flex items-center gap-4">
            <PWAInstallButton uiLang={uiLang} subtle />
            <button
              type="button"
              onClick={() => setUiLang((prev) => (prev === 'ar' ? 'en' : 'ar'))}
              className="font-semibold text-zinc-600 hover:text-[#111113] transition-colors"
            >
              {uiLang === 'ar' ? 'Switch to English' : 'التبديل إلى العربية'}
            </button>
          </div>
        </div>
      </footer>

      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-4 start-4 z-50 px-3.5 py-2 text-xs font-semibold bg-amber-100 border border-amber-300 text-amber-950 rounded-lg shadow-lg"
        >
          {uiLang === 'ar'
            ? 'أنت غير متصل بالإنترنت — السجل المحفوظ لا يزال متاحاً.'
            : 'You are offline — saved history remains available.'}
        </div>
      )}
    </div>
  );
}
