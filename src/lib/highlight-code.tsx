import { highlightCode, tagHighlighter, tags as t } from "@lezer/highlight";
import { parser as python } from "@lezer/python";
import type { ReactNode } from "react";

/** Token classes, coloured in theme.css with the same palette as the workbench editor. */
const highlighter = tagHighlighter([
  { tag: [t.keyword, t.controlKeyword, t.definitionKeyword, t.operatorKeyword, t.self], class: "hl-kw" },
  { tag: [t.string, t.special(t.string)], class: "hl-str" },
  { tag: [t.number, t.bool, t.null], class: "hl-num" },
  { tag: [t.comment, t.lineComment], class: "hl-com" },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], class: "hl-fn" },
  { tag: [t.definition(t.variableName), t.className], class: "hl-def" },
]);

const PARSERS = { python, py: python } as const;

/**
 * A fenced block's code as React elements with token spans. Languages we don't parse come back as plain text,
 * so a block never loses content. Everything is text nodes, so code can't inject markup.
 */
export function highlight(code: string, lang: string): ReactNode {
  const parser = PARSERS[lang.toLowerCase() as keyof typeof PARSERS];
  if (!parser) return code;
  const out: ReactNode[] = [];
  let k = 0;
  highlightCode(
    code,
    parser.parse(code),
    highlighter,
    (text, classes) => out.push(classes ? <span key={k++} className={classes}>{text}</span> : text),
    () => out.push("\n"),
  );
  return out;
}
