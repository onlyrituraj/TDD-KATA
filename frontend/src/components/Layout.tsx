import { CalendarDays, LogOut, Menu, Ticket, X } from "lucide-react";
import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/useAuth";

export function Layout() {
  const { session, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navLink = ({ isActive }: { isActive: boolean }) =>
    `rounded-full px-4 py-2 text-sm font-semibold transition ${
      isActive ? "bg-ink text-white" : "text-slate-600 hover:bg-slate-100"
    }`;

  return (
    <div className="min-h-screen bg-cream text-ink">
      <header className="sticky top-0 z-40 border-b border-black/5 bg-cream/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
          <Link to="/" className="flex items-center gap-2 font-display text-xl font-extrabold">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-coral text-white">
              <Ticket size={19} />
            </span>
            Seatly
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            <NavLink to="/" className={navLink}>Discover</NavLink>
            <NavLink to="/bookings" className={navLink}>My bookings</NavLink>
            {session?.user.role === "admin" && (
              <NavLink to="/admin" className={navLink}>Manage events</NavLink>
            )}
          </nav>
          <div className="hidden items-center gap-3 md:flex">
            <div className="text-right">
              <p className="text-sm font-bold">{session?.user.name}</p>
              <p className="text-xs capitalize text-slate-500">{session?.user.role}</p>
            </div>
            <button
              type="button"
              onClick={logout}
              className="grid h-10 w-10 place-items-center rounded-full border border-slate-200 bg-white text-slate-500 hover:text-coral"
              aria-label="Log out"
            >
              <LogOut size={17} />
            </button>
          </div>
          <button
            type="button"
            className="md:hidden"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label="Toggle navigation"
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>
        {menuOpen && (
          <nav className="border-t border-slate-200 px-5 py-4 md:hidden">
            <div className="flex flex-col gap-2">
              <NavLink to="/" onClick={() => setMenuOpen(false)}>Discover</NavLink>
              <NavLink to="/bookings" onClick={() => setMenuOpen(false)}>My bookings</NavLink>
              {session?.user.role === "admin" && (
                <NavLink to="/admin" onClick={() => setMenuOpen(false)}>Manage events</NavLink>
              )}
              <button type="button" onClick={logout} className="mt-2 text-left text-coral">
                Log out
              </button>
            </div>
          </nav>
        )}
      </header>
      <main>
        <Outlet />
      </main>
      <footer className="mt-20 border-t border-black/5 px-5 py-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <span className="flex items-center gap-2 font-semibold text-ink">
            <CalendarDays size={16} /> Seatly Ticketing
          </span>
          <span>Made for memorable moments.</span>
        </div>
      </footer>
    </div>
  );
}
