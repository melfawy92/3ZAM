import { useState } from 'react';
import { Download, Monitor, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';
import type { UiLanguage } from '../types/product.ts';

interface PWAInstallButtonProps {
  uiLang: UiLanguage;
  subtle?: boolean;
}

export function PWAInstallButton({ uiLang, subtle = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  // Hide completely when already running as an installed standalone app
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className={
          subtle
            ? 'inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-600 hover:text-[#0F5132] transition-colors whitespace-nowrap'
            : 'inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#111113] bg-white border border-zinc-200 hover:border-zinc-400 rounded-lg transition-colors whitespace-nowrap min-h-[38px]'
        }
      >
        <Download className="w-3.5 h-3.5 text-[#0F5132] shrink-0" />
        <span>{uiLang === 'ar' ? 'تثبيت التطبيق' : 'Install App'}</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md bg-white border border-zinc-200 rounded-xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100">
              <h3 className="text-base font-bold text-[#111113]">
                {uiLang === 'ar' ? 'تثبيت 3ZAM على جهازك' : 'Install 3ZAM on your device'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label={uiLang === 'ar' ? 'إغلاق' : 'Close'}
                className="p-1.5 text-zinc-500 hover:text-[#111113] rounded-lg hover:bg-[#F6F6F4]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-5 text-sm text-zinc-700 leading-relaxed">
              {/* iPhone / iPad */}
              <div className={isIOS ? 'p-4 rounded-xl bg-[#0F5132]/6 border border-[#0F5132]/20' : ''}>
                <div className="flex items-center gap-2 font-bold text-[#111113] mb-1.5">
                  <Smartphone className="w-4 h-4 text-[#0F5132]" />
                  <span>{uiLang === 'ar' ? 'آيفون / آيباد (Safari)' : 'iPhone / iPad (Safari)'}</span>
                </div>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  {uiLang === 'ar' ? (
                    <>
                      1. افتح رابط التطبيق في متصفح <strong>Safari</strong>.<br />
                      2. اضغط على زر <strong>المشاركة</strong> <Share className="w-3.5 h-3.5 inline mx-0.5 text-[#0F5132]" /> أسفل الشاشة.<br />
                      3. اختر <strong>إضافة إلى الشاشة الرئيسية (Add to Home Screen)</strong>.
                    </>
                  ) : (
                    <>
                      1. Open the app in <strong>Safari</strong>.<br />
                      2. Tap the <strong>Share</strong> icon <Share className="w-3.5 h-3.5 inline mx-0.5 text-[#0F5132]" />.<br />
                      3. Scroll down and tap <strong>Add to Home Screen</strong>.
                    </>
                  )}
                </p>
              </div>

              {/* Android */}
              <div className="pt-4 border-t border-zinc-100">
                <div className="flex items-center gap-2 font-bold text-[#111113] mb-1.5">
                  <Smartphone className="w-4 h-4 text-[#0F5132]" />
                  <span>{uiLang === 'ar' ? 'أندرويد (Chrome)' : 'Android (Chrome)'}</span>
                </div>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  {uiLang === 'ar'
                    ? 'افتح التطبيق في Chrome ثم اضغط على القائمة (⋮) واختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».'
                    : 'Open the app in Chrome, tap the menu (⋮), then choose "Install app" or "Add to Home screen".'}
                </p>
              </div>

              {/* Computer */}
              <div className="pt-4 border-t border-zinc-100">
                <div className="flex items-center gap-2 font-bold text-[#111113] mb-1.5">
                  <Monitor className="w-4 h-4 text-[#0F5132]" />
                  <span>{uiLang === 'ar' ? 'الكمبيوتر (Chrome / Edge)' : 'Desktop (Chrome / Edge)'}</span>
                </div>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  {uiLang === 'ar'
                    ? 'افتح التطبيق مباشرة في Chrome أو Edge ثم اضغط على أيقونة التثبيت في شريط العنوان لتثبيته كتطبيق على سطح المكتب.'
                    : 'Open the app in Chrome or Edge and click the install icon in the address bar to add it as a desktop app.'}
                </p>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-[#FAFAF8] border-t border-zinc-100 flex justify-end">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="px-5 py-2 text-xs font-semibold text-white bg-[#0F5132] hover:bg-[#0B3D25] rounded-lg transition-colors"
              >
                {uiLang === 'ar' ? 'حسناً' : 'Got it'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
