import { beforeAll, describe, expect, it } from "vitest";
import { apiRequest, errorCode } from "../helpers/api-request";
import {
  findBuyerWithStatus,
  findTradeFixture,
  LOCKED_DAY,
  oneMoreThan,
  readAvailableQty,
  readDayStatus,
  type TradeFixture,
} from "../helpers/find-fixture";
import { loginAsDemoRole } from "../helpers/login-as-demo-role";

/**
 * F004 rules, enforced inside close_trade (migration 0015), as ROLE-003 hits them over HTTP.
 * Every request also asks for more than the lot has left (qty = available + 1): if the rule under
 * test ever let a request through, the quantity rule still refuses it, so the suite never writes.
 */
let cookie = "";
let fixture: TradeFixture;

beforeAll(async () => {
  cookie = await loginAsDemoRole("003");
  fixture = await findTradeFixture(cookie);
});

function tooMuch(overrides: Record<string, unknown>) {
  return {
    business_date: fixture.businessDate,
    lot_id: fixture.lotId,
    buyer_id: fixture.eligibleBuyerId,
    qty: oneMoreThan(fixture.availableQty),
    unit_price: 1000,
    ...overrides,
  };
}

const closeTrade = (kind: "aitai" | "seri", body: Record<string, unknown>) =>
  apiRequest(`/api/trades/${kind}`, { method: "POST", cookie, body });

describe("T3 · BR-001 buyer not 有効 on the business day → 422 BUYER_NOT_ELIGIBLE", () => {
  it.each(["失効", "一時停止"] as const)("%s buyer, current day", async (status) => {
    const buyerId = await findBuyerWithStatus(cookie, status);
    const response = await closeTrade("aitai", tooMuch({ buyer_id: buyerId }));

    expect(response.status).toBe(422);
    expect(errorCode(response)).toBe("BUYER_NOT_ELIGIBLE");
  });
});

describe("T4 · BR-002 qty above the lot's available quantity → 422 QTY_EXCEEDS_AVAILABLE", () => {
  it("refuses available + 1 and leaves the lot quantity unchanged", async () => {
    const before = await readAvailableQty(cookie, fixture.lotId);
    const response = await closeTrade("aitai", tooMuch({ qty: oneMoreThan(before) }));

    expect(response.status).toBe(422);
    expect(errorCode(response)).toBe("QTY_EXCEEDS_AVAILABLE");
    expect(await readAvailableQty(cookie, fixture.lotId)).toBe(before);
  });
});

describe("T5 · BR-003 trade on a 締め済み business day → 409 DAY_LOCKED", () => {
  beforeAll(async () => {
    expect(await readDayStatus(cookie, LOCKED_DAY)).toBe("締め済み");
  });

  it("相対", async () => {
    const response = await closeTrade("aitai", tooMuch({ business_date: LOCKED_DAY }));

    expect(response.status).toBe(409);
    expect(errorCode(response)).toBe("DAY_LOCKED");
  });

  it("せり", async () => {
    const body = tooMuch({ business_date: LOCKED_DAY, result_time: `${LOCKED_DAY}T10:00:00+09:00` });
    const response = await closeTrade("seri", body);

    expect(response.status).toBe(409);
    expect(errorCode(response)).toBe("DAY_LOCKED");
  });
});
