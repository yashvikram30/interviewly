"use client";
import { useEffect, useState } from "react";

/** Copies `text` to the clipboard and says "Copied" for a moment. */
export function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(id);
  }, [copied]);

  return (
    <>
      <button
        type="button"
        className={"copy-btn" + (copied ? " is-copied" : "")}
        aria-label="Copy code"
        onClick={() => {
          navigator.clipboard?.writeText(text).then(
            () => setCopied(true),
            () => {},
          );
        }}
      >
        {copied ? "Copied" : "Copy"}
      </button>
      <span className="copy-status" role="status">
        {copied ? "Code copied" : ""}
      </span>
    </>
  );
}
