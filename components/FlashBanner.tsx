"use client";

import { useEffect, useState } from "react";

export function FlashBanner({ tone, message }: { tone: string; message: string }) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    fetch("/api/flash", { method: "DELETE" }).catch(() => undefined);
  }, []);

  if (!visible) return null;
  return (
    <div className={`alert alert-${tone}`} role="status">
      <span>{message}</span>
      <button type="button" className="btn-close" aria-label="Dismiss" onClick={() => setVisible(false)}>
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
          <path d="M3 3l8 8M11 3L3 11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  );
}
