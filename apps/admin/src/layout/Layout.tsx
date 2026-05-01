import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

const nav = [
  { to: "/", label: "Tableau de bord", end: true },
  { to: "/species", label: "Espèces" },
  { to: "/cartels", label: "Cartels" },
  { to: "/quizzes", label: "Quiz" },
  { to: "/backup", label: "Sauvegarde" },
];

export default function Layout() {
  const { user, logout } = useAuth();
  return (
    <div className="min-h-screen flex">
      <aside className="w-60 shrink-0 bg-slate-900 text-white flex flex-col">
        <div className="p-4 border-b border-slate-700">
          <div className="text-xs uppercase tracking-widest text-slate-400">Musée FCMH</div>
          <div className="font-semibold text-lg">Cartels</div>
        </div>
        <nav className="flex-1 p-2 space-y-1">
          {nav.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                `block rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isActive ? "bg-slate-700 text-white" : "text-slate-300 hover:bg-slate-800"
                }`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="p-3 border-t border-slate-700 text-xs text-slate-400 truncate">{user?.email}</div>
        <button
          type="button"
          onClick={() => void logout()}
          className="m-2 rounded-lg bg-slate-800 py-2 text-sm hover:bg-slate-700"
        >
          Déconnexion
        </button>
      </aside>
      <main className="flex-1 overflow-auto">
        <div className="max-w-6xl mx-auto p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
