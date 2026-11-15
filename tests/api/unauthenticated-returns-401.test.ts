import { describe, expect, it } from "vitest";
import { apiRequest, errorCode } from "../helpers/api-request";

/** Body that would be a valid shape; proxy.ts must refuse it before any route code runs. */
const NIL_UUID = "00000000-0000-0000-0000-000000000000";
const TRADE_BODY = { business_date: "2026-11-14", lot_id: NIL_UUID, buyer_id: NIL_UUID, qty: 1, unit_price: 1 };

describe("T1 · /api without a session cookie → 401 UNAUTHENTICATED (proxy.ts, A0)", () => {
  it.each([
    { method: "GET" as const, path: "/api/me" },
    { method: "GET" as const, path: "/api/lots" },
    { method: "POST" as const, path: "/api/trades/aitai", body: TRADE_BODY },
  ])("$method $path", async ({ method, path, body }) => {
    const response = await apiRequest(path, { method, body });

    expect(response.status).toBe(401);
    expect(errorCode(response)).toBe("UNAUTHENTICATED");
  });
});
