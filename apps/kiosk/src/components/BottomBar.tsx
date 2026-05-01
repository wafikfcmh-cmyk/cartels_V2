import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";
import { setKioskLang } from "../i18n";

export function cycleLang() {
  const order: ("fr" | "en" | "ar")[] = ["fr", "en", "ar"];
  const cur = (localStorage.getItem("kiosk_lang") as "fr" | "en" | "ar") || "fr";
  const i = order.indexOf(cur);
  const next = order[(i + 1) % order.length]!;
  setKioskLang(next);
}

type Props = {
  cartelNumber: string;
  showBack: boolean;
  onLangMenu: () => void;
};

export default function BottomBar({ cartelNumber, showBack, onLangMenu }: Props) {
  const { t, i18n } = useTranslation();
  const nav = useNavigate();
  const loc = useLocation();
  const onQuiz = loc.pathname === "/quiz";

  return (
    <nav className="kiosk-dock" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
      <button
        type="button"
        className="kiosk-dock-button is-home"
        onClick={() => nav(`/?number=${encodeURIComponent(cartelNumber)}`)}
      >
        <span className="kiosk-dock-button__icon" aria-hidden="true">
          ⌂
        </span>
        <span>{t("home")}</span>
      </button>
      <button
        type="button"
        disabled={!showBack}
        className="kiosk-dock-button"
        onClick={() => nav(-1)}
      >
        <span className="kiosk-dock-button__icon" aria-hidden="true">
          ←
        </span>
        <span>{t("back")}</span>
      </button>
      <button
        type="button"
        className={`kiosk-dock-button${onQuiz ? " is-quiz" : ""}`}
        onClick={() => nav(`/quiz?number=${encodeURIComponent(cartelNumber)}`)}
      >
        <span className="kiosk-dock-button__icon" aria-hidden="true">
          ?
        </span>
        <span>{t("quiz.cardTitle")}</span>
      </button>
      <button
        type="button"
        className="kiosk-dock-button"
        onClick={onLangMenu}
      >
        <span className="kiosk-dock-button__icon" aria-hidden="true">
          🌐
        </span>
        <span>
          {t("lang")} {i18n.language.toUpperCase()}
        </span>
      </button>
    </nav>
  );
}
