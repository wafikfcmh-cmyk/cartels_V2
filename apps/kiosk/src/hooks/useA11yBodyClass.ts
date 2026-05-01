import { useEffect } from "react";

export function useA11yBodyClass() {
  useEffect(() => {
    const apply = () => {
      document.body.classList.toggle("kiosk-highContrast", localStorage.getItem("kiosk_hc") === "1");
      document.body.classList.toggle("kiosk-largeText", localStorage.getItem("kiosk_lg") === "1");
      document.body.classList.toggle("kiosk-child", localStorage.getItem("kiosk_child") === "1");
    };
    apply();
    window.addEventListener("storage", apply);
    return () => window.removeEventListener("storage", apply);
  }, []);
}
