import { DAY } from "../lib/db";
import { useStore } from "../store";
import { HeartIcon, KeyIcon, LogoutIcon, SettingsIcon } from "./Icons";

const fmtDate = (t: number) =>
  new Date(t).toLocaleDateString("ar", { year: "numeric", month: "long", day: "numeric" });

export default function Account({ goAdmin }: { goAdmin: () => void }) {
  const { sub, isAdmin, favs, now, logout, videos } = useStore();

  const total = sub ? sub.days * DAY : 0;
  const left = sub?.expiresAt ? Math.max(0, sub.expiresAt - now) : 0;
  const daysLeft = Math.ceil(left / DAY);
  const pct = total ? Math.min(100, (left / total) * 100) : 100;

  return (
    <div className="no-scrollbar h-full overflow-y-auto bg-[#07070d] px-4 pt-6 pb-28 text-white">
      <h2 className="mb-5 text-2xl font-extrabold">حسابي</h2>

      <div className="rounded-3xl bg-gradient-to-br from-fuchsia-600 via-rose-500 to-amber-400 p-5 shadow-xl shadow-fuchsia-900/30">
        <div className="flex items-center gap-2 text-sm text-white/90">
          <KeyIcon /> {isAdmin ? "حساب المشرف" : "اشتراكك الحالي"}
        </div>
        {isAdmin ? (
          <p className="mt-3 text-3xl font-extrabold">وصول دائم</p>
        ) : (
          <>
            <p className="mt-3 text-4xl font-extrabold">
              {daysLeft} <span className="text-lg font-bold">يوم متبقٍ</span>
            </p>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-black/25">
              <div className="h-full rounded-full bg-white" style={{ width: `${pct}%` }} />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div>
                <div className="text-white/70">الكود</div>
                <div dir="ltr" className="text-right font-mono font-bold">{sub?.code}</div>
              </div>
              <div>
                <div className="text-white/70">ينتهي في</div>
                <div className="font-bold">{sub?.expiresAt ? fmtDate(sub.expiresAt) : "-"}</div>
              </div>
            </div>
          </>
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white/5 p-4">
          <div className="text-2xl text-rose-500"><HeartIcon filled /></div>
          <div className="mt-2 text-2xl font-extrabold">{favs.length}</div>
          <div className="text-sm text-white/50">في المفضلة</div>
        </div>
        <div className="rounded-2xl bg-white/5 p-4">
          <div className="text-2xl">🎬</div>
          <div className="mt-2 text-2xl font-extrabold">{videos.length}</div>
          <div className="text-sm text-white/50">مقطع متاح</div>
        </div>
      </div>

      {isAdmin && (
        <button
          onClick={goAdmin}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-white py-3.5 font-bold text-black transition active:scale-[0.98]"
        >
          <SettingsIcon /> فتح لوحة التحكم
        </button>
      )}

      <button
        onClick={logout}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-white/15 py-3.5 font-bold text-white/80 transition hover:bg-white/5"
      >
        <LogoutIcon /> تسجيل الخروج
      </button>
    </div>
  );
}
