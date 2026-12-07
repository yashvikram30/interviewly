import { BareShell } from "@/components/bare-shell";
import "./dsa.css";

// The DSA hub sits inside the app frame (slim top bar and drawer), like the Striver sheet it leads to.
export default function DsaLayout({ children }: { children: React.ReactNode }) {
  return <BareShell wide>{children}</BareShell>;
}
