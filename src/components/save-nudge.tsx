"use client";
import { useEffect, useState } from "react";
import { onPersist } from "@/lib/persist-bus";
import { countSave, NUDGE, parseNudge, shouldNudge, snooze, type NudgeState } from "@/lib/save-nudge";
import { GoogleButton } from "./signin-buttons";

const read = () => {
  try {
    return parseNudge(localStorage.getItem(NUDGE.key));
  } catch {
    return parseNudge(null);
  }
};
const write = (s: NudgeState) => {
  try {
    localStorage.setItem(NUDGE.key, JSON.stringify(s));
  } catch {}
};

/** For signed-out visitors who keep saving progress: a card asking them to sign in so it follows them. */
export function SaveNudge() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const loadedAt = Date.now();
    return onPersist(() => {
      const now = Date.now();
      const s = countSave(read(), now, loadedAt);
      write(s);
      if (shouldNudge(s, now)) setShow(true);
    });
  }, []);

  if (!show) return null;
  return (
    <aside className="save-nudge" role="dialog" aria-labelledby="save-nudge-title" aria-modal="false">
      <p id="save-nudge-title" className="save-nudge-title">
        Your progress is only in this browser
      </p>
      <p className="save-nudge-text">
        Sign in to keep it on your account and pick up on any device. It stays free.
      </p>
      <GoogleButton className="save-nudge-google" />
      <button
        type="button"
        className="save-nudge-later"
        onClick={() => {
          write(snooze(read(), Date.now()));
          setShow(false);
        }}
      >
        Not now
      </button>
    </aside>
  );
}
