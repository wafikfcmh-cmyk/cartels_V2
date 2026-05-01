import axios from "axios";

export const api = axios.create({
  baseURL: "",
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401) {
      const path = window.location.pathname;
      if (!path.startsWith("/login")) window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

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
  active: boolean;
  displayOrder?: number;
};

export type Cartel = {
  _id: string;
  label: string;
  number: string;
  macAddress: string;
  ipAddress: string;
  active: boolean;
  mode: "kiosk" | "test";
  defaultLang: "fr" | "en" | "ar";
  speciesIds: Species[] | string[];
  history?: unknown[];
};

export type QuizSettings = {
  soundsEnabled?: boolean;
  animationsEnabled?: boolean;
  pointsPerQuestion?: number;
  messages?: {
    perfect?: I18n;
    good?: I18n;
    retry?: I18n;
  };
};

export type QuizQuestion = {
  _id: string;
  quizId: string;
  order: number;
  type: "mcq" | "boolean";
  stem: I18n;
  options: { text: I18n }[];
  correctIndex: number;
  explanation?: I18n;
};

export type Quiz = {
  _id: string;
  cartelId: Cartel | string;
  title: I18n;
  active: boolean;
  sortOrder: number;
  settings?: QuizSettings;
  questions?: QuizQuestion[];
};
