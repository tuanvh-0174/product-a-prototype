import { beforeAll, describe, expect, it } from "vitest";
import { apiRequest, dataOf, errorCode } from "../helpers/api-request";
import { findDelivery, LOCKED_DAY, oneMoreThan } from "../helpers/find-fixture";
import { loginAsDemoRole } from "../helpers/login-as-demo-role";

/**
 * F005 rules, enforced inside record_delivery_piece (migration 0016), as ROLE-004 hits them over
 * HTTP. Every piece is one more than what remains, so a request the rule under test let through
 * would still be refused (OVER_REMAINING / INVALID_STATE): the suite never writes.
 */
let cookie = "";

beforeAll(async () => {
  cookie = await loginAsDemoRole("004");
});

const recordPiece = (id: string, qty: number) =>
  apiRequest(`/api/deliveries/${id}/records`, { method: "POST", cookie, body: { qty } });

const readRemaining = async (id: string) =>
  dataOf<{ remaining_qty: number }>(await apiRequest(`/api/deliveries/${id}`, { cookie }), "delivery detail").remaining_qty;

describe("T6 · BR-003 delivery piece on a 締め済み business day → 409 DAY_LOCKED", () => {
  it("refuses a piece for a delivery of the locked day", async () => {
    const delivery = await findDelivery(cookie, LOCKED_DAY);
    expect(delivery.dayLocked).toBe(true);

    const response = await recordPiece(delivery.id, oneMoreThan(delivery.remainingQty));

    expect(response.status).toBe(409);
    expect(errorCode(response)).toBe("DAY_LOCKED");
  });
});

describe("T7 · BR-001 piece above the remaining quantity → 422 OVER_REMAINING", () => {
  it("refuses remaining + 1 on the current day and records nothing", async () => {
    const delivery = await findDelivery(cookie);
    expect(delivery.dayLocked).toBe(false);
    expect(delivery.remainingQty).toBeGreaterThan(0);

    const response = await recordPiece(delivery.id, oneMoreThan(delivery.remainingQty));

    expect(response.status).toBe(422);
    expect(errorCode(response)).toBe("OVER_REMAINING");
    expect(await readRemaining(delivery.id)).toBe(delivery.remainingQty);
  });
});
