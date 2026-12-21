export interface ProcessedImage {
  base64: string;
  mimeType: string;
  previewUrl: string;
  thumbnailUrl: string;
  width: number;
  height: number;
}

const MAX_DIMENSION = 896;
const THUMB_DIMENSION = 220;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('IMAGE_LOAD_FAILED'));
    img.src = src;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('FILE_READ_FAILED'));
    reader.readAsDataURL(file);
  });
}

function scaleCanvas(
  img: HTMLImageElement,
  maxDim: number,
  quality: number
): { dataUrl: string; width: number; height: number } {
  let { naturalWidth: width, naturalHeight: height } = img;
  if (width > maxDim || height > maxDim) {
    if (width >= height) {
      height = Math.round((height * maxDim) / width);
      width = maxDim;
    } else {
      width = Math.round((width * maxDim) / height);
      height = maxDim;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('CANVAS_CONTEXT_FAILED');
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  return { dataUrl, width, height };
}

export async function processImageFile(file: File): Promise<ProcessedImage> {
  if (!file.type.startsWith('image/')) {
    throw new Error('INVALID_FILE_TYPE');
  }
  if (file.size > 20 * 1024 * 1024) {
    throw new Error('FILE_TOO_LARGE');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawDataUrl);

  const main = scaleCanvas(img, MAX_DIMENSION, 0.80);
  const thumb = scaleCanvas(img, THUMB_DIMENSION, 0.68);
  const base64 = main.dataUrl.split(',')[1] ?? '';

  return {
    base64,
    mimeType: 'image/jpeg',
    previewUrl: main.dataUrl,
    thumbnailUrl: thumb.dataUrl,
    width: main.width,
    height: main.height,
  };
}

export function processVideoFrame(video: HTMLVideoElement): ProcessedImage {
  const vw = video.videoWidth || 1280;
  const vh = video.videoHeight || 720;

  let width = vw;
  let height = vh;
  if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
    if (width >= height) {
      height = Math.round((height * MAX_DIMENSION) / width);
      width = MAX_DIMENSION;
    } else {
      width = Math.round((width * MAX_DIMENSION) / height);
      height = MAX_DIMENSION;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('CANVAS_CONTEXT_FAILED');
  }
  ctx.drawImage(video, 0, 0, width, height);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.88);

  // Thumbnail
  const tRatio = Math.min(THUMB_DIMENSION / width, THUMB_DIMENSION / height, 1);
  const tw = Math.max(1, Math.round(width * tRatio));
  const th = Math.max(1, Math.round(height * tRatio));
  const tCanvas = document.createElement('canvas');
  tCanvas.width = tw;
  tCanvas.height = th;
  const tCtx = tCanvas.getContext('2d');
  tCtx?.drawImage(canvas, 0, 0, tw, th);
  const thumbnailUrl = tCanvas.toDataURL('image/jpeg', 0.72);

  return {
    base64: dataUrl.split(',')[1] ?? '',
    mimeType: 'image/jpeg',
    previewUrl: dataUrl,
    thumbnailUrl,
    width,
    height,
  };
}
