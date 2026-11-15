import { beforeAll, describe, expect, it } from "vitest";
import { apiRequest, errorCode, errorMessage } from "../helpers/api-request";
import { loginAsDemoRole } from "../helpers/login-as-demo-role";

/**
 * requireRole runs before the body is read; the RPCs re-check the role (42501 → 403) and the nil
 * ids match no row, so none of these requests can write even if a guard regressed.
 */
const NIL_UUID = "00000000-0000-0000-0000-000000000000";
const TRADE_BODY = { business_date: "2026-11-14", lot_id: NIL_UUID, buyer_id: NIL_UUID, qty: 1, unit_price: 1 };

const cookies: Record<"001" | "003" | "008", string> = { "001": "", "003": "", "008": "" };

beforeAll(async () => {
  cookies["001"] = await loginAsDemoRole("001");
  cookies["003"] = await loginAsDemoRole("003");
  cookies["008"] = await loginAsDemoRole("008");
});

describe("T2 · signed in with the wrong role → 403 FORBIDDEN (requireRole, A0)", () => {
  it("ROLE-001 cannot close a 相対 trade", async () => {
    const response = await apiRequest("/api/trades/aitai", { method: "POST", cookie: cookies["001"], body: TRADE_BODY });

    expect(response.status).toBe(403);
    expect(errorCode(response)).toBe("FORBIDDEN");
  });

  // With a valid body the RPC's own 42501 check also answers 403, which would hide a missing
  // requireRole. An empty body only gets 403 if the route guard runs before body validation (422).
  it.each(["aitai", "seri"])("ROLE-001 is refused by the route guard on /api/trades/%s before the body is read", async (kind) => {
    const response = await apiRequest(`/api/trades/${kind}`, { method: "POST", cookie: cookies["001"], body: {} });

    expect(response.status).toBe(403);
    expect(errorCode(response)).toBe("FORBIDDEN");
  });

  it("ROLE-003 cannot record a delivery piece", async () => {
    const path = `/api/deliveries/${NIL_UUID}/records`;
    const response = await apiRequest(path, { method: "POST", cookie: cookies["003"], body: { qty: 1 } });

    expect(response.status).toBe(403);
    expect(errorCode(response)).toBe("FORBIDDEN");
  });

  it("ROLE-008 cannot read the trade list", async () => {
    const response = await apiRequest("/api/trades", { cookie: cookies["008"] });

    expect(response.status).toBe(403);
    expect(errorCode(response)).toBe("FORBIDDEN");
  });
});

describe("Locale (P3b): only the message follows the locale cookie, never the code", () => {
  const denied = (locale?: string) =>
    apiRequest("/api/trades/aitai", { method: "POST", cookie: cookies["001"], locale, body: TRADE_BODY });

  it("locale=en keeps status and code, and switches the message", async () => {
    const [en, none] = [await denied("en"), await denied()];

    expect([en.status, errorCode(en)]).toEqual([403, "FORBIDDEN"]);
    expect([none.status, errorCode(none)]).toEqual([403, "FORBIDDEN"]);
    expect(errorMessage(en)).toBeTruthy();
    expect(errorMessage(en)).not.toBe(errorMessage(none));
  });

  it("no locale cookie answers in Japanese (same message as locale=ja)", async () => {
    const [none, ja] = [await denied(), await denied("ja")];

    expect(errorCode(none)).toBe("FORBIDDEN");
    expect(errorMessage(none)).toBeTruthy();
    expect(errorMessage(none)).toBe(errorMessage(ja));
  });
});
