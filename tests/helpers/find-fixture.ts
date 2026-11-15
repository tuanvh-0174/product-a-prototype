import { apiRequest, dataOf } from "./api-request";

/**
 * Fixtures are found through the app's read APIs (never hard-coded ids). Each finder prefers the
 * dedicated P7 fixture seeded by supabase/seed.sql (codes below, kept out of manual demos) and
 * falls back to any row that fits, so the suite keeps working as the shared demo data moves. Each
 * finder asserts the precondition the negative test relies on and throws otherwise: a test then
 * fails before it sends anything.
 */
const FIXTURE = {
  currentLot: "LOT-FIX-02",
  eligibleBuyer: "PFIXOK",
  expiredBuyer: "PFIXEXP",
  suspendedBuyer: "PFIXSUS",
  lockedDayTrade: "TRD-FIX-01",
  currentDayTrade: "TRD-FIX-02",
};

/** The row whose code is the fixture's, else the first row that fits. */
function preferCode<T>(rows: T[], code: (row: T) => string, fixture: string, fits: (row: T) => boolean): T | undefined {
  return rows.find((row) => code(row) === fixture && fits(row)) ?? rows.find(fits);
}

/** Seeded 締め済み business day (supabase/seed.sql). The lock is one-way, so it stays locked. */
export const LOCKED_DAY = "2026-11-12";

/** Participant types that may buy (is_eligible_buyer, migration 0015). */
const BUYER_TYPES = ["仲卸", "売買参加者", "買出人"];

type TradeOptions = {
  business_date: string | null;
  day_status: string | null;
  lots: { id: string; lot_code: string; available_qty: number }[];
  buyers: { id: string; code: string }[];
};

export type TradeFixture = { businessDate: string; lotId: string; availableQty: number; eligibleBuyerId: string };

/** A 下見済 lot with stock and an eligible buyer on the current (未締め) business day, as ROLE-003 sees them. */
export async function findTradeFixture(cookie: string): Promise<TradeFixture> {
  const options = dataOf<TradeOptions>(await apiRequest("/api/trades/options", { cookie }), "trade options");
  const lot = preferCode(options.lots, (row) => row.lot_code, FIXTURE.currentLot, (row) => row.available_qty > 0);
  const buyer = preferCode(options.buyers, (row) => row.code, FIXTURE.eligibleBuyer, () => true);
  if (!options.business_date || options.day_status !== "未締め" || !lot || !buyer) {
    throw new Error(`no tradable lot / eligible buyer on the current day: ${JSON.stringify(options)}`);
  }
  return { businessDate: options.business_date, lotId: lot.id, availableQty: lot.available_qty, eligibleBuyerId: buyer.id };
}

/** Status of a business day as ROLE-003 sees it (trade options of that date). */
export async function readDayStatus(cookie: string, date: string): Promise<string | null> {
  const path = `/api/trades/options?business_date=${date}`;
  return dataOf<TradeOptions>(await apiRequest(path, { cookie }), "day status").day_status;
}

/** A buyer-type participant whose effective status on the current day is `status`. */
export async function findBuyerWithStatus(cookie: string, status: "失効" | "一時停止"): Promise<string> {
  const path = `/api/participants?status=${encodeURIComponent(status)}`;
  const rows = dataOf<{ id: string; code: string; type: string; effective_status: string }[]>(await apiRequest(path, { cookie }), "participants");
  const fixture = status === "失効" ? FIXTURE.expiredBuyer : FIXTURE.suspendedBuyer;
  const buyer = preferCode(rows, (row) => row.code, fixture, (row) => BUYER_TYPES.includes(row.type) && row.effective_status === status);
  if (!buyer) throw new Error(`no buyer-type participant with effective status ${status}`);
  return buyer.id;
}

/** Current available quantity of a lot (lot detail). */
export async function readAvailableQty(cookie: string, lotId: string): Promise<number> {
  return dataOf<{ available_qty: number }>(await apiRequest(`/api/lots/${lotId}`, { cookie }), "lot detail").available_qty;
}

type DeliveryRow = { id: string; trade_code: string; status: string; remaining_qty: number };

export type DeliveryFixture = { id: string; remainingQty: number; dayLocked: boolean };

/**
 * A delivery of `date` (omit = current day; a date = the locked-day fixture) as ROLE-004 sees it,
 * preferably one that is not 完了 and still has quantity left; with the day's lock flag.
 */
export async function findDelivery(cookie: string, date?: string): Promise<DeliveryFixture> {
  const list = dataOf<{ rows: DeliveryRow[] }>(
    await apiRequest(date ? `/api/deliveries?date=${date}` : "/api/deliveries", { cookie }),
    "delivery list",
  );
  const fixture = date ? FIXTURE.lockedDayTrade : FIXTURE.currentDayTrade;
  const open = (item: DeliveryRow) => item.status !== "完了" && item.remaining_qty > 0;
  const row = preferCode(list.rows, (item) => item.trade_code, fixture, open) ?? list.rows[0];
  if (!row) throw new Error(`no delivery on ${date ?? "the current day"}`);
  const detail = dataOf<{ day_locked: boolean }>(await apiRequest(`/api/deliveries/${row.id}`, { cookie }), "delivery detail");
  return { id: row.id, remainingQty: row.remaining_qty, dayLocked: detail.day_locked };
}

/** `qty + 1` without float noise (quantities have at most one decimal, numeric(12,1)). */
export function oneMoreThan(qty: number): number {
  return Math.round((qty + 1) * 10) / 10;
}
