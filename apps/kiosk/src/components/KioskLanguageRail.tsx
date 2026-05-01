import { useTranslation } from "react-i18next";
import { setKioskLang } from "../i18n";

type Props = {
  onOpenSettings: () => void;
};

const LANGS: Array<{ code: "fr" | "en" | "ar"; badge: string; flag: string; label: string }> = [
  { code: "en", badge: "EN", flag: "🇬🇧", label: "English" },
  { code: "fr", badge: "FR", flag: "🇫🇷", label: "Francais" },
  { code: "ar", badge: "AR", flag: "🇲🇦", label: "العربية" },
];

export default function KioskLanguageRail({ onOpenSettings }: Props) {
  const { i18n, t } = useTranslation();

  return (
    <aside className="kiosk-lang-rail">
      {LANGS.map((lang) => {
        const active = i18n.language === lang.code;
        return (
          <button
            key={lang.code}
            type="button"
            aria-label={lang.label}
            className={`kiosk-lang-dot ${active ? "is-active" : ""}`}
            onClick={() => setKioskLang(lang.code)}
          >
            <span className="kiosk-lang-dot__flag" aria-hidden="true">
              {lang.flag}
            </span>
            <span className="kiosk-lang-dot__label">{lang.badge}</span>
          </button>
        );
      })}
      <button type="button" aria-label={t("settings")} className="kiosk-lang-dot is-settings" onClick={onOpenSettings}>
        <span className="kiosk-lang-dot__flag" aria-hidden="true">
          ⚙
        </span>
        <span className="kiosk-lang-dot__label">A11Y</span>
      </button>
    </aside>
  );
}
