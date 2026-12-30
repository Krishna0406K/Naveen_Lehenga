/**
 * Browser-side Image Optimizer
 * Converts images to WebP/AVIF and compresses dimensions and file size
 * before uploading to Cloudinary, ensuring maximum speed and visual fidelity.
 */

export interface CompressionResult {
  file: File;
  previewUrl: string;
  originalSize: number;
  compressedSize: number;
  compressionRatio: number;
  format: string;
}

export async function compressAndConvertImage(
  file: File,
  maxDimension = 1920,
  quality = 0.88
): Promise<CompressionResult> {
  // If file is not an image (e.g. video), return as-is
  if (!file.type.startsWith("image/")) {
    return {
      file,
      previewUrl: URL.createObjectURL(file),
      originalSize: file.size,
      compressedSize: file.size,
      compressionRatio: 0,
      format: file.type
    };
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        // Calculate constrained dimensions
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          // Fallback if canvas context fails
          return resolve({
            file,
            previewUrl: URL.createObjectURL(file),
            originalSize: file.size,
            compressedSize: file.size,
            compressionRatio: 0,
            format: file.type
          });
        }

        // Draw with high quality interpolation
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, width, height);

        // Try converting to WebP (supported by >97% of all browsers)
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              return resolve({
                file,
                previewUrl: URL.createObjectURL(file),
                originalSize: file.size,
                compressedSize: file.size,
                compressionRatio: 0,
                format: file.type
              });
            }

            const cleanBaseName = file.name.replace(/\.[^/.]+$/, "");
            const optimizedFile = new File([blob], `${cleanBaseName}.webp`, {
              type: "image/webp",
              lastModified: Date.now()
            });

            const originalSize = file.size;
            const compressedSize = blob.size;
            const savings = Math.max(0, Math.round(((originalSize - compressedSize) / originalSize) * 100));

            resolve({
              file: optimizedFile,
              previewUrl: URL.createObjectURL(blob),
              originalSize,
              compressedSize,
              compressionRatio: savings,
              format: "image/webp"
            });
          },
          "image/webp",
          quality
        );
      };

      img.onerror = () => {
        resolve({
          file,
          previewUrl: URL.createObjectURL(file),
          originalSize: file.size,
          compressedSize: file.size,
          compressionRatio: 0,
          format: file.type
        });
      };

      img.src = e.target?.result as string;
    };

    reader.onerror = () => {
      resolve({
        file,
        previewUrl: URL.createObjectURL(file),
        originalSize: file.size,
        compressedSize: file.size,
        compressionRatio: 0,
        format: file.type
      });
    };

    reader.readAsDataURL(file);
  });
}
