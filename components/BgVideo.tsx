"use client";

import { useEffect, useState, type VideoHTMLAttributes, type Ref } from "react";

// Background film. It is requested only after the page is ready, and never in
// the mode for weak computers.
export default function BgVideo({ src, className = "", ref, ...rest }: VideoHTMLAttributes<HTMLVideoElement> & { src: string; ref?: Ref<HTMLVideoElement> }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const check = () => setOn(document.documentElement.dataset.perf !== "low");
    check();
    window.addEventListener("trapmasters-perf-change", check);
    return () => window.removeEventListener("trapmasters-perf-change", check);
  }, []);
  return on ? <video ref={ref} src={src} autoPlay loop playsInline className={`tm-bgvideo ${className}`} {...rest} /> : null;
}
