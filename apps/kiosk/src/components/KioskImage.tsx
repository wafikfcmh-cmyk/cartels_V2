import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

type Props = {
  src?: string;
  alt?: string;
  frameClassName?: string;
  imageClassName?: string;
  fallbackClassName?: string;
};

export default function KioskImage({ src, alt = "", frameClassName = "", imageClassName = "", fallbackClassName = "" }: Props) {
  const { t } = useTranslation();
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!src) {
      setLoaded(true);
      setFailed(true);
      return;
    }

    let cancelled = false;
    setLoaded(false);
    setFailed(false);

    const image = new window.Image();
    image.decoding = "async";
    image.src = src;

    const markLoaded = () => {
      if (!cancelled) {
        setLoaded(true);
        setFailed(false);
      }
    };

    const markFailed = () => {
      if (!cancelled) {
        setLoaded(true);
        setFailed(true);
      }
    };

    image.onload = markLoaded;
    image.onerror = markFailed;

    if (image.complete) {
      if (image.naturalWidth > 0) markLoaded();
      else markFailed();
    }

    return () => {
      cancelled = true;
      image.onload = null;
      image.onerror = null;
    };
  }, [src]);

  return (
    <div className={`kiosk-media-frame ${frameClassName}`}>
      {!loaded && !failed ? (
        <div className="kiosk-media-loader" aria-label={t("loadingImage")}>
          <div className="kiosk-media-loader__shimmer" />
          <div className="kiosk-media-loader__label">{t("loadingImage")}</div>
        </div>
      ) : null}

      {src && !failed ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          className={`kiosk-media-image ${loaded ? "is-loaded" : ""} ${imageClassName}`.trim()}
          onLoad={() => {
            setLoaded(true);
            setFailed(false);
          }}
          onError={() => {
            setFailed(true);
            setLoaded(true);
          }}
        />
      ) : null}

      {!src || failed ? <div className={`kiosk-media-fallback ${fallbackClassName}`.trim()}>—</div> : null}
    </div>
  );
}
