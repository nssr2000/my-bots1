import { useState } from "react";
import { useStore } from "../store";
import { KeyIcon, PlayIcon } from "./Icons";

function format(v: string) {
  const clean = v.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 24);
  return clean.match(/.{1,4}/g)?.join("-") ?? "";
}

export default function Gate() {
  const { redeem, toast } = useStore();
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [shake, setShake] = useState(0);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const r = redeem(value);
    if (!r.ok) {
      setError(r.error ?? "خطأ");
      setShake((s) => s + 1);
    }
  };

  return (
    <div className="relative flex min-h-full items-center justify-center overflow-hidden bg-[#07070d] px-5 py-10 text-white">
      <div className="pointer-events-none absolute -top-40 right-[-10%] h-[28rem] w-[28rem] rounded-full bg-fuchsia-600/30 blur-3xl" />
      <div className="pointer-events-none absolute bottom-[-12rem] left-[-10%] h-[30rem] w-[30rem] rounded-full bg-cyan-500/20 blur-3xl" />

      <div className="relative w-full max-w-sm animate-fade-up">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-fuchsia-500 via-rose-500 to-amber-400 text-4xl shadow-2xl shadow-fuchsia-900/50">
            <PlayIcon />
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight">ريلز</h1>
          <p className="mt-2 text-white/60">أدخل كود الاشتراك لتبدأ المشاهدة</p>
        </div>

        <form
          key={shake}
          onSubmit={submit}
          className={`rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur-xl ${shake ? "animate-shake" : ""}`}
        >
          <label className="mb-2 flex items-center gap-2 text-sm text-white/70">
            <KeyIcon /> كود الاشتراك
          </label>
          <input
            dir="ltr"
            value={value}
            onChange={(e) => {
              setValue(format(e.target.value));
              setError("");
            }}
            placeholder="XXXX-XXXX-XXXX"
            autoFocus
            spellCheck={false}
            className="w-full rounded-2xl border border-white/10 bg-black/40 px-4 py-4 text-center font-mono text-xl tracking-[0.2em] outline-none transition placeholder:text-white/20 focus:border-fuchsia-400"
          />
          {error && <p className="mt-3 text-center text-sm text-rose-400">{error}</p>}
          <button className="mt-4 w-full rounded-2xl bg-gradient-to-l from-fuchsia-500 to-rose-500 py-3.5 text-lg font-bold shadow-lg shadow-fuchsia-900/40 transition hover:brightness-110 active:scale-[0.98]">
            تفعيل ودخول
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-white/40">
          ليس لديك كود؟ تواصل مع المشرف للحصول على اشتراك.
          <br />
          المشرف يدخل بكود الإدارة الخاص به.
        </p>
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-black shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
