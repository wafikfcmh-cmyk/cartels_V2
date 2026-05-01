import Swal from "sweetalert2";
import i18next from "i18next";
import { setKioskLang } from "../i18n";

export async function openKioskLangDialog() {
  const t = i18next.t.bind(i18next);
  const lang = (i18next.language as "fr" | "en" | "ar") || "fr";
  const r = await Swal.fire({
    title: t("lang"),
    html: `
        <div style="text-align:left;font-size:14px">
          <p><strong>Langue</strong></p>
          <label><input type="radio" name="lng" value="fr" ${lang === "fr" ? "checked" : ""}/> FR</label><br/>
          <label><input type="radio" name="lng" value="en" ${lang === "en" ? "checked" : ""}/> EN</label><br/>
          <label><input type="radio" name="lng" value="ar" ${lang === "ar" ? "checked" : ""}/> AR</label>
          <hr/>
          <p><strong>${t("accessibility")}</strong></p>
          <label><input type="checkbox" id="lg" ${localStorage.getItem("kiosk_lg") === "1" ? "checked" : ""}/> ${t("largeText")}</label><br/>
          <label><input type="checkbox" id="hc" ${localStorage.getItem("kiosk_hc") === "1" ? "checked" : ""}/> ${t("highContrast")}</label><br/>
          <label><input type="checkbox" id="ad" ${localStorage.getItem("kiosk_audio") === "1" ? "checked" : ""}/> ${t("audioDesc")}</label><br/>
          <label><input type="checkbox" id="ch" ${localStorage.getItem("kiosk_child") === "1" ? "checked" : ""}/> ${t("childMode")}</label>
        </div>
      `,
    showCancelButton: true,
    confirmButtonText: "OK",
    cancelButtonText: t("back"),
    preConfirm: () => {
      const form = Swal.getHtmlContainer();
      if (!form) return {};
      const lng = (form.querySelector('input[name="lng"]:checked') as HTMLInputElement)?.value as "fr" | "en" | "ar";
      const lg = (form.querySelector("#lg") as HTMLInputElement)?.checked;
      const hc = (form.querySelector("#hc") as HTMLInputElement)?.checked;
      const ad = (form.querySelector("#ad") as HTMLInputElement)?.checked;
      const ch = (form.querySelector("#ch") as HTMLInputElement)?.checked;
      return { lng, lg, hc, ad, ch };
    },
  });
  if (r.isConfirmed && r.value) {
    const { lng, lg, hc, ad, ch } = r.value as {
      lng: "fr" | "en" | "ar";
      lg: boolean;
      hc: boolean;
      ad: boolean;
      ch: boolean;
    };
    if (lng) setKioskLang(lng);
    localStorage.setItem("kiosk_lg", lg ? "1" : "0");
    localStorage.setItem("kiosk_hc", hc ? "1" : "0");
    localStorage.setItem("kiosk_audio", ad ? "1" : "0");
    localStorage.setItem("kiosk_child", ch ? "1" : "0");
    document.body.classList.toggle("kiosk-largeText", lg);
    document.body.classList.toggle("kiosk-highContrast", hc);
    document.body.classList.toggle("kiosk-child", ch);
  }
}
