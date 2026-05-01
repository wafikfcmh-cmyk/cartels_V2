import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import { api, pickI18n, type Cartel, type Species } from "../api";
import BottomBar from "../components/BottomBar";
import KioskBackdrop from "../components/KioskBackdrop";
import KioskImage from "../components/KioskImage";
import KioskLanguageRail from "../components/KioskLanguageRail";
import { setKioskLang } from "../i18n";
import { openKioskLangDialog } from "../lib/langDialog";
import { useA11yBodyClass } from "../hooks/useA11yBodyClass";
import { useKioskShell } from "../hooks/useKioskShell";

export default function HomePage() {
  const [sp] = useSearchParams();
  const number = sp.get("number") || "1";
  const { t, i18n } = useTranslation();
  const lang = (i18n.language as "fr" | "en" | "ar") || "fr";

  const [cartel, setCartel] = useState<Cartel | null>(null);
  const [species, setSpecies] = useState<Species[]>([]);
  const [err, setErr] = useState("");

  useA11yBodyClass();
  useKioskShell({ cartelNumber: number, enabled: true });

  useEffect(() => {
    void (async () => {
      try {
        const { data } = await api.get<{ cartel: Cartel; species: Species[] }>("/api/kiosk/cartel", {
          params: { number },
        });
        setCartel(data.cartel);
        setSpecies(data.species);
        if (!localStorage.getItem("kiosk_lang")) {
          setKioskLang(data.cartel.defaultLang || "fr");
        }
      } catch {
        setErr("Cartel introuvable ou inactif.");
      }
    })();
  }, [number]);

  if (err) {
    return (
      <div className="kiosk-page">
        <div className="kiosk-shell flex min-h-screen items-center justify-center px-6 text-center">
          <p className="max-w-xl text-xl font-semibold text-white">{err}</p>
        </div>
      </div>
    );
  }

  if (!cartel) {
    return (
      <div className="kiosk-page">
        <div className="kiosk-shell flex min-h-screen items-center justify-center">
          <div className="kiosk-loading-bubble">{t("loading")}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="kiosk-page">
      <KioskBackdrop />
      <KioskLanguageRail onOpenSettings={() => void openKioskLangDialog()} />
      <div className="kiosk-shell pb-32 pt-6 md:pt-10">
        <header className="mx-auto mb-10 max-w-5xl text-center">
          <div className="kiosk-header-chip">
            <span>{cartel.label}</span>
            <span className="opacity-70">#{cartel.number}</span>
            <span className="opacity-70">
              {species.length} {t("speciesCount")}
            </span>
          </div>
          <h1 className="kiosk-hero-title">{t("explore")}</h1>
          <p className="kiosk-hero-subtitle">{t("tapToOpen")}</p>
        </header>

        <section className="kiosk-widget-grid">
          <Link
            to={`/quiz?number=${encodeURIComponent(number)}`}
            className="kiosk-widget-card is-highlight kiosk-widget-card--link"
          >
            <span className="kiosk-widget-label">{t("quiz.cardTitle")}</span>
            <strong className="kiosk-widget-value">{t("quiz.cardCta")}</strong>
            <p className="kiosk-widget-copy">{t("quiz.cardCopy")}</p>
          </Link>
          <article className="kiosk-widget-card">
            <span className="kiosk-widget-label">{t("widgetSpecies")}</span>
            <strong className="kiosk-widget-value">{species.length}</strong>
            <p className="kiosk-widget-copy">{t("discoverMore")}</p>
          </article>
          <article className="kiosk-widget-card">
            <span className="kiosk-widget-label">{t("activeLang")}</span>
            <strong className="kiosk-widget-value">{lang.toUpperCase()}</strong>
            <p className="kiosk-widget-copy">{t("interactiveCartel")}</p>
          </article>
          <article className="kiosk-widget-card">
            <span className="kiosk-widget-label">{t("widgetExperience")}</span>
            <strong className="kiosk-widget-value">{t("immersiveVisit")}</strong>
            <p className="kiosk-widget-copy">{t("waveMotion")} · 120s</p>
          </article>
        </section>

        <div className="kiosk-home-grid">
          {species.length === 0 ? (
            <p className="kiosk-empty-state">{t("noSpecies")}</p>
          ) : (
            species.map((s, index) => (
              <Link
                key={s._id}
                to={`/species/${s._id}?number=${encodeURIComponent(number)}`}
                className="kiosk-species-card kiosk-fade-up"
                style={{ animationDelay: `${120 + index * 70}ms` }}
              >
                <KioskImage
                  src={s.images?.[0]?.url}
                  alt={pickI18n(s.commonName, lang)}
                  frameClassName="kiosk-species-frame"
                  imageClassName="kiosk-species-image"
                  fallbackClassName="kiosk-species-image kiosk-species-image--empty"
                />
                <div className="px-4 pb-4 pt-3 text-center">
                  <h2 className="kiosk-species-name">{pickI18n(s.commonName, lang)}</h2>
                  <p className="kiosk-species-meta">{s.scientificName}</p>
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
      <BottomBar cartelNumber={number} showBack={false} onLangMenu={() => void openKioskLangDialog()} />
    </div>
  );
}
