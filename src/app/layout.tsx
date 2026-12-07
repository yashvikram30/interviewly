import type { Metadata } from "next";
import { Suspense } from "react";
import { Bricolage_Grotesque, DM_Mono, DM_Sans } from "next/font/google";
import { PageViewTracker } from "@/components/page-view-tracker";
import { SyncManager } from "@/components/sync-manager";
import { Toaster } from "@/components/toaster";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";
import "./theme.css";
import "./motion.css";
import "./focus.css";

// Bricolage Grotesque for headings, DM Sans for text and UI, DM Mono for code and test names.
const sans = DM_Sans({ variable: "--font-sans", subsets: ["latin"] });
const display = Bricolage_Grotesque({ variable: "--font-display", subsets: ["latin"] });
const mono = DM_Mono({ variable: "--font-mono", subsets: ["latin"], weight: ["400", "500"] });

// Platform-level only. Each offering (the (learn), (debug) and (account) route groups) brings its own
// shell and metadata; what is shared is sign-in, sync, theme and the global styles.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Interviewly: free practice for DSA, machine coding and AI-enabled interview rounds",
    template: "%s · Interviewly",
  },
  description:
    "Practise every software interview round for free: Striver's 180 DSA problems with scheduled reviews, a machine coding course, AI-enabled debugging cases, and a 16-week computer science course.",
  alternates: { canonical: "./" },
  openGraph: { type: "website", siteName: SITE_NAME },
  twitter: { card: "summary_large_image" },
};

// Runs before paint so the saved theme never flashes.
const themeScript = `try{var t=localStorage.getItem("csplan.theme");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${sans.variable} ${display.variable} ${mono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <Suspense fallback={null}>
          <PageViewTracker />
        </Suspense>
        <SyncManager>
          {children}
          <Toaster />
        </SyncManager>
      </body>
    </html>
  );
}
