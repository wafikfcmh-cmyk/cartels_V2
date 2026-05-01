import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import { api, type Cartel, type Quiz } from "../api/client";

function cartelLabel(c: Cartel | string | undefined): string {
  if (!c) return "—";
  return typeof c === "string" ? c : `${c.label} (#${c.number})`;
}

export default function QuizListPage() {
  const nav = useNavigate();
  const [items, setItems] = useState<Quiz[]>([]);
  const [cartels, setCartels] = useState<Cartel[]>([]);
  const [filterCartelId, setFilterCartelId] = useState("");
  const [newCartelId, setNewCartelId] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const [{ data: q }, { data: c }] = await Promise.all([
      api.get<{ items: Quiz[] }>("/api/quizzes", {
        params: filterCartelId ? { cartelId: filterCartelId } : {},
      }),
      api.get<{ items: Cartel[] }>("/api/cartels", { params: { limit: 500 } }),
    ]);
    setItems(q.items);
    setCartels(c.items);
    if (!newCartelId && c.items[0]) setNewCartelId(c.items[0]!._id);
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, [filterCartelId]);

  const createQuiz = async () => {
    if (!newCartelId) {
      await Swal.fire({ icon: "warning", title: "Sélectionnez un cartel" });
      return;
    }
    try {
      const { data } = await api.post<Quiz>("/api/quizzes", {
        cartelId: newCartelId,
        title: { fr: "Nouveau quiz", en: "New quiz", ar: "اختبار جديد" },
        active: true,
        sortOrder: 0,
      });
      nav(`/quizzes/${data._id}`);
    } catch {
      await Swal.fire({ icon: "error", title: "Création impossible" });
    }
  };

  const remove = async (quiz: Quiz) => {
    const r = await Swal.fire({
      title: "Supprimer ce quiz ?",
      text: "Les questions seront supprimées.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Supprimer",
    });
    if (!r.isConfirmed) return;
    try {
      await api.delete(`/api/quizzes/${quiz._id}`);
      await load();
      await Swal.fire({ icon: "success", title: "Supprimé", timer: 900, showConfirmButton: false });
    } catch {
      await Swal.fire({ icon: "error", title: "Suppression impossible" });
    }
  };

  if (loading) {
    return <p className="text-slate-500">Chargement…</p>;
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Quiz</h1>
          <p className="text-slate-600 mt-1">Quizzes par cartel, questions multilingues (FR / EN / AR).</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-sm text-slate-600">
            Filtrer cartel
            <select
              className="ml-2 rounded border px-2 py-1.5 text-sm"
              value={filterCartelId}
              onChange={(e) => setFilterCartelId(e.target.value)}
            >
              <option value="">Tous</option>
              {cartels.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.label} (#{c.number})
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 mb-8 flex flex-wrap items-center gap-3">
        <span className="text-sm font-medium text-slate-700">Nouveau quiz</span>
        <select
          className="rounded border px-3 py-2 text-sm bg-white"
          value={newCartelId}
          onChange={(e) => setNewCartelId(e.target.value)}
        >
          {cartels.map((c) => (
            <option key={c._id} value={c._id}>
              {c.label} (#{c.number})
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => void createQuiz()}
          className="rounded-lg bg-teal-700 text-white px-4 py-2 text-sm font-medium hover:bg-teal-800"
        >
          Créer
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-slate-600">
            <tr>
              <th className="px-4 py-3 font-medium">Titre (FR)</th>
              <th className="px-4 py-3 font-medium">Cartel</th>
              <th className="px-4 py-3 font-medium">Ordre</th>
              <th className="px-4 py-3 font-medium">Actif</th>
              <th className="px-4 py-3 font-medium w-40">Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  Aucun quiz. Créez-en un ou changez le filtre.
                </td>
              </tr>
            ) : (
              items.map((q) => (
                <tr key={q._id} className="border-t border-slate-100 hover:bg-slate-50/80">
                  <td className="px-4 py-3 font-medium text-slate-900">{q.title?.fr || "—"}</td>
                  <td className="px-4 py-3 text-slate-700">{cartelLabel(q.cartelId as Cartel)}</td>
                  <td className="px-4 py-3">{q.sortOrder ?? 0}</td>
                  <td className="px-4 py-3">{q.active ? "Oui" : "Non"}</td>
                  <td className="px-4 py-3 space-x-2">
                    <Link to={`/quizzes/${q._id}`} className="text-teal-700 hover:underline font-medium">
                      Éditer
                    </Link>
                    <button type="button" className="text-red-600 hover:underline" onClick={() => void remove(q)}>
                      Supprimer
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
