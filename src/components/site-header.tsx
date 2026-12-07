import Link from "next/link";
import { AccountMenu } from "./account-menu";
import { Brand } from "./brand";
import { ThemeToggle } from "./theme-toggle";

/** The home page's top bar: where to go, and the account. The app itself navigates from its sidebar. */
export function SiteHeader() {
  return (
    <header className="site-top">
      <Brand href="/" />
      <nav aria-label="Main">
        <Link href="/striver">DSA sheet</Link>
        <Link href="/machine-coding">Machine coding</Link>
        <Link href="/debug">Debugging</Link>
        <Link href="/plan">CS course</Link>
      </nav>
      <span className="grow" />
      <ThemeToggle />
      <AccountMenu cta />
    </header>
  );
}
