import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Swal from "sweetalert2";
import { api, type Cartel } from "../api/client";

export default function CartelListPage() {
  const [items, setItems] = useState<Cartel[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data } = await api.get<{ items: Cartel[] }>("/api/cartels", { params: { limit: 200 } });
    setItems(data.items);
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const remove = async (c: Cartel) => {
    const r = await Swal.fire({
      title: "Supprimer ce cartel ?",
      text: c.label,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Supprimer",
      cancelButtonText: "Annuler",
    });
    if (!r.isConfirmed) return;
    await api.delete(`/api/cartels/${c._id}`);
    await Swal.fire({ icon: "success", title: "Supprimé", timer: 1200, showConfirmButton: false });
    void load();
  };

  return (
    <div>
      <div className="flex flex-wrap justify-between gap-4 mb-6">
        <h1 className="text-2xl font-semibold">Cartels (bornes)</h1>
        <Link to="/cartels/new" className="rounded-lg bg-teal-700 text-white px-4 py-2 text-sm font-medium">
          Nouveau cartel
        </Link>
      </div>
      {loading ? (
        <p className="text-slate-500">Chargement…</p>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-600">
              <tr>
                <th className="p-3">Libellé</th>
                <th className="p-3">N°</th>
                <th className="p-3">MAC</th>
                <th className="p-3">IP</th>
                <th className="p-3">Mode</th>
                <th className="p-3">Espèces</th>
                <th className="p-3 w-36" />
              </tr>
            </thead>
            <tbody>
              {items.map((c) => (
                <tr key={c._id} className="border-t border-slate-100">
                  <td className="p-3 font-medium">{c.label}</td>
                  <td className="p-3">{c.number}</td>
                  <td className="p-3 font-mono text-xs">{c.macAddress || "—"}</td>
                  <td className="p-3 font-mono text-xs">{c.ipAddress || "—"}</td>
                  <td className="p-3">{c.mode}</td>
                  <td className="p-3">{Array.isArray(c.speciesIds) ? c.speciesIds.length : 0}</td>
                  <td className="p-3 text-right space-x-2">
                    <Link to={`/cartels/${c._id}`} className="text-teal-700 hover:underline">
                      Modifier
                    </Link>
                    <button type="button" className="text-red-600 hover:underline" onClick={() => void remove(c)}>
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
