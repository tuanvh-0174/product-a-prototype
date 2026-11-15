import type { DeliveryStatus } from "@/lib/deliveries/delivery-record";
import type { BusinessDayStatus } from "@/lib/trades/trade-record";
import type { TradeKind } from "@/lib/trades/trade-record";

/**
 * F007 A1 response (GET /api/reports/daily), exactly the jsonb built by daily_report (migration
 * 0018): camelCase keys as in the technical spec. Quantities are per unit (BR-001), amounts in yen
 * without tax. Codes, names and display names only — no contact, no email.
 */

export const LOT_STATUSES = ["受付", "下見済", "確定"] as const;
export type LotStatus = (typeof LOT_STATUSES)[number];

export type DailyReport = {
  date: string;
  day: { status: BusinessDayStatus; lockedBy: string | null; lockedAt: string | null };
  lots: {
    total: number;
    byStatus: Record<LotStatus, number>;
    appraisedCount: number;
    appraisalByResult: { result: string; label: string; count: number }[];
  };
  trades: {
    count: number;
    amount: number;
    byKind: { kind: TradeKind; count: number; amount: number }[];
    byItem: { kind: TradeKind; item: string; unit: string; unitDecimals: number; count: number; qty: number; amount: number }[];
  };
  deliveries: {
    total: number;
    byStatus: Record<DeliveryStatus, number>;
    outstanding: {
      tradeCode: string;
      buyerCode: string;
      buyer: string;
      unit: string;
      unitDecimals: number;
      qty: number;
      delivered: number;
      remaining: number;
      status: DeliveryStatus;
    }[];
  };
  /** Latest version of the day (B27); null = not built yet (DEC-001). */
  reconciliation: {
    exists: true;
    version: number;
    status: string;
    diffCount: number;
    checkedBy: string | null;
    checkedAt: string | null;
    note: string | null;
  } | null;
};
