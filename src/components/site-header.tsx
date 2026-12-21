"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AccountMenu } from "./account-menu";
import { AppSidebar } from "./app-sidebar";
import { Brand } from "./brand";
import { Icon } from "./icons";
import { SiteNav } from "./site-nav";
import { ThemeToggle } from "./theme-toggle";

/**
 * The public pages' top bar: the four rounds as links on wider screens. On phones the links give way to the menu
 * button and the same drawer as the app, so the bar matches the app's slim bar there.
 */
export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <header className="site-top">
        <Brand href="/" />
        <SiteNav />
        <span className="grow" />
        <ThemeToggle />
        <AccountMenu cta />
        <button
          className="icon-btn menu-btn"
          type="button"
          aria-label={open ? "Close navigation" : "Open navigation"}
          aria-expanded={open}
          aria-controls="nav"
          onClick={() => setOpen((v) => !v)}
        >
          {Icon.menu}
        </button>
      </header>
      <AppSidebar open={open} onNavigate={() => setOpen(false)} />
      <div className={"scrim" + (open ? " open" : "")} onClick={() => setOpen(false)} />
    </>
  );
}
