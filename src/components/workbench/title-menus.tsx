"use client";
import { useEffect, useRef, useState } from "react";

/** Closes a popover on an outside click or Esc. */
function usePopover() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", down);
    window.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", down);
      window.removeEventListener("keydown", key);
    };
  }, [open]);
  return { open, setOpen, root };
}

export type MenuItem = { label: string; onSelect: () => void; keepOpen?: boolean; href?: string };

/** The rarely used actions, out of the way. */
export function MoreMenu({ items }: { items: MenuItem[] }) {
  const { open, setOpen, root } = usePopover();
  return (
    <div className="wb-more" ref={root}>
      <button
        type="button"
        className="wb-tool is-icon"
        aria-label="More actions"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <span aria-hidden="true">⋯</span>
      </button>
      {open && (
        <div className="wb-pop is-right" role="menu">
          {items.map((it) => (
            <button
              key={it.label}
              type="button"
              role="menuitem"
              onClick={() => {
                it.onSelect();
                if (!it.keepOpen) setOpen(false);
              }}
            >
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
