"use client";

import { useState } from "react";

export default function CopyIp({ ip }: { ip: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button type="button" className="tm-ghost" onClick={() => void navigator.clipboard.writeText(ip).then(() => setCopied(true))}>
      <span data-noedit>{ip}</span> · {copied ? "Skopiowano!" : "kopiuj IP"}
    </button>
  );
}
