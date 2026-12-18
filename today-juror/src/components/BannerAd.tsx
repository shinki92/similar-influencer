import { useEffect, useRef, useState } from "react";
import { BANNER_ENABLED } from "../config/ads";
import { mountBanner } from "../lib/sdk";

/** 인라인 배너. 미지원·노필이면 영역 자체가 사라진다. */
export function BannerAd() {
  const ref = useRef<HTMLDivElement>(null);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    if (!BANNER_ENABLED || !ref.current) return;
    return mountBanner(ref.current, () => setHidden(true));
  }, []);
  if (!BANNER_ENABLED || hidden) return null;
  return <div ref={ref} className="banner-slot" aria-label="광고" />;
}
