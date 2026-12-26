import { useMemo, useState } from "react";
import { useStore } from "../store";
import { HeartIcon, PlayIcon } from "./Icons";
import Reels from "./Reels";

export default function Favorites() {
  const { videos, favs, toggleFav } = useStore();
  const [open, setOpen] = useState<string | null>(null);

  const list = useMemo(
    () => favs.map((id) => videos.find((v) => v.id === id)).filter((v): v is NonNullable<typeof v> => !!v),
    [favs, videos],
  );

  return (
    <div className="no-scrollbar h-full overflow-y-auto bg-[#07070d] px-4 pt-6 pb-28 text-white">
      <h2 className="mb-1 text-2xl font-extrabold">المفضلة</h2>
      <p className="mb-5 text-sm text-white/50">{list.length} مقطع محفوظ</p>

      {list.length === 0 ? (
        <div className="mt-24 text-center text-white/50">
          <div className="mb-4 text-6xl text-white/20">
            <HeartIcon className="mx-auto" />
          </div>
          <p className="font-medium text-white/70">لا توجد مقاطع في المفضلة</p>
          <p className="mt-1 text-sm">اضغط على القلب أو انقر مرتين على أي مقطع لحفظه هنا</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {list.map((v) => (
            <div key={v.id} className="group relative aspect-[9/16] overflow-hidden rounded-2xl bg-white/5">
              <video
                src={`${v.src}#t=0.5`}
                preload="metadata"
                muted
                playsInline
                className="h-full w-full object-cover"
              />
              <button onClick={() => setOpen(v.id)} className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent">
                <span className="absolute inset-0 flex items-center justify-center text-3xl text-white/0 transition group-hover:text-white/90">
                  <PlayIcon />
                </span>
                <span className="absolute right-3 bottom-3 left-3 text-right text-sm leading-snug font-medium">{v.title}</span>
              </button>
              <button
                onClick={() => toggleFav(v.id)}
                className="absolute top-2 left-2 flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-lg text-rose-500 backdrop-blur"
                aria-label="إزالة من المفضلة"
              >
                <HeartIcon filled />
              </button>
            </div>
          ))}
        </div>
      )}

      {open && (
        <div className="absolute inset-0 z-40">
          <Reels videos={list} startId={open} onClose={() => setOpen(null)} />
        </div>
      )}
    </div>
  );
}
