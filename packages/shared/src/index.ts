export type Locale = "fr" | "en" | "ar";

export type I18nString = Partial<Record<Locale, string>>;

export type SpeciesSectionKey =
  | "localNames"
  | "habitat"
  | "size"
  | "diet"
  | "distribution"
  | "particularity"
  | "other";

export interface SpeciesSection {
  key: SpeciesSectionKey;
  title: I18nString;
  body: I18nString;
}

export interface SpeciesImage {
  url: string;
  caption?: I18nString;
  order: number;
}

export type UserRole = "admin" | "operator";

export type CartelMode = "kiosk" | "test";

export interface DashboardStats {
  speciesTotal: number;
  cartelsTotal: number;
  speciesUnassigned: number;
  cartelsActive: number;
  cartelsInactive: number;
  speciesActive: number;
  speciesInactive: number;
}
