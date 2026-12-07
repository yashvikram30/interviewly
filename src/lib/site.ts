/** The project's public repository. Earlier names (compsci-fundamentals, daybook, rebase) redirect here. */
export const GITHUB_URL = "https://github.com/yashvikram30/interviewly";

/** Canonical origin, no trailing slash. Set NEXT_PUBLIC_SITE_URL to the custom domain once there is one. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://interviewly.app").replace(/\/$/, "");

export const SITE_NAME = "Interviewly";

/** Serialises JSON-LD for a script tag; `<` is escaped so page text can never close the tag. */
export const jsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");
