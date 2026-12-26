import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  DAY,
  DEFAULT_ADMIN_CODE,
  delBlob,
  getBlob,
  load,
  normalizeCode,
  putBlob,
  randomCode,
  save,
  seedVideos,
  storageKeys as K,
  uid,
  type Session,
  type SubCode,
  type Video,
} from "./lib/db";

interface NewVideo {
  title: string;
  author: string;
  category: string;
  url?: string;
  file?: File;
}

interface Store {
  videos: Video[]; // الجاهزة للتشغيل (src محلول)
  allVideos: Video[];
  codes: SubCode[];
  session: Session | null;
  sub: SubCode | null;
  isAdmin: boolean;
  adminCode: string;
  favs: string[];
  now: number;
  toast: string;
  redeem: (input: string) => { ok: boolean; error?: string };
  logout: () => void;
  addVideo: (v: NewVideo) => Promise<void>;
  removeVideo: (id: string) => void;
  generateCodes: (days: number, count: number, note: string) => SubCode[];
  deleteCode: (id: string) => void;
  toggleFav: (id: string) => void;
  changeAdminCode: (c: string) => void;
  resetAll: () => void;
  showToast: (m: string) => void;
}

const Ctx = createContext<Store>(null as unknown as Store);
export const useStore = () => useContext(Ctx);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [allVideos, setAllVideos] = useState<Video[]>(() => load(K.videos, seedVideos));
  const [codes, setCodes] = useState<SubCode[]>(() => load(K.codes, []));
  const [session, setSession] = useState<Session | null>(() => load<Session | null>(K.session, null));
  const [adminCode, setAdminCode] = useState<string>(() => load(K.admin, DEFAULT_ADMIN_CODE));
  const [favs, setFavs] = useState<string[]>([]);
  const [blobUrls, setBlobUrls] = useState<Record<string, string>>({});
  const [now, setNow] = useState(Date.now());
  const [toast, setToast] = useState("");
  const toastTimer = useRef<number | undefined>(undefined);

  const showToast = useCallback((m: string) => {
    setToast(m);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 2600);
  }, []);

  // حفظ تلقائي
  useEffect(() => save(K.videos, allVideos), [allVideos]);
  useEffect(() => save(K.codes, codes), [codes]);
  useEffect(() => save(K.admin, adminCode), [adminCode]);
  useEffect(() => {
    if (session) save(K.session, session);
    else localStorage.removeItem(K.session);
  }, [session]);

  // ساعة داخلية
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(t);
  }, []);

  // تحميل الملفات المرفوعة
  useEffect(() => {
    let cancelled = false;
    allVideos.forEach(async (v) => {
      if (v.blobKey && !blobUrls[v.blobKey]) {
        try {
          const b = await getBlob(v.blobKey);
          if (b && !cancelled) {
            const url = URL.createObjectURL(b);
            setBlobUrls((p) => (p[v.blobKey!] ? p : { ...p, [v.blobKey!]: url }));
          }
        } catch {
          /* ignore */
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, [allVideos, blobUrls]);

  const owner = session ? (session.role === "admin" ? "admin" : session.code) : "";

  // المفضلة لكل مستخدم
  useEffect(() => {
    setFavs(owner ? load<string[]>(K.favs(owner), []) : []);
  }, [owner]);

  const sub = useMemo(
    () => (session?.role === "user" ? codes.find((c) => c.code === session.code) ?? null : null),
    [session, codes],
  );

  // انتهاء الاشتراك
  useEffect(() => {
    if (session?.role === "user") {
      if (!sub || (sub.expiresAt ?? 0) <= now) {
        setSession(null);
        showToast("انتهى اشتراكك، أدخل كوداً جديداً");
      }
    }
  }, [session, sub, now, showToast]);

  const videos = useMemo(
    () =>
      allVideos
        .map((v) => ({ ...v, src: v.blobKey ? blobUrls[v.blobKey] : v.src }))
        .filter((v) => !!v.src)
        .sort((a, b) => b.createdAt - a.createdAt),
    [allVideos, blobUrls],
  );

  const redeem: Store["redeem"] = (input) => {
    const n = normalizeCode(input);
    if (n.length < 4) return { ok: false, error: "الرجاء إدخال الكود" };
    if (n === normalizeCode(adminCode)) {
      setSession({ role: "admin" });
      return { ok: true };
    }
    const c = codes.find((x) => normalizeCode(x.code) === n);
    if (!c) return { ok: false, error: "الكود غير صحيح" };
    const t = Date.now();
    if (c.usedAt) {
      if ((c.expiresAt ?? 0) <= t) return { ok: false, error: "هذا الكود منتهي الصلاحية" };
      setSession({ role: "user", code: c.code });
      return { ok: true };
    }
    setCodes((p) => p.map((x) => (x.id === c.id ? { ...x, usedAt: t, expiresAt: t + x.days * DAY } : x)));
    setSession({ role: "user", code: c.code });
    return { ok: true };
  };

  const logout = () => setSession(null);

  const addVideo: Store["addVideo"] = async ({ title, author, category, url, file }) => {
    const id = uid();
    const v: Video = {
      id,
      title: title.trim(),
      author: author.trim() || "مجهول",
      category: category.trim() || "عام",
      createdAt: Date.now(),
    };
    if (file) {
      const key = `blob_${id}`;
      await putBlob(key, file);
      v.blobKey = key;
    } else {
      v.src = url;
    }
    setAllVideos((p) => [v, ...p]);
  };

  const removeVideo = (id: string) => {
    const v = allVideos.find((x) => x.id === id);
    if (v?.blobKey) delBlob(v.blobKey).catch(() => undefined);
    setAllVideos((p) => p.filter((x) => x.id !== id));
    setFavs((p) => {
      const next = p.filter((x) => x !== id);
      if (owner) save(K.favs(owner), next);
      return next;
    });
  };

  const generateCodes: Store["generateCodes"] = (days, count, note) => {
    const existing = new Set(codes.map((c) => c.code));
    const fresh: SubCode[] = [];
    while (fresh.length < count) {
      const code = randomCode();
      if (existing.has(code)) continue;
      existing.add(code);
      fresh.push({ id: uid(), code, days, note: note.trim(), createdAt: Date.now() });
    }
    setCodes((p) => [...fresh, ...p]);
    return fresh;
  };

  const deleteCode = (id: string) => setCodes((p) => p.filter((c) => c.id !== id));

  const toggleFav = (id: string) => {
    setFavs((p) => {
      const next = p.includes(id) ? p.filter((x) => x !== id) : [id, ...p];
      if (owner) save(K.favs(owner), next);
      return next;
    });
  };

  const changeAdminCode = (c: string) => setAdminCode(c.trim());

  const resetAll = () => {
    Object.keys(localStorage)
      .filter((k) => k.startsWith("reels_"))
      .forEach((k) => localStorage.removeItem(k));
    window.location.reload();
  };

  const value: Store = {
    videos,
    allVideos,
    codes,
    session,
    sub,
    isAdmin: session?.role === "admin",
    adminCode,
    favs,
    now,
    toast,
    redeem,
    logout,
    addVideo,
    removeVideo,
    generateCodes,
    deleteCode,
    toggleFav,
    changeAdminCode,
    resetAll,
    showToast,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
