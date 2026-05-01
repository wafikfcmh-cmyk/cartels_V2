import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Swal from "sweetalert2";
import { api, type Cartel, type I18n, type Species } from "../api/client";

const emptyI18n = (): I18n => ({ fr: "", en: "", ar: "" });

const SECTION_KEYS = [
  "localNames",
  "habitat",
  "size",
  "diet",
  "distribution",
  "particularity",
  "other",
] as const;

type SectionRow = {
  key: (typeof SECTION_KEYS)[number];
  title: I18n;
  body: I18n;
};

const SECTION_LABELS: Record<(typeof SECTION_KEYS)[number], string> = {
  localNames: "Noms locaux",
  habitat: "Habitat",
  size: "Taille",
  diet: "Alimentation",
  distribution: "Répartition géographique",
  particularity: "Particularité",
  other: "Autres informations",
};

export default function SpeciesEditPage() {
  const { id } = useParams();
  const nav = useNavigate();
  const isNew = id === "new";

  const [saving, setSaving] = useState(false);
  const [scientificName, setScientificName] = useState("");
  const [commonName, setCommonName] = useState<I18n>(emptyI18n());
  const [shortDescription, setShortDescription] = useState<I18n>(emptyI18n());
  const [sections, setSections] = useState<SectionRow[]>(() =>
    SECTION_KEYS.map((key) => ({
      key,
      title: { fr: SECTION_LABELS[key], en: "", ar: "" },
      body: { fr: "", en: "", ar: "" },
    }))
  );
  const [images, setImages] = useState<{ url: string; caption: I18n; order: number }[]>([]);
  const [videoUrl, setVideoUrl] = useState("");
  const [audioUrl, setAudioUrl] = useState("");
  const [active, setActive] = useState(true);
  const [displayOrder, setDisplayOrder] = useState(0);
  const [cartels, setCartels] = useState<Cartel[]>([]);
  const [selectedCartels, setSelectedCartels] = useState<string[]>([]);

  useEffect(() => {
    void api.get<{ items: Cartel[] }>("/api/cartels", { params: { limit: 200 } }).then((r) => setCartels(r.data.items));
  }, []);

  useEffect(() => {
    if (isNew || !id) return;
    void (async () => {
      const { data } = await api.get<Species>(`/api/species/${id}`);
      setScientificName(data.scientificName);
      setCommonName({ ...emptyI18n(), ...data.commonName });
      setShortDescription({ ...emptyI18n(), ...data.shortDescription });
      const byKey = new Map(data.sections?.map((x) => [x.key, x]) ?? []);
      setSections(
        SECTION_KEYS.map((key) => {
          const ex = byKey.get(key);
          return {
            key,
            title: { fr: SECTION_LABELS[key], en: "", ar: "", ...ex?.title },
            body: { fr: "", en: "", ar: "", ...ex?.body },
          };
        })
      );
      setImages((data.images ?? []).map((im) => ({ ...im, caption: { ...emptyI18n(), ...im.caption } })));
      setVideoUrl(data.videoUrl ?? "");
      setAudioUrl(data.audioUrl ?? "");
      setActive(data.active);
      setDisplayOrder(data.displayOrder ?? 0);
      const { data: links } = await api.get<{ items: Cartel[] }>(`/api/species/${id}/cartels`);
      setSelectedCartels(links.items.map((c) => c._id));
    })();
  }, [id, isNew]);

  const uploadFile = async (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    const { data } = await api.post<{ url: string }>("/api/media/upload", fd, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data.url;
  };

  const save = async () => {
    setSaving(true);
    try {
      const payload = {
        scientificName,
        commonName,
        shortDescription,
        sections: sections.filter((sec) => sec.body.fr || sec.body.en || sec.body.ar),
        images,
        videoUrl,
        audioUrl,
        active,
        displayOrder,
      };
      let sid = id;
      if (isNew) {
        const { data } = await api.post<Species>("/api/species", payload);
        sid = data._id;
      } else {
        await api.patch(`/api/species/${id}`, payload);
      }
      if (sid) {
        const r = await Swal.fire({
          title: "Mettre à jour les affectations cartels ?",
          icon: "question",
          showCancelButton: true,
          confirmButtonText: "Oui",
          cancelButtonText: "Plus tard",
        });
        if (r.isConfirmed) await api.patch(`/api/species/${sid}/cartels`, { cartelIds: selectedCartels });
      }
      await Swal.fire({ icon: "success", title: "Enregistré", timer: 1200, showConfirmButton: false });
      nav("/species");
    } finally {
      setSaving(false);
    }
  };

  const I18nFields = ({
    label,
    value,
    onChange,
    rows = 2,
  }: {
    label: string;
    value: I18n;
    onChange: (v: I18n) => void;
    rows?: number;
  }) => (
    <div className="mb-4">
      <div className="text-sm font-medium text-slate-700 mb-2">{label}</div>
      <div className="grid md:grid-cols-3 gap-2">
        {(["fr", "en", "ar"] as const).map((lng) => (
          <label key={lng} className="block text-xs text-slate-500">
            {lng.toUpperCase()}
            <textarea
              className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-sm text-slate-900"
              rows={rows}
              value={value[lng] ?? ""}
              onChange={(e) => onChange({ ...value, [lng]: e.target.value })}
            />
          </label>
        ))}
      </div>
    </div>
  );

  return (
    <div>
      <div className="mb-6">
        <Link to="/species" className="text-sm text-teal-700 hover:underline">
          ← Espèces
        </Link>
        <h1 className="text-2xl font-semibold mt-2">{isNew ? "Nouvelle espèce" : "Modifier l’espèce"}</h1>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-2">
        <label className="block text-sm font-medium">Nom scientifique</label>
        <input
          className="w-full rounded border border-slate-300 px-3 py-2 mb-4"
          value={scientificName}
          onChange={(e) => setScientificName(e.target.value)}
        />
        <I18nFields label="Nom commun" value={commonName} onChange={setCommonName} rows={1} />
        <I18nFields label="Description courte" value={shortDescription} onChange={setShortDescription} />

        <h2 className="text-lg font-medium pt-4">Sections détaillées</h2>
        {sections.map((sec, i) => (
          <div key={sec.key} className="border-t border-slate-100 pt-4">
            <I18nFields
              label={`${SECTION_LABELS[sec.key]} — titres`}
              value={sec.title}
              onChange={(v) => {
                const n = [...sections];
                n[i] = { ...n[i], title: v };
                setSections(n);
              }}
              rows={1}
            />
            <I18nFields
              label={`${SECTION_LABELS[sec.key]} — contenu`}
              value={sec.body}
              onChange={(v) => {
                const n = [...sections];
                n[i] = { ...n[i], body: v };
                setSections(n);
              }}
              rows={4}
            />
          </div>
        ))}

        <h2 className="text-lg font-medium pt-4">Médias</h2>
        <div className="flex flex-wrap gap-2 mb-2">
          <input
            type="file"
            accept="image/*"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const url = await uploadFile(f);
              setImages([...images, { url, caption: emptyI18n(), order: images.length }]);
            }}
          />
        </div>
        <ul className="text-sm space-y-2">
          {images.map((im, idx) => (
            <li key={im.url} className="flex items-start gap-2">
              <img src={im.url} alt="" className="w-16 h-16 object-cover rounded border" />
              <input
                className="flex-1 rounded border px-2 py-1"
                placeholder="Légende FR"
                value={im.caption?.fr ?? ""}
                onChange={(e) => {
                  const n = [...images];
                  n[idx] = { ...im, caption: { ...im.caption, fr: e.target.value } };
                  setImages(n);
                }}
              />
              <button
                type="button"
                className="text-red-600 text-xs"
                onClick={() => setImages(images.filter((_, j) => j !== idx))}
              >
                Retirer
              </button>
            </li>
          ))}
        </ul>
        <label className="block text-sm font-medium mt-2">Vidéo (URL)</label>
        <input className="w-full rounded border px-3 py-2" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} />
        <label className="block text-sm font-medium mt-2">Audio narration (URL)</label>
        <input className="w-full rounded border px-3 py-2" value={audioUrl} onChange={(e) => setAudioUrl(e.target.value)} />

        <label className="flex items-center gap-2 mt-4">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
          <span className="text-sm">Actif</span>
        </label>
        <label className="block text-sm font-medium">Ordre d’affichage</label>
        <input
          type="number"
          className="w-32 rounded border px-3 py-2"
          value={displayOrder}
          onChange={(e) => setDisplayOrder(Number(e.target.value))}
        />

        <h2 className="text-lg font-medium pt-6">Cartels (affectation)</h2>
        <p className="text-xs text-slate-500 mb-2">Sélection multiple — une confirmation sera demandée à l’enregistrement.</p>
        <div className="grid sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto border rounded p-2">
          {cartels.map((c) => (
            <label key={c._id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={selectedCartels.includes(c._id)}
                onChange={(e) => {
                  if (e.target.checked) setSelectedCartels([...selectedCartels, c._id]);
                  else setSelectedCartels(selectedCartels.filter((x) => x !== c._id));
                }}
              />
              {c.label} ({c.number})
            </label>
          ))}
        </div>

        <div className="pt-8 flex gap-3">
          <button
            type="button"
            disabled={saving}
            onClick={() => void save()}
            className="rounded-lg bg-teal-700 text-white px-5 py-2 text-sm font-medium disabled:opacity-50"
          >
            Enregistrer
          </button>
          <Link to="/species" className="rounded-lg border px-5 py-2 text-sm">
            Annuler
          </Link>
        </div>
      </div>
    </div>
  );
}
