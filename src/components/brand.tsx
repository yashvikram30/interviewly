import Link from "next/link";
import { LogoMark } from "@/components/logo-mark";
import { PLATFORM } from "@/lib/products";

/** The platform mark and name. `href` is the home of whichever product the header belongs to. */
export function Brand({ href }: { href: string }) {
  return (
    <Link className="brand" href={href}>
      <span className="logo" aria-hidden="true">
        <LogoMark />
      </span>
      {PLATFORM}
    </Link>
  );
}
