export interface CompressImageOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  mimeType?: 'image/jpeg' | 'image/webp' | 'image/png';
  fillBackground?: string | null;
}

/**
 * Compresses an image file using an offscreen HTML5 Canvas so it safely fits
 * inside Firestore's 1 MB document limit (typically 40-180 KB).
 */
export function compressImageToDataUrl(
  file: File,
  options: CompressImageOptions = {},
): Promise<string> {
  const {
    maxWidth = 800,
    maxHeight = 600,
    quality = 0.8,
    mimeType = 'image/jpeg',
    fillBackground = mimeType === 'image/jpeg' ? '#0f1422' : null,
  } = options;

  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('El archivo seleccionado debe ser una imagen válida.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer el archivo de imagen.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('No se pudo procesar la imagen.'));
      img.onload = () => {
        let { width, height } = img;

        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          reject(new Error('No se pudo inicializar el contexto gráfico del navegador.'));
          return;
        }

        if (fillBackground) {
          ctx.fillStyle = fillBackground;
          ctx.fillRect(0, 0, width, height);
        }

        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL(mimeType, quality);

        // Firestore document limit is 1 MiB; keep images comfortably below ~700 KB
        if (dataUrl.length > 750_000 && quality > 0.45) {
          resolve(canvas.toDataURL('image/jpeg', 0.55));
          return;
        }

        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
