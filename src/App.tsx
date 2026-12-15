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

function Nav() {
  const { search, compare } = useApp();
  const { pathname } = useLocation();
  const isActive = (m: string[]) => m.some((p) => (p === "/" ? pathname === "/" : pathname === p || pathname.startsWith(p + "/")));
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur md:inset-y-0 md:left-0 md:right-auto md:w-52 md:border-r md:border-t-0 md:pb-0 md:pt-6">
      <div className="mb-6 hidden px-5 md:block">
        <div className="text-base font-bold text-slate-900">深圳置业决策</div>
        <div className="text-xs text-slate-400">片区 × 学区 × 户号</div>
      </div>
      <ul className="flex md:flex-col md:gap-1 md:px-3">
        {TABS.map((t) => {
          const active = isActive(t.match);
          return (
            <li key={t.to} className="flex-1">
              <NavLink
                to={t.to + search}
                className={`relative flex flex-col items-center gap-0.5 py-2 text-[11px] md:flex-row md:gap-3 md:rounded-xl md:px-3 md:py-2.5 md:text-sm ${
                  active ? "font-semibold text-indigo-600 md:bg-indigo-50" : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <span className="text-lg leading-none md:text-base">{t.icon}</span>
                {t.label}
                {t.to === "/compare" && compare.length > 0 && (
                  <span className="absolute right-[calc(50%-22px)] top-1 rounded-full bg-indigo-600 px-1.5 text-[10px] font-bold leading-4 text-white md:static md:ml-auto">
                    {compare.length}
                  </span>
                )}
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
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
      <Nav />
      <main className="mx-auto max-w-5xl px-4 pb-24 pt-1 md:ml-52 md:px-8 md:pb-10 md:pt-6">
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
