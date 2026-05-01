import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import Swal from "sweetalert2";
import { api, type Cartel, type Species } from "../api/client";

export default function CartelEditPage() {
  const { id } = useParams();
  const nav = useNavigate();
  const isNew = !id;

  const [label, setLabel] = useState("");
  const [number, setNumber] = useState("");
  const [macAddress, setMacAddress] = useState("");
  const [ipAddress, setIpAddress] = useState("");
  const [active, setActive] = useState(true);
  const [mode, setMode] = useState<"kiosk" | "test">("kiosk");
  const [defaultLang, setDefaultLang] = useState<"fr" | "en" | "ar">("fr");
  const [allSpecies, setAllSpecies] = useState<Species[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [history, setHistory] = useState<unknown[]>([]);
  const [pingResult, setPingResult] = useState<string>("");
  const [saving, setSaving] = useState(false);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  useEffect(() => {
    void api.get<{ items: Species[] }>("/api/species", { params: { limit: 500 } }).then((r) => setAllSpecies(r.data.items));
  }, []);

  useEffect(() => {
    if (isNew || !id) return;
    void api.get<Cartel>(`/api/cartels/${id}`).then(({ data }) => {
      setLabel(data.label);
      setNumber(data.number);
      setMacAddress(data.macAddress ?? "");
      setIpAddress(data.ipAddress ?? "");
      setActive(data.active);
      setMode(data.mode);
      setDefaultLang(data.defaultLang);
      const ids = (data.speciesIds as (Species | string)[]).map((x) => (typeof x === "string" ? x : x._id));
      setSelectedIds(ids);
      setHistory(data.history ?? []);
    });
  }, [id, isNew]);

  const move = (idx: number, dir: -1 | 1) => {
    const j = idx + dir;
    if (j < 0 || j >= selectedIds.length) return;
    const n = [...selectedIds];
    const t = n[idx];
    n[idx] = n[j]!;
    n[j] = t!;
    setSelectedIds(n);
  };

  const toggleSpecies = (sid: string) => {
    if (selectedSet.has(sid)) setSelectedIds(selectedIds.filter((x) => x !== sid));
    else setSelectedIds([...selectedIds, sid]);
  };

  const save = async () => {
    const cleanLabel = label.trim();
    const cleanNumber = number.trim();
    const cleanMac = macAddress.trim();
    const cleanIp = ipAddress.trim();

    if (!cleanLabel || !cleanNumber) {
      await Swal.fire({
        icon: "warning",
        title: "Champs obligatoires",
        text: "Le libellé et le numéro du cartel sont requis.",
      });
      return;
    }

    const payload = {
      label: cleanLabel,
      number: cleanNumber,
      macAddress: cleanMac,
      ipAddress: cleanIp,
      active,
      mode,
      defaultLang,
      speciesIds: selectedIds,
    };

    try {
      setSaving(true);
      if (isNew) {
        await api.post("/api/cartels", payload);
      } else {
        const r = await Swal.fire({
          title: "Confirmer la modification du cartel ?",
          icon: "question",
          showCancelButton: true,
          confirmButtonText: "Enregistrer",
        });
        if (!r.isConfirmed) return;
        await api.patch(`/api/cartels/${id}`, payload);
      }
      await Swal.fire({ icon: "success", title: "Enregistré", timer: 1200, showConfirmButton: false });
      nav("/cartels");
    } catch (error) {
      const message = getCartelSaveErrorMessage(error);
      await Swal.fire({
        icon: "error",
        title: "Enregistrement impossible",
        text: message,
      });
    } finally {
      setSaving(false);
    }
  };

  const ping = async () => {
    if (!id || isNew) return;
    setPingResult("…");
    try {
      const { data } = await api.get<{ ok: boolean; ms?: number }>(`/api/cartels/${id}/ping`);
      setPingResult(data.ok ? `OK (${data.ms} ms)` : "Échec");
    } catch {
      setPingResult("Erreur");
    }
  };

  return (
    <div>
      <Link to="/cartels" className="text-sm text-teal-700 hover:underline">
        ← Cartels
      </Link>
      <h1 className="text-2xl font-semibold mt-2 mb-6">{isNew ? "Nouveau cartel" : "Modifier le cartel"}</h1>
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4 max-w-3xl">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium">Libellé</label>
            <input className="mt-1 w-full rounded border px-3 py-2" value={label} onChange={(e) => setLabel(e.target.value)} />
          </div>
          <div>
            <label className="text-sm font-medium">Numéro</label>
            <input className="mt-1 w-full rounded border px-3 py-2" value={number} onChange={(e) => setNumber(e.target.value)} />
          </div>
          <div>
            <label className="text-sm font-medium">Adresse MAC</label>
            <input
              className="mt-1 w-full rounded border px-3 py-2 font-mono text-sm"
              value={macAddress}
              onChange={(e) => setMacAddress(e.target.value)}
            />
          </div>
          <div>
            <label className="text-sm font-medium">Adresse IP</label>
            <input
              className="mt-1 w-full rounded border px-3 py-2 font-mono text-sm"
              value={ipAddress}
              onChange={(e) => setIpAddress(e.target.value)}
            />
          </div>
          <div>
            <label className="text-sm font-medium">Mode</label>
            <select className="mt-1 w-full rounded border px-3 py-2" value={mode} onChange={(e) => setMode(e.target.value as "kiosk" | "test")}>
              <option value="kiosk">Kiosque</option>
              <option value="test">Test</option>
            </select>
          </div>
          <div>
            <label className="text-sm font-medium">Langue par défaut</label>
            <select
              className="mt-1 w-full rounded border px-3 py-2"
              value={defaultLang}
              onChange={(e) => setDefaultLang(e.target.value as "fr" | "en" | "ar")}
            >
              <option value="fr">FR</option>
              <option value="en">EN</option>
              <option value="ar">AR</option>
            </select>
          </div>
        </div>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
          <span className="text-sm">Actif</span>
        </label>

        {!isNew && (
          <div className="flex items-center gap-3 border-t pt-4">
            <button type="button" className="rounded border px-3 py-1.5 text-sm" onClick={() => void ping()}>
              Test connectivité (IP)
            </button>
            {pingResult && <span className="text-sm text-slate-600">{pingResult}</span>}
          </div>
        )}

        <h2 className="text-lg font-medium pt-4">Espèces affichées (ordre kiosque)</h2>
        <p className="text-xs text-slate-500">Cochez les espèces puis ordonnez la liste sélectionnée.</p>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <div className="text-sm font-medium mb-2">Disponibles</div>
            <div className="border rounded max-h-64 overflow-y-auto p-2 space-y-1 text-sm">
              {allSpecies.map((s) => (
                <label key={s._id} className="flex items-center gap-2 cursor-pointer hover:bg-slate-50 p-1 rounded">
                  <input type="checkbox" checked={selectedSet.has(s._id)} onChange={() => toggleSpecies(s._id)} />
                  <span>{s.commonName?.fr || s.scientificName}</span>
                </label>
              ))}
            </div>
          </div>
          <div>
            <div className="text-sm font-medium mb-2">Ordre sur ce cartel</div>
            <ul className="border rounded divide-y max-h-64 overflow-y-auto text-sm">
              {selectedIds.map((sid, idx) => {
                const s = allSpecies.find((x) => x._id === sid);
                return (
                  <li key={sid} className="flex items-center justify-between p-2 gap-2">
                    <span className="truncate">{s?.commonName?.fr || s?.scientificName}</span>
                    <span className="flex gap-1 shrink-0">
                      <button type="button" className="border rounded px-1" onClick={() => move(idx, -1)}>
                        ↑
                      </button>
                      <button type="button" className="border rounded px-1" onClick={() => move(idx, 1)}>
                        ↓
                      </button>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        {!isNew && history.length > 0 && (
          <div className="border-t pt-4">
            <h2 className="text-lg font-medium mb-2">Historique (extrait)</h2>
            <ul className="text-xs text-slate-600 space-y-2 max-h-48 overflow-y-auto font-mono">
              {history.slice(-20).map((h, i) => (
                <li key={i}>{JSON.stringify(h)}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex gap-3 pt-4">
          <button
            type="button"
            disabled={saving}
            className="rounded-lg bg-teal-700 text-white px-5 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-60"
            onClick={() => void save()}
          >
            {saving ? "Enregistrement…" : "Enregistrer"}
          </button>
          <Link to="/cartels" className="rounded-lg border px-5 py-2 text-sm">
            Annuler
          </Link>
        </div>
      </div>
    </div>
  );
}

function getCartelSaveErrorMessage(error: unknown): string {
  if (!axios.isAxiosError(error)) {
    return "Une erreur inattendue est survenue.";
  }

  const code = error.response?.data?.error;
  if (code === "duplicate_number") {
    return "Ce numero de cartel existe deja. Choisissez un numero unique.";
  }
  if (code === "validation") {
    return "Les donnees du formulaire sont invalides. Verifiez les champs saisis.";
  }
  if (code === "unauthorized") {
    return "Votre session a expire. Reconnectez-vous puis recommencez.";
  }

  return "La creation du cartel a echoue. Verifiez les champs puis reessayez.";
}
