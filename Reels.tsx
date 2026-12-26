import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Video } from "../lib/db";
import { useStore } from "../store";
import { CloseIcon, HeartIcon, MuteIcon, PlayIcon, VolumeIcon } from "./Icons";

interface ItemProps {
  video: Video;
  active: boolean;
  near: boolean;
  muted: boolean;
  setMuted: (m: boolean) => void;
  liked: boolean;
  onLike: (forceOn?: boolean) => void;
  bottomPad: string;
}

function ReelItem({ video, active, near, muted, setMuted, liked, onLike, bottomPad }: ItemProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [pop, setPop] = useState(0);
  const lastTap = useRef(0);
  const tapTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (ref.current) ref.current.muted = muted;
  }, [muted]);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (active) {
      v.muted = muted;
      v.play().catch(() => {
        v.muted = true;
        setMuted(true);
        v.play().catch(() => undefined);
      });
    } else {
      v.pause();
      v.currentTime = 0;
      setPaused(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, near]);

  const onTap = () => {
    const t = Date.now();
    if (t - lastTap.current < 300) {
      window.clearTimeout(tapTimer.current);
      lastTap.current = 0;
      onLike(true);
      setPop((p) => p + 1);
      return;
    }
    lastTap.current = t;
    tapTimer.current = window.setTimeout(() => {
      const v = ref.current;
      if (!v) return;
      if (v.paused) v.play().catch(() => undefined);
      else v.pause();
    }, 260);
  };

  return (
    <section className="relative h-full w-full shrink-0 snap-start snap-always overflow-hidden bg-black">
      {near && (
        <video
          ref={ref}
          src={video.src}
          loop
          playsInline
          preload={active ? "auto" : "metadata"}
          className="h-full w-full object-cover"
          onPlay={() => setPaused(false)}
          onPause={() => active && setPaused(true)}
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            if (bar.current && v.duration) bar.current.style.width = `${(v.currentTime / v.duration) * 100}%`;
          }}
        />
      )}

      {/* منطقة اللمس */}
      <button aria-label="تشغيل/إيقاف" onClick={onTap} className="absolute inset-0 h-full w-full cursor-pointer" />

      {paused && active && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-black/40 text-4xl text-white backdrop-blur">
            <PlayIcon />
          </div>
        </div>
      )}

      {pop > 0 && (
        <div key={pop} className="pointer-events-none absolute inset-0 flex items-center justify-center text-8xl text-rose-500 animate-pop">
          <HeartIcon filled />
        </div>
      )}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/50 to-transparent" />

      {/* الأزرار الجانبية */}
      <div className={`absolute left-3 flex flex-col items-center gap-5 text-white ${bottomPad}`}>
        <button
          onClick={() => onLike()}
          className="flex flex-col items-center gap-1 transition active:scale-90"
          aria-label="مفضلة"
        >
          <span
            className={`flex h-12 w-12 items-center justify-center rounded-full bg-black/35 text-2xl backdrop-blur ${
              liked ? "text-rose-500" : "text-white"
            }`}
          >
            <HeartIcon filled={liked} />
          </span>
          <span className="text-xs font-medium drop-shadow">{liked ? "في المفضلة" : "المفضلة"}</span>
        </button>
        <button
          onClick={() => setMuted(!muted)}
          className="flex flex-col items-center gap-1 transition active:scale-90"
          aria-label="الصوت"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-black/35 text-2xl backdrop-blur">
            {muted ? <MuteIcon /> : <VolumeIcon />}
          </span>
          <span className="text-xs font-medium drop-shadow">{muted ? "صامت" : "الصوت"}</span>
        </button>
      </div>

      {/* المعلومات */}
      <div className={`pointer-events-none absolute right-4 left-20 text-white ${bottomPad}`}>
        <div className="mb-2 flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-fuchsia-500 to-amber-400 text-sm font-bold">
            {video.author.slice(0, 1)}
          </span>
          <span className="font-bold drop-shadow">@{video.author}</span>
          <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs backdrop-blur">{video.category}</span>
        </div>
        <p className="text-[15px] leading-relaxed font-medium drop-shadow">{video.title}</p>
      </div>

      <div className="absolute inset-x-0 bottom-0 h-[3px] bg-white/20">
        <div ref={bar} className="h-full w-0 bg-white" />
      </div>
    </section>
  );
}

interface Props {
  videos: Video[];
  startId?: string;
  showFilters?: boolean;
  onClose?: () => void;
}

export default function Reels({ videos, startId, showFilters, onClose }: Props) {
  const { favs, toggleFav } = useStore();
  const [cat, setCat] = useState("الكل");
  const [muted, setMuted] = useState(false);
  const [active, setActive] = useState(0);
  const box = useRef<HTMLDivElement>(null);

  const cats = useMemo(() => ["الكل", ...Array.from(new Set(videos.map((v) => v.category)))], [videos]);
  const list = useMemo(() => (cat === "الكل" ? videos : videos.filter((v) => v.category === cat)), [videos, cat]);

  useEffect(() => {
    if (startId && box.current) {
      const i = Math.max(0, list.findIndex((v) => v.id === startId));
      box.current.scrollTo({ top: i * box.current.clientHeight });
      setActive(i);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onScroll = useCallback(() => {
    const el = box.current;
    if (!el) return;
    const i = Math.round(el.scrollTop / el.clientHeight);
    setActive((p) => (p === i ? p : i));
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = box.current;
      if (!el) return;
      if (e.key === "ArrowDown") el.scrollBy({ top: el.clientHeight, behavior: "smooth" });
      if (e.key === "ArrowUp") el.scrollBy({ top: -el.clientHeight, behavior: "smooth" });
      if (e.key === "Escape" && onClose) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const pickCat = (c: string) => {
    setCat(c);
    setActive(0);
    box.current?.scrollTo({ top: 0 });
  };

  const bottomPad = onClose ? "bottom-6" : "bottom-24";

  return (
    <div className="relative h-full w-full bg-black">
      <div ref={box} onScroll={onScroll} className="no-scrollbar h-full w-full snap-y snap-mandatory overflow-y-scroll">
        {list.map((v, i) => (
          <ReelItem
            key={v.id}
            video={v}
            active={i === active}
            near={Math.abs(i - active) <= 1}
            muted={muted}
            setMuted={setMuted}
            liked={favs.includes(v.id)}
            onLike={(force) => {
              if (force && favs.includes(v.id)) return;
              toggleFav(v.id);
            }}
            bottomPad={bottomPad}
          />
        ))}
        {list.length === 0 && (
          <div className="flex h-full items-center justify-center text-white/60">لا توجد مقاطع بعد</div>
        )}
      </div>

      {showFilters && (
        <div className="no-scrollbar absolute inset-x-0 top-0 z-10 flex gap-2 overflow-x-auto px-4 pt-4 pb-2">
          {cats.map((c) => (
            <button
              key={c}
              onClick={() => pickCat(c)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium backdrop-blur transition ${
                c === cat ? "bg-white text-black" : "bg-black/35 text-white"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      )}

      {onClose && (
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/40 text-xl text-white backdrop-blur"
          aria-label="إغلاق"
        >
          <CloseIcon />
        </button>
      )}
    </div>
  );
}
