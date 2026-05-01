import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useParams, useSearchParams } from "react-router-dom";
import { api, pickI18n, type Species } from "../api";
import BottomBar from "../components/BottomBar";
import KioskBackdrop from "../components/KioskBackdrop";
import KioskImage from "../components/KioskImage";
import KioskLanguageRail from "../components/KioskLanguageRail";
import { openKioskLangDialog } from "../lib/langDialog";
import { useA11yBodyClass } from "../hooks/useA11yBodyClass";
import { useKioskShell } from "../hooks/useKioskShell";

export default function DetailPage() {
  const { id } = useParams();
  const [sp] = useSearchParams();
  const number = sp.get("number") || "1";
  const { i18n, t } = useTranslation();
  const lang = (i18n.language as "fr" | "en" | "ar") || "fr";

  const [s, setS] = useState<Species | null>(null);

  useA11yBodyClass();
  useKioskShell({ cartelNumber: number, enabled: true });

  useEffect(() => {
    if (!id) return;
    void api.get<Species>(`/api/kiosk/species/${id}`).then((r) => {
      setS(r.data);
      if (localStorage.getItem("kiosk_audio") === "1" && typeof speechSynthesis !== "undefined") {
        const text = [pickI18n(r.data.commonName, lang), r.data.scientificName, pickI18n(r.data.shortDescription, lang)]
          .filter(Boolean)
          .join(". ");
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = lang === "ar" ? "ar-MA" : lang === "en" ? "en-US" : "fr-FR";
        speechSynthesis.speak(u);
      }
    });
  }, [id, lang]);

  if (!s) {
    return (
      <div className="kiosk-page">
        <div className="kiosk-shell flex min-h-screen items-center justify-center">
          <div className="kiosk-loading-bubble">…</div>
        </div>
      </div>
    );
  }

  const photoCredit = pickI18n(s.images?.[0]?.caption, lang);

  return (
    <div className="kiosk-page">
      <KioskBackdrop />
      <KioskLanguageRail onOpenSettings={() => void openKioskLangDialog()} />
      <div className="kiosk-shell pb-32 pt-6 md:pt-10">
        <div className="grid gap-8 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] xl:items-start">
          <aside className="space-y-5 xl:sticky xl:top-8">
            <KioskImage
              src={s.images?.[0]?.url}
              alt={pickI18n(s.commonName, lang)}
              frameClassName="kiosk-detail-figure kiosk-fade-up"
              imageClassName="h-full w-full object-contain object-center p-5 md:p-7"
              fallbackClassName="kiosk-species-image kiosk-species-image--empty h-full min-h-[20rem]"
            />
            <div className="kiosk-widget-grid kiosk-widget-grid--detail kiosk-fade-up" style={{ animationDelay: "120ms" }}>
              <article className="kiosk-widget-card">
                <span className="kiosk-widget-label">{t("collection")}</span>
                <strong className="kiosk-widget-value">{cartelLabel(number)}</strong>
                <p className="kiosk-widget-copy">{t("readyToExplore")}</p>
              </article>
              <article className="kiosk-widget-card">
                <span className="kiosk-widget-label">{t("autoReturn")}</span>
                <strong className="kiosk-widget-value">120s</strong>
                <p className="kiosk-widget-copy">{t("tactileMode")}</p>
              </article>
            </div>
            {photoCredit ? (
              <p className="kiosk-caption">
                <span>{t("photoCredit")}</span> {photoCredit}
              </p>
            ) : null}
          </aside>

          <main className="space-y-5">
            <section className="kiosk-info-panel kiosk-fade-up" style={{ animationDelay: "80ms" }}>
              <div className="kiosk-detail-kicker">
                <span>{t("scientificName")}</span>
                <span>{s.scientificName}</span>
              </div>
              <h1 className="kiosk-detail-title">{pickI18n(s.commonName, lang)}</h1>
              <p className="kiosk-detail-latin">{s.scientificName}</p>
              <p className="kiosk-detail-summary">{pickI18n(s.shortDescription, lang)}</p>
            </section>

            <section className="kiosk-info-panel kiosk-fade-up" style={{ animationDelay: "170ms" }}>
              <h2 className="kiosk-section-heading">{t("sectionsTitle")}</h2>
              <div className="space-y-4">
                {s.sections?.map((sec, index) => {
                  const body = pickI18n(sec.body, lang);
                  if (!body) return null;
                  return (
                    <section key={sec.key} className="kiosk-section-card kiosk-fade-up" style={{ animationDelay: `${220 + index * 55}ms` }}>
                      <h3 className="kiosk-section-title">{pickI18n(sec.title, lang)}</h3>
                      <p className="kiosk-section-body">{body}</p>
                    </section>
                  );
                })}
              </div>
            </section>

            {s.images && s.images.length > 1 && (
              <section className="kiosk-info-panel kiosk-fade-up" style={{ animationDelay: "240ms" }}>
                <div className="grid gap-3 sm:grid-cols-2">
                  {s.images.slice(1).map((im, i) => (
                    <img key={i} src={im.url} alt="" className="h-44 w-full rounded-[1.35rem] object-cover" loading="lazy" />
                  ))}
                </div>
              </section>
            )}

            {s.videoUrl ? (
              <section className="kiosk-info-panel kiosk-fade-up" style={{ animationDelay: "280ms" }}>
                <video key={s.videoUrl} className="w-full rounded-[1.35rem]" controls src={s.videoUrl} />
              </section>
            ) : null}
            {s.audioUrl ? (
              <section className="kiosk-info-panel kiosk-fade-up" style={{ animationDelay: "300ms" }}>
                <audio key={s.audioUrl} className="w-full" controls src={s.audioUrl} />
              </section>
            ) : null}
          </main>
        </div>
      </div>
      <BottomBar cartelNumber={number} showBack onLangMenu={() => void openKioskLangDialog()} />
    </div>
  );
}

function cartelLabel(number: string) {
  return `#${number}`;
}
