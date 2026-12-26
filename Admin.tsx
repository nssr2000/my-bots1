import { useMemo, useState } from "react";
import { codeStatus, type CodeStatus } from "../lib/db";
import { useStore } from "../store";
import { CheckIcon, CopyIcon, FilmIcon, KeyIcon, PlusIcon, SettingsIcon, TrashIcon, UploadIcon } from "./Icons";

type Tab = "codes" | "videos" | "settings";

const presets = [
  { d: 1, l: "يوم" },
  { d: 7, l: "أسبوع" },
  { d: 30, l: "شهر" },
  { d: 90, l: "3 أشهر" },
  { d: 365, l: "سنة" },
];

const statusMeta: Record<CodeStatus, { label: string; cls: string }> = {
  available: { label: "متاح", cls: "bg-emerald-500/15 text-emerald-400" },
  active: { label: "مفعّل", cls: "bg-sky-500/15 text-sky-400" },
  expired: { label: "منتهي", cls: "bg-rose-500/15 text-rose-400" },
};

const fmt = (t: number) => new Date(t).toLocaleDateString("ar", { year: "numeric", month: "short", day: "numeric" });

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
}

const field =
  "w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-white outline-none transition placeholder:text-white/30 focus:border-fuchsia-400";

/* ------------------------------ الأكواد ------------------------------ */
function CodesTab() {
  const { codes, generateCodes, deleteCode, now, showToast } = useStore();
  const [days, setDays] = useState(30);
  const [count, setCount] = useState(1);
  const [note, setNote] = useState("");
  const [filter, setFilter] = useState<"all" | CodeStatus>("all");
  const [fresh, setFresh] = useState<string[]>([]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const d = Math.max(1, Math.floor(days || 1));
    const c = Math.min(100, Math.max(1, Math.floor(count || 1)));
    const made = generateCodes(d, c, note);
    setFresh(made.map((x) => x.code));
    showToast(`تم توليد ${made.length} كود`);
  };

  const list = codes.filter((c) => filter === "all" || codeStatus(c, now) === filter);
  const counts = {
    all: codes.length,
    available: codes.filter((c) => codeStatus(c, now) === "available").length,
    active: codes.filter((c) => codeStatus(c, now) === "active").length,
    expired: codes.filter((c) => codeStatus(c, now) === "expired").length,
  };

  const doCopy = async (t: string, msg = "تم النسخ") => {
    await copy(t);
    showToast(msg);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
      <form onSubmit={submit} className="h-fit space-y-4 rounded-3xl border border-white/10 bg-white/5 p-5">
        <h3 className="flex items-center gap-2 text-lg font-bold">
          <KeyIcon /> توليد أكواد اشتراك
        </h3>

        <div>
          <label className="mb-2 block text-sm text-white/60">مدة الاشتراك</label>
          <div className="flex flex-wrap gap-2">
            {presets.map((p) => (
              <button
                type="button"
                key={p.d}
                onClick={() => setDays(p.d)}
                className={`rounded-full px-4 py-1.5 text-sm transition ${
                  days === p.d ? "bg-white font-bold text-black" : "bg-white/10 hover:bg-white/20"
                }`}
              >
                {p.l}
              </button>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-2">
            <input type="number" min={1} value={days} onChange={(e) => setDays(+e.target.value)} className={field} />
            <span className="shrink-0 text-sm text-white/60">يوم</span>
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm text-white/60">عدد الأكواد (حتى 100)</label>
          <input type="number" min={1} max={100} value={count} onChange={(e) => setCount(+e.target.value)} className={field} />
        </div>

        <div>
          <label className="mb-2 block text-sm text-white/60">ملاحظة (اسم العميل مثلاً)</label>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="اختياري" className={field} />
        </div>

        <button className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-fuchsia-500 to-rose-500 py-3.5 font-bold transition hover:brightness-110 active:scale-[0.98]">
          <PlusIcon /> توليد الأكواد
        </button>

        {fresh.length > 0 && (
          <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-3">
            <div className="mb-2 flex items-center justify-between text-sm text-emerald-300">
              <span className="flex items-center gap-1"><CheckIcon /> الأكواد الجديدة</span>
              <button type="button" onClick={() => doCopy(fresh.join("\n"), "تم نسخ كل الأكواد")} className="underline">
                نسخ الكل
              </button>
            </div>
            <div dir="ltr" className="max-h-40 space-y-1 overflow-y-auto font-mono text-sm">
              {fresh.map((c) => (
                <div key={c}>{c}</div>
              ))}
            </div>
          </div>
        )}
      </form>

      <div>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {(
            [
              ["all", "الكل"],
              ["available", "متاحة"],
              ["active", "مفعّلة"],
              ["expired", "منتهية"],
            ] as const
          ).map(([k, l]) => (
            <button
              key={k}
              onClick={() => setFilter(k)}
              className={`rounded-full px-4 py-1.5 text-sm transition ${
                filter === k ? "bg-white font-bold text-black" : "bg-white/10 hover:bg-white/20"
              }`}
            >
              {l} ({counts[k]})
            </button>
          ))}
          {counts.available > 0 && (
            <button
              onClick={() =>
                doCopy(
                  codes.filter((c) => codeStatus(c, now) === "available").map((c) => c.code).join("\n"),
                  "تم نسخ الأكواد المتاحة",
                )
              }
              className="mr-auto flex items-center gap-1 rounded-full border border-white/15 px-4 py-1.5 text-sm hover:bg-white/10"
            >
              <CopyIcon /> نسخ المتاحة
            </button>
          )}
        </div>

        {list.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-white/15 py-16 text-center text-white/40">
            لا توجد أكواد. ولّد أول كود من النموذج.
          </div>
        ) : (
          <div className="space-y-2">
            {list.map((c) => {
              const st = codeStatus(c, now);
              const m = statusMeta[st];
              return (
                <div key={c.id} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3.5">
                  <div className="min-w-0 flex-1">
                    <div dir="ltr" className="text-right font-mono text-lg font-bold tracking-wider">
                      {c.code}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/50">
                      <span>{c.days} يوم</span>
                      {c.note && <span>• {c.note}</span>}
                      {c.expiresAt && <span>• ينتهي {fmt(c.expiresAt)}</span>}
                    </div>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${m.cls}`}>{m.label}</span>
                  <button onClick={() => doCopy(c.code)} className="rounded-xl bg-white/10 p-2.5 hover:bg-white/20" aria-label="نسخ">
                    <CopyIcon />
                  </button>
                  <button
                    onClick={() => confirm("حذف هذا الكود؟") && deleteCode(c.id)}
                    className="rounded-xl bg-rose-500/15 p-2.5 text-rose-400 hover:bg-rose-500/25"
                    aria-label="حذف"
                  >
                    <TrashIcon />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------ المقاطع ------------------------------ */
function VideosTab() {
  const { allVideos, addVideo, removeVideo, showToast } = useStore();
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [category, setCategory] = useState("");
  const [mode, setMode] = useState<"url" | "file">("url");
  const [url, setUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const cats = useMemo(() => Array.from(new Set(allVideos.map((v) => v.category))), [allVideos]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return showToast("اكتب عنواناً للمقطع");
    if (mode === "url" && !/^https?:\/\/.+/i.test(url.trim())) return showToast("أدخل رابط فيديو صحيح (http/https)");
    if (mode === "file" && !file) return showToast("اختر ملف فيديو");
    setBusy(true);
    try {
      await addVideo({
        title,
        author,
        category,
        url: mode === "url" ? url.trim() : undefined,
        file: mode === "file" ? file! : undefined,
      });
      setTitle("");
      setUrl("");
      setFile(null);
      showToast("تمت إضافة المقطع ✅");
    } catch {
      showToast("تعذّر حفظ الملف");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
      <form onSubmit={submit} className="h-fit space-y-4 rounded-3xl border border-white/10 bg-white/5 p-5">
        <h3 className="flex items-center gap-2 text-lg font-bold">
          <FilmIcon /> إضافة مقطع جديد
        </h3>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="عنوان المقطع *" className={field} />
        <div className="grid grid-cols-2 gap-3">
          <input value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="اسم الناشر" className={field} />
          <input
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="التصنيف"
            list="cats"
            className={field}
          />
          <datalist id="cats">
            {cats.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </div>

        <div className="flex rounded-xl bg-black/40 p-1 text-sm">
          {(
            [
              ["url", "رابط مباشر"],
              ["file", "رفع ملف"],
            ] as const
          ).map(([k, l]) => (
            <button
              type="button"
              key={k}
              onClick={() => setMode(k)}
              className={`flex-1 rounded-lg py-2 transition ${mode === k ? "bg-white font-bold text-black" : "text-white/60"}`}
            >
              {l}
            </button>
          ))}
        </div>

        {mode === "url" ? (
          <input
            dir="ltr"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com/video.mp4"
            className={field}
          />
        ) : (
          <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed border-white/20 px-4 py-6 text-center text-sm text-white/60 transition hover:border-fuchsia-400">
            <span className="text-3xl"><UploadIcon /></span>
            {file ? <span className="font-medium text-white">{file.name}</span> : "اضغط لاختيار فيديو من جهازك"}
            <input type="file" accept="video/*" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </label>
        )}

        <button
          disabled={busy}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-fuchsia-500 to-rose-500 py-3.5 font-bold transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
        >
          <PlusIcon /> {busy ? "جارٍ الحفظ..." : "إضافة المقطع"}
        </button>
        <p className="text-xs leading-relaxed text-white/40">
          يُفضّل الفيديو العمودي (9:16) بصيغة MP4. الملفات المرفوعة تُحفظ داخل هذا المتصفح.
        </p>
      </form>

      <div>
        <p className="mb-4 text-sm text-white/50">{allVideos.length} مقطع</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {allVideos.map((v) => (
            <VideoCard key={v.id} id={v.id} title={v.title} category={v.category} author={v.author} onDelete={removeVideo} />
          ))}
        </div>
      </div>
    </div>
  );
}

function VideoCard({
  id,
  title,
  category,
  author,
  onDelete,
}: {
  id: string;
  title: string;
  category: string;
  author: string;
  onDelete: (id: string) => void;
}) {
  const { videos } = useStore();
  const src = videos.find((v) => v.id === id)?.src;
  return (
    <div className="group relative aspect-[9/16] overflow-hidden rounded-2xl bg-white/5">
      {src ? (
        <video src={`${src}#t=0.5`} preload="metadata" muted playsInline className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full items-center justify-center text-xs text-white/30">جارٍ التحميل</div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/30" />
      <span className="absolute top-2 right-2 rounded-full bg-black/50 px-2.5 py-0.5 text-xs backdrop-blur">{category}</span>
      <button
        onClick={() => confirm("حذف هذا المقطع؟") && onDelete(id)}
        className="absolute top-2 left-2 rounded-full bg-rose-500/80 p-2 transition hover:bg-rose-500"
        aria-label="حذف"
      >
        <TrashIcon />
      </button>
      <div className="absolute right-3 bottom-3 left-3">
        <p className="text-sm leading-snug font-bold">{title}</p>
        <p className="text-xs text-white/60">@{author}</p>
      </div>
    </div>
  );
}

/* ------------------------------ الإعدادات ------------------------------ */
function SettingsTab() {
  const { adminCode, changeAdminCode, resetAll, showToast } = useStore();
  const [code, setCode] = useState(adminCode);

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div className="space-y-4 rounded-3xl border border-white/10 bg-white/5 p-5">
        <h3 className="text-lg font-bold">كود دخول المشرف</h3>
        <p className="text-sm text-white/50">هذا الكود يفتح لك التطبيق ولوحة التحكم. غيّره إلى كود سري خاص بك.</p>
        <input dir="ltr" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} className={`${field} font-mono`} />
        <button
          onClick={() => {
            if (code.replace(/[^a-zA-Z0-9]/g, "").length < 6) return showToast("الكود قصير (6 أحرف على الأقل)");
            changeAdminCode(code);
            showToast("تم تحديث كود المشرف");
          }}
          className="w-full rounded-xl bg-white py-3 font-bold text-black"
        >
          حفظ الكود
        </button>
      </div>

      <div className="space-y-3 rounded-3xl border border-rose-500/30 bg-rose-500/5 p-5">
        <h3 className="text-lg font-bold text-rose-400">منطقة الخطر</h3>
        <p className="text-sm text-white/50">حذف كل المقاطع والأكواد والمفضلة وإعادة التطبيق للوضع الافتراضي.</p>
        <button
          onClick={() => confirm("سيتم حذف كل البيانات. هل أنت متأكد؟") && resetAll()}
          className="w-full rounded-xl bg-rose-500 py-3 font-bold"
        >
          إعادة ضبط التطبيق
        </button>
      </div>
    </div>
  );
}

/* ------------------------------ الصفحة ------------------------------ */
export default function Admin({ onBack }: { onBack: () => void }) {
  const [tab, setTab] = useState<Tab>("codes");
  const { toast, codes, allVideos, now } = useStore();

  const active = codes.filter((c) => codeStatus(c, now) === "active").length;
  const available = codes.filter((c) => codeStatus(c, now) === "available").length;

  const tabs: { k: Tab; l: string; i: React.ReactNode }[] = [
    { k: "codes", l: "الاشتراكات", i: <KeyIcon /> },
    { k: "videos", l: "المقاطع", i: <FilmIcon /> },
    { k: "settings", l: "الإعدادات", i: <SettingsIcon /> },
  ];

  return (
    <div className="min-h-full bg-[#07070d] text-white">
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#07070d]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <h1 className="text-xl font-extrabold">
            <span className="bg-gradient-to-l from-fuchsia-400 to-amber-300 bg-clip-text text-transparent">لوحة التحكم</span>
          </h1>
          <button onClick={onBack} className="rounded-full bg-white px-5 py-2 text-sm font-bold text-black">
            ← العودة للمشاهدة
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        <div className="mb-6 grid grid-cols-3 gap-3">
          {[
            ["أكواد متاحة", available, "text-emerald-400"],
            ["اشتراكات فعّالة", active, "text-sky-400"],
            ["المقاطع", allVideos.length, "text-fuchsia-400"],
          ].map(([l, n, c]) => (
            <div key={l as string} className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className={`text-3xl font-extrabold ${c}`}>{n}</div>
              <div className="mt-1 text-xs text-white/50 sm:text-sm">{l}</div>
            </div>
          ))}
        </div>

        <div className="mb-6 flex gap-2 overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.k}
              onClick={() => setTab(t.k)}
              className={`flex shrink-0 items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition ${
                tab === t.k ? "bg-gradient-to-l from-fuchsia-500 to-rose-500" : "bg-white/10 text-white/70 hover:bg-white/15"
              }`}
            >
              {t.i} {t.l}
            </button>
          ))}
        </div>

        {tab === "codes" && <CodesTab />}
        {tab === "videos" && <VideosTab />}
        {tab === "settings" && <SettingsTab />}
      </main>

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-black shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
