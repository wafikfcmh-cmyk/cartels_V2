import axios from "axios";

export const api = axios.create({ baseURL: "", withCredentials: false });

export type I18n = { fr?: string; en?: string; ar?: string };

export type Species = {
  _id: string;
  scientificName: string;
  commonName: I18n;
  shortDescription: I18n;
  sections: { key: string; title: I18n; body: I18n }[];
  images: { url: string; caption?: I18n; order: number }[];
  videoUrl?: string;
  audioUrl?: string;
};

export type Cartel = {
  _id: string;
  label: string;
  number: string;
  defaultLang: "fr" | "en" | "ar";
};

export function pickI18n(v: I18n | undefined, lang: "fr" | "en" | "ar"): string {
  if (!v) return "";
  return v[lang] || v.fr || v.en || v.ar || "";
}

export type KioskQuizQuestion = {
  id: string;
  type: "mcq" | "boolean";
  order: number;
  stem: string;
  options: string[];
};

export type KioskQuizPayload = {
  quizId: string;
  title: string;
  settings: {
    soundsEnabled: boolean;
    animationsEnabled: boolean;
    pointsPerQuestion: number;
    messages: { perfect: string; good: string; retry: string };
  };
  questions: KioskQuizQuestion[];
  lang: string;
};
