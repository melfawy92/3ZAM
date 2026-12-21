import { useEffect, useRef, useState } from 'react';
import { Camera, ImagePlus, RefreshCw, Trash2, Upload, X } from 'lucide-react';
import { processImageFile, processVideoFrame, type ProcessedImage } from '../utils/image.ts';
import type { UiLanguage } from '../types/product.ts';

interface ImageUploaderProps {
  image: ProcessedImage | null;
  onImageSelected: (img: ProcessedImage) => void;
  onClear: () => void;
  onError: (msgAr: string, msgEn: string) => void;
  uiLang: UiLanguage;
  disabled?: boolean;
}

export function ImageUploader({
  image,
  onImageSelected,
  onClear,
  onError,
  uiLang,
  disabled = false,
}: ImageUploaderProps) {
  const [dragging, setDragging] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [isProcessingFile, setIsProcessingFile] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const mobileCameraInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, []);

  const handleFile = async (file: File | undefined | null) => {
    if (!file) return;
    setIsProcessingFile(true);
    try {
      const processed = await processImageFile(file);
      onImageSelected(processed);
    } catch (err) {
      const code = err instanceof Error ? err.message : '';
      if (code === 'INVALID_FILE_TYPE') {
        onError(
          'يرجى اختيار ملف صورة صالح (JPG، PNG، WebP).',
          'Please select a valid image file (JPG, PNG, WebP).'
        );
      } else if (code === 'FILE_TOO_LARGE') {
        onError(
          'حجم الصورة كبير جداً. الحد الأقصى 20 ميجابايت.',
          'Image file is too large. Maximum size is 20 MB.'
        );
      } else {
        onError(
          'تعذّر قراءة الصورة. جرّب صورة أخرى.',
          'Could not read this image. Please try another photo.'
        );
      }
    } finally {
      setIsProcessingFile(false);
    }
  };

  const openCamera = async () => {
    setCameraError('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      mobileCameraInputRef.current?.click();
      return;
    }
    setCameraOpen(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch {
      stopCameraStream();
      setCameraError(
        uiLang === 'ar'
          ? 'لم يتم السماح بالوصول إلى الكاميرا. يمكنك رفع صورة من جهازك بدلاً من ذلك.'
          : 'Camera access was denied. You can upload an image from your device instead.'
      );
    }
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    try {
      const processed = processVideoFrame(video);
      stopCameraStream();
      setCameraOpen(false);
      onImageSelected(processed);
    } catch {
      onError(
        'تعذّر التقاط الصورة من الكاميرا.',
        'Failed to capture photo from camera.'
      );
    }
  };

  const closeCamera = () => {
    stopCameraStream();
    setCameraOpen(false);
    setCameraError('');
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled) setDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (disabled) return;
    const file = e.dataTransfer.files?.[0];
    void handleFile(file);
  };

  return (
    <div className="w-full h-full flex flex-col">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          void handleFile(f);
          e.target.value = '';
        }}
      />
      <input
        ref={mobileCameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          void handleFile(f);
          e.target.value = '';
        }}
      />

      {image ? (
        <div className="relative w-full h-full min-h-[320px] lg:min-h-[380px] bg-white border border-zinc-200 rounded-xl overflow-hidden flex flex-col">
          <div className="relative flex-1 bg-[#EFEEEA] flex items-center justify-center p-4 min-h-[260px]">
            <img
              src={image.previewUrl}
              alt={uiLang === 'ar' ? 'صورة المنتج المرفوعة' : 'Uploaded product preview'}
              className="max-h-[380px] w-full object-contain rounded-lg"
            />
          </div>
          <div className="flex items-center justify-between gap-3 px-4 py-3 border-t border-zinc-100 bg-white">
            <span className="text-xs text-zinc-500 tabular-nums truncate">
              {image.width} × {image.height} px
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={disabled}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#111113] bg-[#F6F6F4] hover:bg-zinc-200/70 rounded-lg transition-colors whitespace-nowrap disabled:opacity-50"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {uiLang === 'ar' ? 'تغيير' : 'Replace'}
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={onClear}
                aria-label={uiLang === 'ar' ? 'إزالة الصورة' : 'Remove image'}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-zinc-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {uiLang === 'ar' ? 'حذف' : 'Remove'}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`w-full h-full min-h-[320px] lg:min-h-[380px] rounded-xl border border-dashed transition-colors flex flex-col items-center justify-center p-8 text-center ${
            dragging
              ? 'bg-[#0F5132]/5 border-[#0F5132]'
              : 'bg-white border-zinc-300 hover:border-zinc-400'
          }`}
        >
          <div className="w-12 h-12 rounded-xl bg-[#F6F6F4] flex items-center justify-center mb-5 text-[#111113]">
            {isProcessingFile ? (
              <RefreshCw className="w-5 h-5 animate-spin text-[#0F5132]" />
            ) : (
              <ImagePlus className="w-5 h-5" />
            )}
          </div>

          <h2 className="text-base font-semibold text-[#111113] mb-1.5">
            {uiLang === 'ar' ? 'اسحب صورة المنتج هنا' : 'Drop a product photo here'}
          </h2>
          <p className="text-xs text-zinc-500 max-w-xs leading-relaxed mb-6">
            {uiLang === 'ar'
              ? 'ارفع صورة واضحة للعبوة أو المنتج أو العلامة التجارية، أو الصق صورة مباشرة (Ctrl+V).'
              : 'Upload a clear photo of the packaging, label, or item, or paste an image directly (Ctrl+V).'}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={disabled || isProcessingFile}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0F5132] hover:bg-[#0B3D25] rounded-lg transition-colors min-h-[44px] whitespace-nowrap disabled:opacity-50"
            >
              <Upload className="w-4 h-4" />
              {uiLang === 'ar' ? 'اختيار صورة' : 'Choose Image'}
            </button>

            <button
              type="button"
              disabled={disabled || isProcessingFile}
              onClick={() => void openCamera()}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#111113] bg-[#F6F6F4] hover:bg-zinc-200/80 rounded-lg transition-colors min-h-[44px] whitespace-nowrap disabled:opacity-50"
            >
              <Camera className="w-4 h-4" />
              {uiLang === 'ar' ? 'التقاط بالكاميرا' : 'Use Camera'}
            </button>
          </div>

          <p className="text-[11px] text-zinc-400 mt-5">
            {uiLang === 'ar' ? 'JPG · PNG · WebP · حتى 20 ميجابايت' : 'JPG · PNG · WebP · Up to 20 MB'}
          </p>
        </div>
      )}

      {cameraOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg bg-white rounded-xl overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-100">
              <span className="text-sm font-semibold text-[#111113]">
                {uiLang === 'ar' ? 'التقاط صورة المنتج' : 'Capture Product Photo'}
              </span>
              <button
                type="button"
                onClick={closeCamera}
                aria-label={uiLang === 'ar' ? 'إغلاق' : 'Close'}
                className="p-1.5 text-zinc-500 hover:text-[#111113] rounded-lg hover:bg-[#F6F6F4]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative bg-black aspect-[4/3] flex items-center justify-center">
              {cameraError ? (
                <div className="p-6 text-center text-sm text-white/90 max-w-sm">
                  {cameraError}
                </div>
              ) : (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
              )}
            </div>

            <div className="flex items-center justify-end gap-3 px-5 py-4 bg-white border-t border-zinc-100">
              <button
                type="button"
                onClick={closeCamera}
                className="px-4 py-2 text-sm font-semibold text-zinc-600 hover:text-[#111113] rounded-lg"
              >
                {uiLang === 'ar' ? 'إلغاء' : 'Cancel'}
              </button>
              {!cameraError && (
                <button
                  type="button"
                  onClick={capturePhoto}
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#0F5132] hover:bg-[#0B3D25] rounded-lg transition-colors"
                >
                  <Camera className="w-4 h-4" />
                  {uiLang === 'ar' ? 'التقاط' : 'Capture'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
