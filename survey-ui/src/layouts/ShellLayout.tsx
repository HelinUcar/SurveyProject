import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  HomeIcon,
  UsersIcon,
  FolderIcon,
  ChartPieIcon,
  XMarkIcon,
  Bars3Icon,
} from "@heroicons/react/24/outline";

import { useAuthStore } from "../auth/auth.store";

type Role = "Admin" | "User";

type NavItem = {
  name: string;
  to: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  roles?: Array<"Admin" | "User">;
};

function classNames(...classes: Array<string | false | undefined>) {
  return classes.filter(Boolean).join(" ");
}

const navigation: NavItem[] = [
  { name: "Anasayfa", to: "/", icon: HomeIcon, roles: ["User"] },
  { name: "Anketler", to: "/surveys", icon: FolderIcon, roles: ["User"] },
  { name: "Anasayfa", to: "/admin", icon: HomeIcon, roles: ["Admin"] },
  { name: "Kullanıcılar", to: "/admin/users", icon: UsersIcon, roles: ["Admin"] },
  { name:"Cevap Şablonları",to:"/admin/answer-templates",icon:ChartPieIcon,roles:["Admin"] },
  { name: "Sorular", to: "/admin/questions", icon: FolderIcon, roles: ["Admin"] },
  { name: "Anketler", to: "/admin/surveys", icon: FolderIcon, roles: ["Admin"] },
  { name: "Anket Sonuçları", to: "/admin/reports", icon: ChartPieIcon, roles: ["Admin"] },
];

function AppLogo() {
  // istersen burada gerçek logo svg'ni bırakabilirsin (1 tane olması sorun değil)
  return (
    <span className="text-indigo-600">
      <img
        alt="SurveyFlow"
        src="/src/assets/logo/logo.png"
        className="mx-auto h-10 w-auto"
      />
    </span>
  );
}

function SidebarNav({
  onNavigate,
}: {
  onNavigate?: () => void;
  showTeams?: boolean;
}) {
  const { user } = useAuthStore();

  const visibleNav = navigation.filter((item) => {
    if (!item.roles) return true;
    return user?.role ? item.roles.includes(user.role as Role) : false;
  });

  return (
    <nav className="px-3 py-4">
      <ul className="space-y-1">
        {visibleNav.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.name}>
              <NavLink
                to={item.to}
                end={item.to === "/"}
                onClick={onNavigate}
                className={({ isActive }) =>
                  classNames(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium",
                    isActive
                      ? "bg-indigo-50 text-indigo-700"
                      : "text-gray-700 hover:bg-gray-50"
                  )
                }
              >
                <Icon className="h-5 w-5 text-gray-400" />
                {item.name}
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export default function ShellLayout() {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement | null>(null);

  // ESC ile kapat
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setSidebarOpen(false);
        setSidebarOpen(false);
      }
    }
    if (sidebarOpen) window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sidebarOpen]);

  useEffect(() => {
    function onMouseDown(e: MouseEvent) {
      if (!profileOpen) return;
      const el = profileRef.current;
      if (!el) return;
      if (!el.contains(e.target as Node)) setProfileOpen(false);
    }

    window.addEventListener("mousedown", onMouseDown);
    return () => window.removeEventListener("mousedown", onMouseDown);
  }, [profileOpen]);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile overlay + drawer */}
      <div
        className={classNames(
          "fixed inset-0 z-40 md:hidden",
          sidebarOpen ? "block" : "hidden"
        )}
        aria-hidden={!sidebarOpen}
      >
        {/* overlay */}
        <div
          className="absolute inset-0 bg-gray-900/50"
          onClick={() => setSidebarOpen(false)}
        />

        {/* drawer */}
        <div className="absolute inset-y-0 left-0 w-80 max-w-[85vw] bg-white shadow-xl">
          {/* ✅ Header: LOGO + SurveyFlow (buraya taşıdık) + X */}
          <div className="relative flex h-16 items-center gap-2 px-6">
            <AppLogo />
            <span className="font-semibold text-gray-900">SurveyFlow</span>

            <button
              type="button"
              className="absolute right-4 top-4 rounded-lg p-2 text-gray-600 hover:bg-gray-50"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>

          <div className="h-[calc(96%-6rem)] overflow-y-auto pb-6">
            <SidebarNav onNavigate={() => setSidebarOpen(false)} showTeams />
          </div>

          <div className=" p-4">
            <button
              type="button"
              className="w-full rounded-lg border border-gray-100 bg-white px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
              onClick={() => {
                logout();
                setSidebarOpen(false);
                navigate("/login", { replace: true });
              }}
            >
              Çıkış
            </button>
          </div>
        </div>
      </div>

      {/* Desktop sidebar */}
      <div className="fixed inset-y-0 left-0 hidden w-64 border-r border-gray-100 bg-white md:block">
        <div className="flex h-16 items-center gap-2 px-6">
          <AppLogo />
          <span className="font-semibold text-gray-900">SurveyFlow</span>
        </div>

        <SidebarNav />

        <div className="absolute bottom-0 w-full p-4">
          <button
            type="button"
            className="w-full rounded-lg border border-gray-100 bg-white px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
            onClick={() => {
              logout();
              navigate("/login", { replace: true });
            }}
          >
            Çıkış
          </button>
        </div>
      </div>

      {/* Main area */}
      <div className="md:pl-64">
        {/* Top bar (search + notification yok) */}
        <header className="sticky top-0 z-10 border-b border-gray-100 bg-white">
          <div className="flex h-16 items-center justify-between px-4">
            {/* Mobile hamburger */}
            <button
              type="button"
              className="rounded-lg p-2 text-gray-600 hover:bg-gray-50 md:hidden"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
            >
              <Bars3Icon className="h-6 w-6" />
            </button>

            {/* Right profile */}
            <div className="ml-auto flex items-center">
              <div className="relative" ref={profileRef}>
                <button
                  type="button"
                  className="flex items-center gap-3 rounded-lg p-1.5 hover:bg-gray-50"
                  onClick={() => setProfileOpen((v) => !v)}
                  aria-haspopup="menu"
                  aria-expanded={profileOpen}
                >
                  <div className="hidden md:block text-left">
                    <div className="text-sm font-medium text-gray-900">
                      {user?.email ?? "User"}
                    </div>
                  </div>

                  {/* küçük ok */}
                  <svg
                    viewBox="0 0 24 24"
                    className="hidden h-4 w-4 text-gray-400 md:block"
                    fill="none"
                  >
                    <path
                      d="M7 10l5 5 5-5"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>

                {/* Dropdown */}
                {profileOpen && (
                  <div
                    className="absolute right-0 mt-2 w-64 overflow-hidden rounded-xl bg-white shadow-lg"
                    role="menu"
                  >
                    <div className="px-4 py-3">
                      <div className="text-sm font-medium text-gray-900">
                        {user?.email ?? "—"}
                      </div>
                      <div className="mt-0.5 text-xs text-gray-500">
                        Rol: {user?.role ?? "—"}
                      </div>
                    </div>

                    <div className="border-t border-gray-100" />

                    <button
                      type="button"
                      className="w-full px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-gray-50"
                      onClick={() => {
                        setProfileOpen(false);
                        logout();
                        navigate("/login", { replace: true });
                      }}
                      role="menuitem"
                    >
                      Çıkış
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="px-4 py-6">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
