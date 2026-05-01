import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Swal from "sweetalert2";
import { api, type Species } from "../api/client";

export default function SpeciesListPage() {
  const [items, setItems] = useState<Species[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data } = await api.get<{ items: Species[] }>("/api/species", { params: { q, limit: 100 } });
    setItems(data.items);
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const search = (e: React.FormEvent) => {
    e.preventDefault();
    void load();
  };

  const remove = async (s: Species) => {
    const r = await Swal.fire({
      title: "Supprimer cette espèce ?",
      text: s.commonName?.fr ?? s.scientificName,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#0f766e",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Supprimer",
      cancelButtonText: "Annuler",
    });
    if (!r.isConfirmed) return;
    await api.delete(`/api/species/${s._id}`);
    await Swal.fire({ icon: "success", title: "Supprimé", timer: 1500, showConfirmButton: false });
    void load();
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl font-semibold">Espèces</h1>
        <Link
          to="/species/new"
          className="rounded-lg bg-teal-700 text-white px-4 py-2 text-sm font-medium hover:bg-teal-800"
        >
          Nouvelle espèce
        </Link>
      </div>
      <form onSubmit={search} className="flex gap-2 mb-6">
        <input
          className="rounded-lg border border-slate-300 px-3 py-2 flex-1 max-w-md"
          placeholder="Recherche…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <button type="submit" className="rounded-lg border border-slate-300 px-4 py-2 text-sm hover:bg-slate-50">
          Filtrer
        </button>
      </form>
      {loading ? (
        <p className="text-slate-500">Chargement…</p>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-600">
              <tr>
                <th className="p-3">Nom (FR)</th>
                <th className="p-3">Scientifique</th>
                <th className="p-3">Statut</th>
                <th className="p-3 w-40" />
              </tr>
            </thead>
            <tbody>
              {items.map((s) => (
                <tr key={s._id} className="border-t border-slate-100">
                  <td className="p-3 font-medium">{s.commonName?.fr || "—"}</td>
                  <td className="p-3 text-slate-600 italic">{s.scientificName}</td>
                  <td className="p-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs ${
                        s.active ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {s.active ? "actif" : "inactif"}
                    </span>
                  </td>
                  <td className="p-3 text-right space-x-2">
                    <Link to={`/species/${s._id}`} className="text-teal-700 hover:underline">
                      Modifier
                    </Link>
                    <button type="button" className="text-red-600 hover:underline" onClick={() => void remove(s)}>
                      Supprimer
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
