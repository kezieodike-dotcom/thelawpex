import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { LogOut, Menu, X } from 'lucide-react';
import { LogoMark } from './LogoMark';
import { pathForTab } from '../routes';

interface NavbarProps {
  activeTab: string;
  isLoggedIn: boolean;
  onLogout: () => void;
}

const PRIMARY_NAV = [
  { id: 'case-law', label: 'Case Laws' },
  { id: 'areas-of-law', label: 'Forms' },
  { id: 'court-rules', label: 'Rules' },
  { id: 'laws', label: 'Laws' },
  { id: 'appeals', label: 'Appeals' },
  { id: 'affidavits', label: 'Samples' },
  { id: 'practicals', label: 'Procedures' },
  { id: 'learn-litigation-ai', label: 'Learn AI' },
];

const MOBILE_NAV = [
  { id: 'case-law', label: 'Case Laws' },
  { id: 'areas-of-law', label: 'Forms and Precedents' },
  { id: 'court-rules', label: 'Rules' },
  { id: 'laws', label: 'Nigerian Laws' },
  { id: 'appeals', label: 'Appeals' },
  { id: 'affidavits', label: 'Sample Agreements and Affidavits' },
  { id: 'practicals', label: 'Courtroom Procedures' },
  { id: 'learn-litigation-ai', label: 'Learn Litigation with AI' },
];

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  isLoggedIn,
  onLogout,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const drawer = useRef<HTMLDialogElement>(null);
  const closeDrawer = () => drawer.current?.close();

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const desktop = window.matchMedia('(min-width: 64rem)');
    const closeOnDesktop = () => { if (desktop.matches) closeDrawer(); };
    desktop.addEventListener('change', closeOnDesktop);
    window.addEventListener('popstate', closeDrawer);
    return () => {
      desktop.removeEventListener('change', closeOnDesktop);
      window.removeEventListener('popstate', closeDrawer);
    };
  }, [mobileMenuOpen]);

  return (
    <header className="sticky top-0 z-40 bg-white/88 text-neutral-950 shadow-[0_1px_0_rgba(255,255,255,0.9)_inset,0_18px_48px_-42px_rgba(180,126,18,0.38)] backdrop-blur-2xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link to="/" aria-label="LAWPEX home" className="lawpex-focus-ring flex items-center gap-3 rounded-xl">
          <LogoMark className="h-10 w-10 rounded-lg" />
          <span className="leading-none">
            <span className="block text-xl font-black tracking-tight">LAWPEX</span>
            <span className="hidden text-[10px] font-bold uppercase tracking-[0.16em] text-amber-800 sm:block">
              Litigation workspace
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-0.5 lg:flex">
          {PRIMARY_NAV.map((item) => (
            <Link
              key={item.id}
              to={pathForTab(item.id)}
              className={`lawpex-focus-ring rounded-xl px-2.5 py-2 text-[11px] font-extrabold xl:px-3 xl:text-xs ${
                activeTab === item.id
                  ? 'bg-[#facc15] text-[#181411] shadow-[inset_0_1px_0_rgba(255,255,255,0.38)]'
                  : 'text-neutral-700 hover:-translate-y-0.5 hover:bg-yellow-50 hover:text-neutral-950'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <div id="navbar-page-action" className="empty:hidden" />
          {isLoggedIn ? (
            <button
              aria-label="Sign out"
              onClick={onLogout}
              className="lawpex-focus-ring inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-white/82 px-3 py-2 text-xs font-black text-neutral-800 hover:-translate-y-0.5 hover:border-amber-400 hover:bg-white"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          ) : (
            <Link
              to="/sign-in"
              className="lawpex-focus-ring inline-flex items-center whitespace-nowrap rounded-full bg-[#facc15] px-3 py-2 text-xs font-black text-[#181411] shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] hover:-translate-y-0.5 hover:bg-[#fde047]"
            >
              Get started
            </Link>
          )}

          {!isLoggedIn && (
            <Link
              to="/register"
              className="lawpex-focus-ring hidden rounded-full border border-amber-300 bg-white/86 px-3 py-2 text-xs font-black text-neutral-800 hover:-translate-y-0.5 hover:border-amber-500 hover:bg-yellow-50 sm:inline-flex"
            >
              Register
            </Link>
          )}

          <button
            onClick={() => {
              drawer.current?.showModal();
              setMobileMenuOpen(true);
            }}
            aria-label="Toggle navigation"
            aria-haspopup="dialog"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation"
            className="lawpex-focus-ring grid size-11 place-items-center rounded-lg text-neutral-800 hover:bg-neutral-100 lg:hidden"
          >
            <Menu className="size-5" />
          </button>
        </div>
      </div>

      <dialog
        id="mobile-navigation"
        aria-labelledby="mobile-menu-title"
        ref={drawer}
        onClose={() => setMobileMenuOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeDrawer();
        }}
        className="lawpex-drawer fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-[min(86vw,22rem)] max-w-none bg-[#fffdf6] p-0 text-neutral-950 backdrop:bg-black/45"
      >
        <div className="flex min-h-full flex-col px-5 pt-3 pb-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 id="mobile-menu-title" className="text-xl font-bold">Menu</h2>
            <button onClick={closeDrawer} aria-label="Close navigation" className="lawpex-focus-ring grid size-11 place-items-center rounded-lg hover:bg-neutral-100">
              <X className="size-5" />
            </button>
          </div>
          <nav aria-label="Mobile navigation" className="grid">
            {MOBILE_NAV.map((item) => (
              <Link
                key={item.id}
                to={pathForTab(item.id)}
                onClick={closeDrawer}
                aria-current={activeTab === item.id ? 'page' : undefined}
                className="lawpex-focus-ring rounded-lg px-3 py-3 text-base font-medium hover:bg-neutral-100 aria-[current=page]:bg-amber-100 aria-[current=page]:font-bold"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          {!isLoggedIn && (
            <div className="mt-5 flex items-center gap-5 px-3">
              <Link to="/sign-in" onClick={closeDrawer} className="lawpex-focus-ring rounded-lg bg-[#facc15] px-5 py-2.5 font-bold">Sign in</Link>
              <Link to="/register" onClick={closeDrawer} className="lawpex-focus-ring py-2.5 font-semibold">Register</Link>
            </div>
          )}
        </div>
      </dialog>
    </header>
  );
};
