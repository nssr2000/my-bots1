export interface Video {
  id: string;
  title: string;
  author: string;
  category: string;
  src?: string; // رابط خارجي
  blobKey?: string; // ملف مرفوع محفوظ في IndexedDB
  createdAt: number;
}

export interface SubCode {
  id: string;
  code: string;
  days: number;
  note: string;
  createdAt: number;
  usedAt?: number;
  expiresAt?: number;
}

export type Session = { role: "admin" } | { role: "user"; code: string };

export const DEFAULT_ADMIN_CODE = "ADMIN-2025";

const K = {
  videos: "reels_videos_v1",
  codes: "reels_codes_v1",
  session: "reels_session_v1",
  admin: "reels_admin_code_v1",
  favs: (owner: string) => `reels_favs_v1_${owner}`,
};

export function load<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error(e);
  }
}

export const storageKeys = K;

/* ---------- Seed ---------- */
const px = (path: string) => `https://videos.pexels.com/video-files/${path}.mp4`;

export const seedVideos: Video[] = [
  { id: "s1", title: "برج غلطة تحت أضواء الليل", author: "رحلات", category: "سفر", src: px("10843529/10843529-hd_1080_1920_30fps"), createdAt: 6 },
  { id: "s2", title: "جولة بين مباني المدينة", author: "مدن", category: "مدن", src: px("12348876/12348876-hd_1080_1920_60fps"), createdAt: 5 },
  { id: "s3", title: "حول جزيرة هيبيلي أدا", author: "رحلات", category: "سفر", src: px("26964393/12037362_1080_1920_30fps"), createdAt: 4 },
  { id: "s4", title: "ناطحات سحاب شامخة", author: "مدن", category: "مدن", src: px("7168631/7168631-hd_1080_1920_25fps"), createdAt: 3 },
  { id: "s5", title: "يخت في خليج المدينة", author: "بحر", category: "طبيعة", src: px("13940956/13940956-hd_1080_1920_25fps"), createdAt: 2 },
  { id: "s6", title: "هدوء الحديقة وسط المدينة", author: "بحر", category: "طبيعة", src: px("5873412/5873412-hd_1080_1920_24fps"), createdAt: 1 },
];

/* ---------- Codes ---------- */
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function randomCode(): string {
  const arr = new Uint32Array(12);
  crypto.getRandomValues(arr);
  const chars = Array.from(arr, (n) => ALPHABET[n % ALPHABET.length]);
  return [chars.slice(0, 4), chars.slice(4, 8), chars.slice(8, 12)].map((g) => g.join("")).join("-");
}

export const normalizeCode = (s: string) => s.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

export const DAY = 86400000;

export type CodeStatus = "available" | "active" | "expired";
export function codeStatus(c: SubCode, now = Date.now()): CodeStatus {
  if (!c.usedAt) return "available";
  return (c.expiresAt ?? 0) > now ? "active" : "expired";
}

/* ---------- IndexedDB للملفات المرفوعة ---------- */
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("reels-files", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("blobs");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function putBlob(key: string, blob: Blob) {
  const db = await openDB();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction("blobs", "readwrite");
    tx.objectStore("blobs").put(blob, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getBlob(key: string): Promise<Blob | undefined> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const req = db.transaction("blobs").objectStore("blobs").get(key);
    req.onsuccess = () => resolve(req.result as Blob | undefined);
    req.onerror = () => reject(req.error);
  });
}

export async function delBlob(key: string) {
  const db = await openDB();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction("blobs", "readwrite");
    tx.objectStore("blobs").delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
