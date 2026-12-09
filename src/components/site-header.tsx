import { AccountMenu } from "./account-menu";
import { Brand } from "./brand";
import { SiteNav } from "./site-nav";
import { ThemeToggle } from "./theme-toggle";

/** The home page's top bar: where to go, and the account. The app itself navigates from its sidebar. */
export function SiteHeader() {
  return (
    <header className="site-top">
      <Brand href="/" />
      <SiteNav />
      <span className="grow" />
      <ThemeToggle />
      <AccountMenu cta />
    </header>
  );
}
