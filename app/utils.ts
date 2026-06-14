export interface CompressedImageResult {
  blob: Blob;
  url: string;
  width: number;
  height: number;
}

/**
 * Generates a sorting key for natural sorting, matching the Python script.
 */
export function naturalSortKey(filename: string) {
  const lastDot = filename.lastIndexOf(".");
  const stem = lastDot !== -1 ? filename.substring(0, lastDot) : filename;

  // Match duplicate suffix like " (2)"
  const duplicateMatch = stem.match(/ \((\d+)\)$/);
  const duplicateNumber = duplicateMatch ? parseInt(duplicateMatch[1], 10) : 0;

  // Base name without duplicate suffix
  const baseName = stem.replace(/ \(\d+\)$/, "");

  // Split by numbers and convert parts
  const parts = baseName.split(/(\d+)/).filter(Boolean).map((part) => {
    return /^\d+$/.test(part) ? parseInt(part, 10) : part.toLowerCase();
  });

  return { parts, duplicateNumber };
}

/**
 * Compares two filenames using natural sorting rules.
 */
export function compareFilesByName(nameA: string, nameB: string): number {
  const keyA = naturalSortKey(nameA);
  const keyB = naturalSortKey(nameB);

  const maxLength = Math.max(keyA.parts.length, keyB.parts.length);
  for (let i = 0; i < maxLength; i++) {
    const partA = keyA.parts[i];
    const partB = keyB.parts[i];

    if (partA === undefined) return -1;
    if (partB === undefined) return 1;

    if (typeof partA !== typeof partB) {
      const strA = String(partA);
      const strB = String(partB);
      if (strA !== strB) {
        return strA.localeCompare(strB);
      }
    } else if (partA !== partB) {
      return partA < partB ? -1 : 1;
    }
  }

  if (keyA.duplicateNumber !== keyB.duplicateNumber) {
    return keyA.duplicateNumber - keyB.duplicateNumber;
  }

  return 0;
}

/**
 * Compresses an image file using Canvas.
 * Handles transparency by painting a white background.
 */
export function compressImage(
  file: File,
  quality: number
): Promise<CompressedImageResult> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Could not get canvas 2d context"));
          return;
        }

        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;

        // Draw white background (especially for transparent PNGs)
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Draw image
        ctx.drawImage(img, 0, 0);

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error("Image compression failed"));
              return;
            }
            const url = URL.createObjectURL(blob);
            resolve({
              blob,
              url,
              width: canvas.width,
              height: canvas.height,
            });
          },
          "image/jpeg",
          quality / 100
        );
      };
      img.onerror = () => reject(new Error("Failed to load image"));
      img.src = e.target?.result as string;
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}
