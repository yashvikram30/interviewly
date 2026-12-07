import type { Metadata } from "next";
import { SettingsPanel } from "@/components/settings-panel";
import "../account.css";

export const metadata: Metadata = { title: "Settings", robots: { index: false } };

export default function SettingsPage() {
  return (
    <article>
      <h1>Settings</h1>
      <p className="lead">Your plan, how Interviewly looks, and your data.</p>
      <SettingsPanel />
    </article>
  );
}
