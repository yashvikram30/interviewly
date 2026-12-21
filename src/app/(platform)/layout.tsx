import { BareShell } from "@/components/bare-shell";

// The marketing home, the interview guide and the machine coding syllabus sit in the same slim app frame (logo,
// account, menu and drawer) as the rest of the site. There is no separate top bar with round links any more.
export default function PlatformLayout({ children }: LayoutProps<"/">) {
  return (
    <BareShell wide className="site">
      {children}
    </BareShell>
  );
}
