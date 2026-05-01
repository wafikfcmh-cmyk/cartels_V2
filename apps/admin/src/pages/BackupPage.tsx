import Swal from "sweetalert2";
import { api } from "../api/client";

export default function BackupPage() {
  const exportJson = async () => {
    const r = await Swal.fire({
      title: "Exporter toute la base ?",
      text: "Le fichier contiendra espèces, cartels et comptes (hashs mots de passe).",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Exporter",
    });
    if (!r.isConfirmed) return;
    const res = await api.get("/api/backup/export", { responseType: "blob" });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cartel-backup-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    await Swal.fire({ icon: "success", title: "Téléchargement lancé", timer: 1500, showConfirmButton: false });
  };

  const importJson = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/json,.json";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      const text = await file.text();
      let data: unknown;
      try {
        data = JSON.parse(text);
      } catch {
        await Swal.fire({ icon: "error", title: "JSON invalide" });
        return;
      }
      const c1 = await Swal.fire({
        title: "Restauration destructive",
        html: "<p>Cette opération <strong>remplace</strong> les espèces et cartels en base.</p><p>Confirmez-vous l’import ?</p>",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Continuer",
        cancelButtonText: "Annuler",
      });
      if (!c1.isConfirmed) return;
      const c2 = await Swal.fire({
        title: "Dernière confirmation",
        input: "text",
        inputLabel: 'Tapez RESTAURER pour valider',
        inputValidator: (v) => (v === "RESTAURER" ? null : "Texte incorrect"),
        showCancelButton: true,
        confirmButtonText: "Importer",
      });
      if (!c2.isConfirmed) return;
      try {
        await api.post("/api/backup/import", data);
        await Swal.fire({ icon: "success", title: "Import terminé — rechargez la page si besoin." });
      } catch {
        await Swal.fire({ icon: "error", title: "Échec de l’import" });
      }
    };
    input.click();
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-2">Sauvegarde & restauration</h1>
      <p className="text-slate-600 mb-8 max-w-2xl">
        Export JSON manuel réservé aux administrateurs. L’import remplace les collections concernées : effectuez une
        exportation avant toute restauration pour permettre un retour arrière manuel.
      </p>
      <div className="flex flex-wrap gap-4">
        <button type="button" className="rounded-lg bg-teal-700 text-white px-5 py-2.5 text-sm font-medium" onClick={() => void exportJson()}>
          Télécharger une sauvegarde
        </button>
        <button type="button" className="rounded-lg border border-amber-600 text-amber-800 px-5 py-2.5 text-sm font-medium" onClick={() => void importJson()}>
          Restaurer depuis un fichier
        </button>
      </div>
    </div>
  );
}
