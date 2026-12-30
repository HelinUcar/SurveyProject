import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  ArrowRightStartOnRectangleIcon,
  Bars3Icon,
  ChartBarIcon,
  ClipboardDocumentListIcon,
  HomeIcon,
  ListBulletIcon,
  QuestionMarkCircleIcon,
  UsersIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";

import { useAuthStore } from "../auth/auth.store";
import type { UserRole } from "../auth/auth.types";
import Logo from "../components/Logo";

type NavItem = {
  name: string;
  to: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  end?: boolean;
};

type NavGroup = { title?: string; items: NavItem[] };

const NAVIGATION: Record<UserRole, NavGroup[]> = {
  Admin: [
    { items: [{ name: "Genel bakış", to: "/admin", icon: HomeIcon, end: true }] },
    {
      title: "Anket",
      items: [
        { name: "Anketler", to: "/admin/surveys", icon: ClipboardDocumentListIcon },
        { name: "Sonuçlar", to: "/admin/reports", icon: ChartBarIcon },
      ],
    },
    {
      title: "Hazırlık",
      items: [
        { name: "Sorular", to: "/admin/questions", icon: QuestionMarkCircleIcon },
        { name: "Cevap şablonları", to: "/admin/answer-templates", icon: ListBulletIcon },
        { name: "Kullanıcılar", to: "/admin/users", icon: UsersIcon },
      ],
    },
  ],
  User: [
    {
      items: [
        { name: "Genel bakış", to: "/dashboard", icon: HomeIcon },
        { name: "Anketlerim", to: "/surveys", icon: ClipboardDocumentListIcon },
      ],
    },
  ],
};

function SidebarNav({ large, onNavigate }: { large?: boolean; onNavigate?: () => void }) {
  const role = useAuthStore((s) => s.user?.role);
  const groups = role ? NAVIGATION[role] : [];

  return (
    <nav aria-label="Ana menü" className="space-y-6">
      {groups.map((group, i) => (
        <div key={group.title ?? i}>
          {group.title ? <div className="mb-1.5 px-3 text-xs text-muted">{group.title}</div> : null}
          <ul className="space-y-0.5">
            {group.items.map(({ name, to, icon: Icon, end }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    [
                      "flex items-center gap-3 rounded-lg px-3 font-medium transition-colors",
                      large ? "min-h-13 text-lg" : "min-h-10 text-sm",
                      isActive ? "bg-accent-soft text-accent-strong" : "text-ink hover:bg-soft",
                    ].join(" ")
                  }
                >
                  <Icon className={large ? "h-6 w-6" : "h-5 w-5"} />
                  {name}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function Account({ onLogout }: { onLogout: () => void }) {
  const user = useAuthStore((s) => s.user);
  return (
    <div className="flex items-center gap-2 border-t border-line pt-4 pl-3">
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium text-ink">{user?.email}</div>
        <div className="text-xs text-muted">{user?.role === "Admin" ? "Yönetici" : "Kullanıcı"}</div>
      </div>
      <button
        type="button"
        onClick={onLogout}
        aria-label="Çıkış yap"
        title="Çıkış yap"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-soft hover:text-ink"
      >
        <ArrowRightStartOnRectangleIcon className="h-5 w-5" />
      </button>
    </div>
  );
}

const iconButton = "-mr-2 flex h-11 w-11 items-center justify-center rounded-lg text-ink hover:bg-soft";

export default function ShellLayout() {
  const navigate = useNavigate();
  const logout = useAuthStore((s) => s.logout);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDialogElement | null>(null);

  // <dialog>: odak menüde kalır, Esc kapatır
  useEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;
    if (menuOpen && !menu.open) menu.showModal();
    if (!menuOpen && menu.open) menu.close();
  }, [menuOpen]);

  // Ekran genişleyince telefon menüsü açık kalmasın
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 64rem)");
    const close = () => setMenuOpen(false);
    wide.addEventListener("change", close);
    return () => wide.removeEventListener("change", close);
  }, []);

  function onLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="min-h-screen bg-white">
      <aside className="fixed inset-y-0 left-0 hidden w-62 flex-col border-r border-line px-3 py-5 lg:flex">
        <div className="mb-7 px-3">
          <Logo />
        </div>
        <div className="flex-1 overflow-y-auto">
          <SidebarNav />
        </div>
        <Account onLogout={onLogout} />
      </aside>

      <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-line bg-white px-5 lg:hidden">
        <Logo />
        <button type="button" className={iconButton} onClick={() => setMenuOpen(true)} aria-label="Menüyü aç">
          <Bars3Icon className="h-6 w-6" />
        </button>
      </header>

      <dialog
        ref={menuRef}
        aria-label="Menü"
        onClose={() => setMenuOpen(false)}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-white lg:hidden"
      >
        <div className="flex h-full flex-col px-5 pb-5">
          <div className="flex h-16 shrink-0 items-center justify-between">
            <Logo />
            <button type="button" className={iconButton} onClick={() => setMenuOpen(false)} aria-label="Menüyü kapat">
              <XMarkIcon className="h-6 w-6" />
            </button>
          </div>
          <div className="-mx-3 flex-1 overflow-y-auto pt-4">
            <SidebarNav large onNavigate={() => setMenuOpen(false)} />
          </div>
          <div className="-mx-3">
            <Account onLogout={onLogout} />
          </div>
        </div>
      </dialog>

      <main className="px-5 py-8 lg:pl-62">
        <div className="mx-auto max-w-5xl lg:px-10 lg:py-4">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
