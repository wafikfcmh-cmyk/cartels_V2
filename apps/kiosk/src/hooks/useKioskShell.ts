import { useCallback, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";

const IDLE_MS = 120_000;

export function useKioskShell(opts: { cartelNumber: string; enabled: boolean }) {
  const nav = useNavigate();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const numberRef = useRef(opts.cartelNumber);
  numberRef.current = opts.cartelNumber;

  const resetIdle = useCallback(() => {
    if (!opts.enabled) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const n = numberRef.current;
      nav(`/?number=${encodeURIComponent(n)}`);
    }, IDLE_MS);
  }, [opts.enabled, nav]);

  useEffect(() => {
    const blockCtx = (e: Event) => e.preventDefault();
    document.addEventListener("contextmenu", blockCtx);

    const blockKeys = (e: KeyboardEvent) => {
      if (e.altKey && (e.key === "F4" || e.code === "F4")) e.preventDefault();
      if ((e.ctrlKey || e.metaKey) && (e.key === "w" || e.key === "W")) e.preventDefault();
      if (e.key === "F11") e.preventDefault();
    };
    document.addEventListener("keydown", blockKeys, true);

    return () => {
      document.removeEventListener("contextmenu", blockCtx);
      document.removeEventListener("keydown", blockKeys, true);
    };
  }, []);

  useEffect(() => {
    if (!opts.enabled) return;
    resetIdle();
    const h = () => resetIdle();
    const ev = ["pointerdown", "keydown", "touchstart", "scroll"] as const;
    ev.forEach((e) => window.addEventListener(e, h, { passive: true }));
    return () => {
      ev.forEach((e) => window.removeEventListener(e, h));
      if (timer.current) clearTimeout(timer.current);
    };
  }, [opts.enabled, opts.cartelNumber, resetIdle]);
}
