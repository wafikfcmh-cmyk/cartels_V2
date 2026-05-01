/**
 * Importe les fiches espèces depuis data/*.docx (sections FR).
 * Usage: depuis la racine du repo — npm run seed:docx
 * Requiert MONGODB_URI et fichiers dans ./data
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import JSZip from "jszip";
import mongoose from "mongoose";
import { connectDb } from "../db.js";
import { Species } from "../models/Species.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../../../../");
const dataDir = path.join(repoRoot, "data");

function stripXml(xml: string): string {
  return xml
    .replace(/<w:tab[^>]*\/>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function readDocxText(filePath: string): Promise<string> {
  const buf = fs.readFileSync(filePath);
  const zip = await JSZip.loadAsync(buf);
  const xml = await zip.file("word/document.xml")?.async("string");
  if (!xml) return "";
  return stripXml(xml);
}

type SectionKey =
  | "localNames"
  | "habitat"
  | "size"
  | "diet"
  | "distribution"
  | "particularity"
  | "other";

type ParsedSection = {
  key: SectionKey;
  title: { fr: string; en: string; ar: string };
  body: { fr: string; en: string; ar: string };
};

type ParsedSpecies = {
  scientificName: string;
  commonName: { fr: string; en: string; ar: string };
  shortDescription: { fr: string; en: string; ar: string };
  sections: ParsedSection[];
  displayOrder?: number;
};

const LABELS: Record<string, { key: SectionKey; title: string }> = {
  "noms locaux": { key: "localNames", title: "Noms locaux" },
  habitat: { key: "habitat", title: "Habitat" },
  taille: { key: "size", title: "Taille" },
  alimentation: { key: "diet", title: "Alimentation" },
  "répartition géographique": { key: "distribution", title: "Répartition géographique" },
  particularité: { key: "particularity", title: "Particularité" },
  "autres informations": { key: "other", title: "Autres informations" },
};

function makeI18n(fr: string) {
  return { fr, en: "", ar: "" };
}

function makeSection(key: SectionKey, title: string, body: string): ParsedSection {
  return {
    key,
    title: makeI18n(title),
    body: makeI18n(body),
  };
}

function normalizeFilename(filename: string): string {
  return filename
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

const CURATED_SPECIES: Record<string, ParsedSpecies> = {
  "fiche murene vf.docx": {
    scientificName: "Muraena helena",
    commonName: makeI18n("Murène méditerranéenne"),
    shortDescription: makeI18n("La murène a la forme d’un serpent, avec absence des nageoires pectorales et pelviennes."),
    displayOrder: 1,
    sections: [
      makeSection("localNames", "Noms locaux", "Lamrina ; Murène"),
      makeSection(
        "habitat",
        "Habitat",
        "Espèce démersale et benthique. Vit dans les crevasses, sous les rochers ou dans les trous des coraux près de la côte, se rencontre généralement entre 100 et 300 m de profondeur."
      ),
      makeSection("size", "Taille", "La longueur totale peut atteindre 150 cm, commune à 80 cm."),
      makeSection(
        "diet",
        "Alimentation",
        "Espèce piscivore. Elle se nourrit principalement de poissons, mais aussi de crabes et de calmars. Elle attaque rarement à moins d’être provoquée."
      ),
      makeSection("distribution", "Répartition géographique", "Mer Méditerranée. Atlantique Est."),
      makeSection(
        "particularity",
        "Particularité",
        "La murène possède une mâchoire puissante. Elle peut être considérée comme dangereuse en raison de sa morsure, qui peut être douloureuse et difficile à traiter à cause des bactéries présentes dans sa bouche."
      ),
      makeSection(
        "other",
        "Autres informations",
        "La murène a la forme d’un serpent, avec absence des nageoires pectorales et pelviennes. Elle est ovipare, et les œufs sont libérés dans l’eau, où les larves planctoniques se développent avant de devenir des juvéniles et de trouver des habitats rocheux pour continuer leur croissance. Elle est pêchée aux filets maillants et palangres de fond, lignes à main et pièges."
      ),
    ],
  },
  "fiche congre vf.docx": {
    scientificName: "Conger conger",
    commonName: makeI18n("Congre d’Europe"),
    shortDescription: makeI18n("Le congre d’Europe a un corps très allongé gris bleu foncé, au dos généralement brun terne ou gris, avec des yeux bien développés."),
    displayOrder: 2,
    sections: [
      makeSection("localNames", "Noms locaux", "Congre ; Farkh"),
      makeSection(
        "habitat",
        "Habitat",
        "Espèce benthique, vit sur les fonds rocheux et sableux du plateau continental, de 0 à 500 m de profondeur et plus."
      ),
      makeSection("size", "Taille", "La longueur totale peut atteindre environ 300 cm ; la taille commune va de 40 à 150 cm."),
      makeSection("diet", "Alimentation", "Le congre se nourrit de poissons, de crustacés et de céphalopodes."),
      makeSection(
        "distribution",
        "Répartition géographique",
        "Mer Méditerranée. Façade est de l’océan Atlantique, du sud de l’Islande jusqu’à la Norvège. Mer Noire."
      ),
      makeSection(
        "particularity",
        "Particularité",
        "Les congres d’Europe sont rarement observés de jour en milieu naturel et ils ne se reproduisent qu’une fois au cours de leur vie, puis meurent après la reproduction."
      ),
      makeSection(
        "other",
        "Autres informations",
        "Le congre d’Europe a un corps très allongé gris bleu foncé, le dos généralement brun terne ou gris, et ses yeux sont bien développés. Durant la période de reproduction, qui s’étend de juillet à septembre, la femelle s’immerge dans le sable, entourée par un ou deux mâles. Elle y dépose entre 3 et 8 millions d’ovules, immédiatement fécondés. La maturité sexuelle du congre est atteinte entre 5 et 15 ans. Il est pêché aux sennes de plage, chaluts, filets maillants et palangres de fond, ainsi qu’aux pièges et lignes à main."
      ),
    ],
  },
  "fiche merou brun vf.docx": {
    scientificName: "Epinephelus marginatus",
    commonName: makeI18n("Mérou brun"),
    shortDescription: makeI18n("Couleur brun-rouille à brun foncé, souvent marbrée de taches jaunes ou blanches, avec nageoires arrondies et tête massive."),
    displayOrder: 3,
    sections: [
      makeSection("localNames", "Noms locaux", "Mérou"),
      makeSection(
        "habitat",
        "Habitat",
        "Espèce démersale de fonds rocheux et sableux entourés de zostères et de posidonies ; de 8 à 300 m de profondeur ; commune jusqu’à 50 m de profondeur."
      ),
      makeSection("size", "Taille", "Jusqu’à 150 cm ; la longueur commune se situe entre 30 et 90 cm."),
      makeSection(
        "diet",
        "Alimentation",
        "Carnivore. Il se nourrit principalement de poissons, de céphalopodes et de crustacés."
      ),
      makeSection("distribution", "Répartition géographique", "Méditerranée. Atlantique Est."),
      makeSection(
        "particularity",
        "Particularité",
        "Le mérou brun est un hermaphrodite successif de type protogyne : il naît femelle, puis certains individus deviennent mâles vers l’âge de 9 à 14 ans."
      ),
      makeSection(
        "other",
        "Autres informations",
        "Couleur brun-rouille à brun foncé, souvent marbrée de taches jaunes ou blanches, nageoires arrondies et tête massive. La fécondation est externe. Il se reproduit en été, principalement entre juin et septembre. Espèce à croissance lente, à maturité sexuelle tardive, ce qui la rend vulnérable. Au Maroc, la pêche au mérou est interdite saisonnièrement du 1er juillet au 31 août."
      ),
    ],
  },
  "fiche triton noueux vf.docx": {
    scientificName: "Charonia lampas",
    commonName: makeI18n("Triton noueux"),
    shortDescription: makeI18n("Le triton noueux possède une grande coquille fusiforme et peut vivre jusqu’à 40 ans."),
    displayOrder: 4,
    sections: [
      makeSection("localNames", "Noms locaux", ""),
      makeSection(
        "habitat",
        "Habitat",
        "Vit sur les fonds rocheux, vaseux ou les zones d’herbiers marins, occupant principalement l’étage infralittoral et le plateau continental, jusqu’aux zones supérieures de la pente. Elle est retrouvée à des profondeurs variant de quelques mètres à environ 700 mètres."
      ),
      makeSection("size", "Taille", "La longueur de la coquille peut atteindre jusqu’à 40 cm, commune de 20 cm à 30 cm."),
      makeSection(
        "diet",
        "Alimentation",
        "Il se nourrit de plancton, de mollusques, de crustacés, d’étoiles de mer et d’algues."
      ),
      makeSection(
        "distribution",
        "Répartition géographique",
        "Atlantique depuis le sud de l’Irlande jusqu’à l’ouest de l’Afrique, Manche orientale et Méditerranée."
      ),
      makeSection(
        "particularity",
        "Particularité",
        "Historiquement, les coquilles de triton noueux ont été utilisées comme instruments de musique, sous forme de trompes, dans certaines cultures maritimes."
      ),
      makeSection(
        "other",
        "Autres informations",
        "Le triton noueux a un corps trapu de couleur rouge-orangé et une tête portant deux tentacules jaunes avec deux anneaux bruns à brun-noirâtre. C’est une coquille de très grande taille, en forme de fuseau. La fécondation est interne. L’accouplement a lieu dans des eaux profondes, souvent au printemps ou en été. Le triton noueux est ovipare ; les femelles déposent leurs œufs sous la forme de gros cocons spongieux. Le triton peut vivre jusqu’à 40 ans. Il est pêché aux chaluts et filets maillants de fond."
      ),
    ],
  },
};

function parseFiche(raw: string, filename: string): ParsedSpecies {
  const curated = CURATED_SPECIES[normalizeFilename(filename)];
  if (curated) return curated;

  const lower = raw.toLowerCase();
  const sections: ParsedSection[] = [];

  let scientificName = "";
  const sciMatch = raw.match(/([A-Z][a-z]+(?:\s+[a-z]+)?)\s*\([^)]+\d{4}\)/);
  if (sciMatch) scientificName = sciMatch[1].trim();

  let commonNameFr = raw.split(/\s{2,}/)[0]?.trim() ?? filename;
  commonNameFr = commonNameFr.replace(/^[\s\d]+/, "").trim();

  for (const [needle, meta] of Object.entries(LABELS)) {
    const idx = lower.indexOf(needle);
    if (idx === -1) continue;
    const after = raw.slice(idx + needle.length).replace(/^[:\s]+/, "");
    let end = after.length;
    for (const other of Object.keys(LABELS)) {
      if (other === needle) continue;
      const j = after.toLowerCase().indexOf(other);
      if (j !== -1 && j < end) end = j;
    }
    const bodyFr = after.slice(0, end).replace(/\s+/g, " ").trim();
    sections.push(makeSection(meta.key, meta.title, bodyFr));
  }

  if (!scientificName) {
    const binomial = raw.match(/([A-Z][a-z]+\s+[a-z]+)/);
    scientificName = binomial ? binomial[1].trim() : path.basename(filename, ".docx");
  }

  return {
    scientificName,
    commonName: makeI18n(commonNameFr),
    shortDescription: makeI18n(sections.find((s) => s.key === "other")?.body.fr.slice(0, 400) ?? ""),
    sections,
  };
}

async function main() {
  await connectDb();
  if (!fs.existsSync(dataDir)) {
    // eslint-disable-next-line no-console
    console.error("Dossier data introuvable:", dataDir);
    process.exit(1);
  }
  const files = fs.readdirSync(dataDir).filter((f) => f.toLowerCase().endsWith(".docx"));
  if (!files.length) {
    // eslint-disable-next-line no-console
    console.error("Aucun .docx dans data/");
    process.exit(1);
  }

  for (const f of files) {
    const fp = path.join(dataDir, f);
    const text = await readDocxText(fp);
    const parsed = parseFiche(text, f);
    const existing = await Species.findOne({ scientificName: parsed.scientificName }).lean();
    await Species.findOneAndUpdate(
      { scientificName: parsed.scientificName },
      {
        ...parsed,
        active: true,
        images: existing?.images ?? [],
        videoUrl: existing?.videoUrl ?? "",
        audioUrl: existing?.audioUrl ?? "",
        displayOrder: parsed.displayOrder ?? 0,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    // eslint-disable-next-line no-console
    console.info("OK", f, "→", parsed.scientificName);
  }

  await mongoose.disconnect();
}

main().catch((e) => {
  // eslint-disable-next-line no-console
  console.error(e);
  process.exit(1);
});
