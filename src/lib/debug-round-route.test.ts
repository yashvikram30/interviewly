import { beforeEach, describe, expect, it, vi } from "vitest";
import { verifyRound } from "@/lib/debug-round";

const withinLimit = vi.fn();
vi.mock("@/lib/agent-limits", async (orig) => ({ ...(await orig<object>()), withinLimit }));
const authMock = vi.fn();
vi.mock("@/auth", () => ({ auth: () => authMock() }));

const SECRET = "test-secret";
const post = (body: unknown) =>
  new Request("https://example.test/api/debug/round", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
const run = async (req: Request) => (await import("@/app/api/debug/round/route")).POST(req);

beforeEach(() => {
  vi.stubEnv("AUTH_SECRET", SECRET);
  withinLimit.mockReset().mockResolvedValue(true);
  authMock.mockReset().mockResolvedValue({ user: { id: "google:42" } });
});

describe("POST /api/debug/round", () => {
  it("asks a guest to sign in and starts no round", async () => {
    authMock.mockResolvedValue(null);
    const res = await run(post({ scenarioId: "clamp-swapped-min-max" }));
    expect(res.status).toBe(401);
    expect(await res.json()).toMatchObject({ signIn: true });
    expect(withinLimit).not.toHaveBeenCalled();
  });

  it("gives a signed-in account a token tied to it", async () => {
    const res = await run(post({ scenarioId: "clamp-swapped-min-max" }));
    expect(res.status).toBe(200);
    const { token } = await res.json();
    expect(verifyRound(token, SECRET)).toMatchObject({ uid: "google:42", sid: "clamp-swapped-min-max" });
  });
});
