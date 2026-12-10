import { ApiError } from './errors';

export interface UploadTicketLike {
  key: string;
  uploadUrl: string;
  headers: Record<string, string>;
}

/**
 * PUT a file straight to storage with a pre-signed URL from the API
 * (files never pass through our servers). Resolves with the storage key to
 * save on the shop, item, offer or report. The server checks the key again.
 */
export function uploadFile(
  ticket: UploadTicketLike,
  file: Blob,
  onProgress?: (fraction: number) => void,
  signal?: AbortSignal,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', ticket.uploadUrl);
    for (const [name, value] of Object.entries(ticket.headers)) xhr.setRequestHeader(name, value);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(e.loaded / e.total);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve(ticket.key);
      else
        reject(
          new ApiError(xhr.status, {
            code: 'MEDIA_INVALID',
            message: "That photo didn't upload. Please try again.",
          }),
        );
    };
    xhr.onerror = () =>
      reject(new ApiError(0, { code: 'NETWORK', message: "The photo couldn't be uploaded." }));
    xhr.onabort = () => reject(new DOMException('Upload cancelled', 'AbortError'));
    signal?.addEventListener('abort', () => xhr.abort());
    xhr.send(file);
  });
}

/**
 * PUT the file, then ask the API to confirm it (`…/uploads/confirm`): the
 * server checks it is a real picture, turns it upright, removes hidden data
 * (GPS) and makes the WebP sizes. Resolves with the key to save on the form.
 * `onProgress` reaches 1 when the PUT is done; confirming takes a moment more.
 */
export async function uploadImage(
  ticket: UploadTicketLike,
  file: Blob,
  confirm: (key: string) => Promise<{ key: string }>,
  onProgress?: (fraction: number) => void,
  signal?: AbortSignal,
): Promise<string> {
  const key = await uploadFile(ticket, file, onProgress, signal);
  return (await confirm(key)).key;
}
