import type { ReactNode } from "react";
import { CopyButton } from "./copy-button";

/**
 * A code block with a copy button in its top-right corner. `children` is the `<pre>`; `text` is what gets copied.
 * No "use client" here, so server pages keep rendering the code as HTML and only the button hydrates.
 */
export function CodeFrame({ text, children }: { text: string; children: ReactNode }) {
  return (
    <div className="code-frame">
      {children}
      <CopyButton text={text} />
    </div>
  );
}
