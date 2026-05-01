import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";

type Stats = {
  speciesTotal: number;
  cartelsTotal: number;
  speciesUnassigned: number;
  cartelsActive: number;
  cartelsInactive: number;
  speciesActive: number;
  speciesInactive: number;
  quizzesTotal?: number;
};

export default function DashboardPage() {
  const [s, setS] = useState<Stats | null>(null);
  useEffect(() => {
    void api.get<Stats>("/api/stats/dashboard").then((r) => setS(r.data));
  }, []);

  const cards = s
    ? [
        { label: "Espèces", value: s.speciesTotal, sub: `${s.speciesActive} actives` },
        { label: "Cartels", value: s.cartelsTotal, sub: `${s.cartelsActive} actifs` },
        { label: "Quiz", value: s.quizzesTotal ?? 0, sub: "jeux configurés" },
        { label: "Espèces non affectées", value: s.speciesUnassigned, sub: "hors cartels" },
        { label: "Cartels inactifs", value: s.cartelsInactive, sub: "bornes désactivées" },
      ]
    : [];

  return (
    <div>
      <h1 className="text-2xl font-semibold text-slate-900 mb-2">Tableau de bord</h1>
      <p className="text-slate-600 mb-8">Vue d’ensemble du contenu muséal.</p>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        {cards.map((c) => (
          <div key={c.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="text-sm text-slate-500">{c.label}</div>
            <div className="text-3xl font-bold text-teal-800 mt-1">{c.value}</div>
            <div className="text-xs text-slate-400 mt-1">{c.sub}</div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        <Link
          to="/species"
          className="rounded-lg bg-teal-700 text-white px-4 py-2 text-sm font-medium hover:bg-teal-800"
        >
          Gérer les espèces
        </Link>
        <Link
          to="/cartels"
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50"
        >
          Gérer les cartels
        </Link>
        <Link
          to="/quizzes"
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50"
        >
          Gérer les quiz
        </Link>
        <a
          href="/docs"
          target="_blank"
          rel="noreferrer"
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50"
        >
          Documentation API (Swagger)
        </a>
      </div>
    </div>
  );
}
