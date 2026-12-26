import { useState } from "react";
import Account from "./components/Account";
import Admin from "./components/Admin";
import Favorites from "./components/Favorites";
import Gate from "./components/Gate";
import { HeartIcon, HomeIcon, UserIcon } from "./components/Icons";
import Reels from "./components/Reels";
import { StoreProvider, useStore } from "./store";

type Tab = "reels" | "favs" | "account" | "admin";

function Shell() {
  const { session, videos, isAdmin, toast } = useStore();
  const [rawTab, setTab] = useState<Tab>("reels");
  const tab: Tab = rawTab === "admin" && !isAdmin ? "reels" : rawTab;

  if (!session) return <Gate />;

  if (tab === "admin" && isAdmin) {
    return (
      <div className="h-full overflow-y-auto">
        <Admin onBack={() => setTab("reels")} />
      </div>
    );
  }

  const items: { k: Tab; l: string; i: React.ReactNode }[] = [
    { k: "reels", l: "ريلز", i: <HomeIcon /> },
    { k: "favs", l: "المفضلة", i: <HeartIcon /> },
    { k: "account", l: "حسابي", i: <UserIcon /> },
  ];

  return (
    <div className="flex h-full justify-center bg-[#020204]">
      <div className="relative h-full w-full max-w-[460px] overflow-hidden bg-black shadow-2xl shadow-fuchsia-950/30 md:border-x md:border-white/10">
        <div className="h-full">
          {tab === "reels" && <Reels videos={videos} showFilters />}
          {tab === "favs" && <Favorites />}
          {tab === "account" && <Account goAdmin={() => setTab("admin")} />}
        </div>

        <nav className="absolute inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-white/10 bg-black/70 px-2 pt-2 pb-3 backdrop-blur-xl">
          {items.map((it) => (
            <button
              key={it.k}
              onClick={() => setTab(it.k)}
              className={`flex w-20 flex-col items-center gap-0.5 rounded-xl py-1 text-xl transition ${
                tab === it.k ? "text-white" : "text-white/40"
              }`}
            >
              {it.i}
              <span className="text-[11px] font-medium">{it.l}</span>
            </button>
          ))}
          {isAdmin && (
            <button
              onClick={() => setTab("admin")}
              className="flex w-20 flex-col items-center gap-0.5 rounded-xl py-1 text-xl text-amber-300 transition"
            >
              <span>⚙️</span>
              <span className="text-[11px] font-medium">الإدارة</span>
            </button>
          )}
        </nav>

        {toast && (
          <div className="absolute bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-white px-5 py-2.5 text-sm font-medium whitespace-nowrap text-black shadow-xl">
            {toast}
          </div>
        )}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}
