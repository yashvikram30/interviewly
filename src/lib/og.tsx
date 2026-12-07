import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_ALT = "Interviewly: free practice for all four interview rounds. DSA, machine coding, AI-enabled debugging and CS fundamentals.";

const INK = "#2a1d12";
const ORANGE = "#ff6a1f";
const PAPER = "#fffaf3";

/** The social card for every page that has no card of its own. Drawn in code so the name can never go stale. */
export function ogImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: PAPER,
          color: INK,
          padding: "64px 72px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: ORANGE,
              display: "flex",
            }}
          />
          <div style={{ fontSize: 40, fontWeight: 700, display: "flex" }}>Interviewly</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 84, fontWeight: 800, lineHeight: 1.04, letterSpacing: -2, display: "flex" }}>
            Practise all four interview rounds.
          </div>
          <div style={{ fontSize: 34, marginTop: 28, color: "#6b5846", display: "flex" }}>
            DSA, machine coding, AI-enabled debugging and CS fundamentals. Free and open source.
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div
            style={{
              display: "flex",
              background: ORANGE,
              color: "#ffffff",
              fontSize: 30,
              fontWeight: 700,
              padding: "14px 28px",
              borderRadius: 14,
            }}
          >
            Try a broken case
          </div>
          <div style={{ fontSize: 30, color: "#6b5846", display: "flex" }}>interviewly.app · Free, no account</div>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
