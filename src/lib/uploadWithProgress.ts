export interface UploadedAssetResult {
  fileUrl: string;
  fileName: string;
  mimeType: string;
  size: number;
}

/**
 * Uploads a single file to /api/upload using XMLHttpRequest so callers can
 * render smooth 0% -> 100% progress feedback.
 */
export function uploadFileWithProgress(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<UploadedAssetResult> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    formData.append("file", file);

    xhr.open("POST", "/api/upload");

    xhr.upload.onprogress = (event) => {
      if (!onProgress) return;
      if (event.lengthComputable && event.total > 0) {
        const pct = Math.min(99, Math.max(1, Math.round((event.loaded / event.total) * 100)));
        onProgress(pct);
      } else {
        onProgress(50);
      }
    };

    xhr.onload = () => {
      try {
        const json = JSON.parse(xhr.responseText || "{}");
        if (xhr.status >= 200 && xhr.status < 300 && json?.data?.fileUrl) {
          onProgress?.(100);
          resolve({
            fileUrl: json.data.fileUrl,
            fileName: json.data.fileName || file.name,
            mimeType: json.data.mimeType || file.type || "application/octet-stream",
            size: json.data.size || file.size,
          });
        } else {
          reject(new Error(json?.error || `Failed to upload ${file.name}`));
        }
      } catch {
        reject(new Error(`Invalid upload response for ${file.name}`));
      }
    };

    xhr.onerror = () => {
      reject(new Error(`Network error while uploading ${file.name}`));
    };

    onProgress?.(0);
    xhr.send(formData);
  });
}

export function isPdfAsset(url?: string | null, mimeType?: string | null): boolean {
  if (mimeType && mimeType.toLowerCase().includes("pdf")) return true;
  if (!url) return false;
  return /\.pdf(\?|#|$)/i.test(url);
}

export function withDownloadQuery(url: string): string {
  if (!url) return "";
  if (url.startsWith("/api/files/")) {
    return url.includes("?") ? `${url}&download=1` : `${url}?download=1`;
  }
  return url;
}
