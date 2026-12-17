import { NavLink, Route, Routes, useLocation } from "react-router";
import { useEffect } from "react";
import { AppStateProvider, useApp } from "./state/AppState";
import Home from "./pages/Home";
import Listings from "./pages/Listings";
import CommunityDetail from "./pages/CommunityDetail";
import { ZoneDetail, Zones } from "./pages/Zones";
import { SchoolDetail, Schools } from "./pages/Schools";
import Compare from "./pages/Compare";
import Glossary from "./pages/Glossary";

const TABS = [
  { to: "/", label: "推荐", icon: "🏠", match: ["/", "/glossary"] },
  { to: "/listings", label: "房源", icon: "🏘️", match: ["/listings", "/community"] },
  { to: "/zones", label: "片区", icon: "🗺️", match: ["/zones", "/zone"] },
  { to: "/schools", label: "学区", icon: "🎓", match: ["/schools", "/school"] },
  { to: "/compare", label: "对比", icon: "⚖️", match: ["/compare"] },
];

function useNavItems() {
  const { search, compare } = useApp();
  const { pathname } = useLocation();
  const isActive = (m: string[]) => m.some((p) => (p === "/" ? pathname === "/" : pathname === p || pathname.startsWith(p + "/")));
  return { search, compare, items: TABS.map((t) => ({ ...t, active: isActive(t.match) })) };
}

/** 手机：底部标签栏 */
function MobileNav() {
  const { search, compare, items } = useNavItems();
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 backdrop-blur lg:hidden">
      <ul className="flex">
        {items.map((t) => (
          <li key={t.to} className="flex-1">
            <NavLink to={t.to + search} className={`relative flex flex-col items-center gap-0.5 py-2 text-[11px] ${t.active ? "font-semibold text-ink" : "text-ink-3"}`}>
              <span className={`text-lg leading-none ${t.active ? "" : "opacity-60 grayscale"}`}>{t.icon}</span>
              {t.label}
              {t.active && <span className="absolute top-0 h-0.5 w-6 rounded-full bg-coral" />}
              {t.to === "/compare" && compare.length > 0 && (
                <span className="absolute right-[calc(50%-22px)] top-1 rounded-full bg-coral px-1.5 text-[10px] font-bold leading-4 text-white">{compare.length}</span>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** 电脑：cavno 式顶部导航 */
function DesktopNav() {
  const { search, compare, items } = useNavItems();
  return (
    <header className="sticky top-0 z-30 hidden border-b border-line bg-paper/90 backdrop-blur lg:block">
      <div className="mx-auto flex h-[68px] max-w-[1320px] items-center gap-10 px-10">
        <NavLink to={"/" + search} className="font-serif text-[22px] font-semibold tracking-tight text-ink">
          深圳置业决策<span className="text-coral">.</span>
        </NavLink>
        <ul className="ml-auto flex items-center gap-7 text-[15px]">
          {items.filter((t) => t.to !== "/compare").map((t) => (
            <li key={t.to}>
              <NavLink to={t.to + search} className={`relative py-1 ${t.active ? "font-semibold text-ink" : "text-ink-2 hover:text-ink"}`}>
                {t.label}
                {t.active && <span className="absolute -bottom-[23px] left-0 right-0 h-0.5 bg-coral" />}
              </NavLink>
            </li>
          ))}
          <li>
            <NavLink to={"/glossary" + search} className="text-ink-2 hover:text-ink">看房百科</NavLink>
          </li>
        </ul>
        <NavLink
          to={"/compare" + search}
          className={`flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition ${
            items.find((t) => t.to === "/compare")!.active ? "border-ink bg-ink text-paper" : "border-line-2 bg-card text-ink hover:border-ink-3"
          }`}
        >
          对比篮
          <span className={`min-w-5 rounded-full px-1.5 text-center text-xs font-semibold leading-5 ${compare.length ? "bg-coral text-white" : "bg-panel text-ink-3"}`}>{compare.length}</span>
        </NavLink>
      </div>
    </header>
  );
}

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <AppStateProvider>
      <ScrollTop />
      <DesktopNav />
      <MobileNav />
      <main className="mx-auto max-w-5xl px-4 pb-24 pt-1 lg:max-w-[1320px] lg:px-10 lg:pb-20 lg:pt-12">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/listings" element={<Listings />} />
          <Route path="/community/:id" element={<CommunityDetail />} />
          <Route path="/zones" element={<Zones />} />
          <Route path="/zone/:id" element={<ZoneDetail />} />
          <Route path="/schools" element={<Schools />} />
          <Route path="/school/:id" element={<SchoolDetail />} />
          <Route path="/compare" element={<Compare />} />
          <Route path="/glossary" element={<Glossary />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
    </AppStateProvider>
  );
}
