import { useAuth } from './auth.jsx';

// Files are stored locally as data URLs inside the user's profile in
// localStorage, so keep them small: browser storage is roughly 5 MB total.
export const MAX_FILE_BYTES = 1.5 * 1024 * 1024;
export const MAX_FILE_LABEL = '1.5 MB';

export const resize = (file, size = 256) => new Promise((res, rej) => {
  const img = new Image();
  const u = URL.createObjectURL(file);
  img.onload = () => {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const s = Math.min(img.width, img.height);
    c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
    URL.revokeObjectURL(u);
    c.toBlob(b => (b ? res(b) : rej(new Error('Could not read the image'))), 'image/jpeg', 0.85);
  };
  img.onerror = () => rej(new Error('That file is not a valid image'));
  img.src = u;
});

export const blobToDataUrl = b => new Promise((res, rej) => {
  const f = new FileReader();
  f.onload = () => res(f.result);
  f.onerror = () => rej(new Error('Could not read that file'));
  f.readAsDataURL(b);
});

export async function fileToDataUrl(file) {
  if (file.size > MAX_FILE_BYTES) {
    throw new Error(`"${file.name}" is too large for browser storage (max ${MAX_FILE_LABEL} per file). Compress it or use a smaller photo/scan.`);
  }
  return blobToDataUrl(file);
}

// Open a stored data URL in a new tab (via a blob URL, which browsers allow
// for PDFs/images) or download it.
export function openDataUrl(dataUrl, name, download = false) {
  if (!dataUrl || !String(dataUrl).startsWith('data:')) return;
  if (download) {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = name || 'file';
    a.click();
    return;
  }
  const [head, b64] = String(dataUrl).split(',');
  const mime = (head.match(/data:([^;]+)/) || [])[1] || 'application/octet-stream';
  const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
  window.open(url, '_blank', 'noopener');
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export function Avatar({ size = 40, className = '' }) {
  const { profile } = useAuth();
  const url = profile?.photo_path && String(profile.photo_path).startsWith('data:') ? profile.photo_path : null;
  const ini = (profile?.full_name || '?').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
  return url
    ? <img src={url} alt="Your profile photo" className={`rounded-full object-cover border-2 border-white shadow-lg ${className}`} style={{ width: size, height: size }} />
    : <div role="img" aria-label="Your initials" className={`rounded-full grid place-items-center font-semibold text-white border-2 border-white shadow-lg ${className}`} style={{ width: size, height: size, background: 'linear-gradient(135deg,#3D9BFF,#6C5CE7,#FF5AAA)', fontSize: size / 2.6 }}>{ini}</div>;
}
