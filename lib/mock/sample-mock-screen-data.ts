/**
 * The ONLY static sample data of the app (BR-006, FR-002): the five CAP-03 mock screens and the A6
 * sample CSV read it, nothing else does. Every value here is fictional and never written anywhere.
 * Codes use the MB- / MT- / ADJ- prefixes so they cannot be mistaken for real participants or
 * trades. Labels and statuses are shown through the `mock` catalog, not stored as text here.
 */

export type MockAdjustmentStatus = "pending" | "approved" | "rejected";

/** P1 · trades offered in the "adjustment request" form. */
export const MOCK_TRADES = [
  { code: "MT-0001", item: "マグロ", qty: 20, unit: "case", unitDecimals: 0 },
  { code: "MT-0002", item: "サバ", qty: 40, unit: "case", unitDecimals: 0 },
  { code: "MT-0003", item: "ブリ", qty: 85.5, unit: "kg", unitDecimals: 1 },
] as const;

/** P2 · adjustment requests (one per status). */
export const MOCK_ADJUSTMENTS: readonly {
  id: string;
  tradeCode: string;
  item: string;
  unit: string;
  unitDecimals: number;
  originalQty: number;
  proposedQty: number;
  status: MockAdjustmentStatus;
}[] = [
  { id: "ADJ-0001", tradeCode: "MT-0001", item: "マグロ", unit: "case", unitDecimals: 0, originalQty: 20, proposedQty: 18, status: "pending" },
  { id: "ADJ-0002", tradeCode: "MT-0002", item: "サバ", unit: "case", unitDecimals: 0, originalQty: 40, proposedQty: 38, status: "approved" },
  { id: "ADJ-0003", tradeCode: "MT-0003", item: "ブリ", unit: "kg", unitDecimals: 1, originalQty: 85.5, proposedQty: 80, status: "rejected" },
];

export type MockIncentiveRow = {
  buyerCode: string;
  buyerName: string;
  /** 適格金額 (yen). */
  eligibleAmount: number;
  /** 交付率 (%). */
  rate: number;
  eligible: boolean;
  /** Amount paid out (yen). */
  incentive: number;
  /** Difference carried to the next period (yen). */
  carryOver: number;
};

/** P3 / P4 · 完納奨励金 results per period (YYYY-MM), newest first. */
export const MOCK_INCENTIVE_PERIODS: readonly { period: string; ruleVersion: string; rows: readonly MockIncentiveRow[] }[] = [
  {
    period: "2026-10",
    ruleVersion: "R-2026-04",
    rows: [
      { buyerCode: "MB-001", buyerName: "サンプル水産", eligibleAmount: 1250000, rate: 0.5, eligible: true, incentive: 6250, carryOver: 0 },
      { buyerCode: "MB-002", buyerName: "デモ鮮魚店", eligibleAmount: 830000, rate: 0.3, eligible: true, incentive: 2490, carryOver: -300 },
      { buyerCode: "MB-003", buyerName: "テスト商店", eligibleAmount: 210000, rate: 0, eligible: false, incentive: 0, carryOver: 0 },
    ],
  },
  {
    period: "2026-09",
    ruleVersion: "R-2026-04",
    rows: [
      { buyerCode: "MB-001", buyerName: "サンプル水産", eligibleAmount: 1100000, rate: 0.5, eligible: true, incentive: 5500, carryOver: 0 },
      { buyerCode: "MB-002", buyerName: "デモ鮮魚店", eligibleAmount: 640000, rate: 0.3, eligible: true, incentive: 1920, carryOver: 0 },
    ],
  },
];

/** P5 / A6 · column names of the sample accounting CSV. */
export const MOCK_CSV_COLUMNS = ["business_date", "buyer_code", "buyer_name", "amount", "tax", "total"] as const;

/** A6 · the fixed sample CSV (FR-206: identical on every download). */
export const SAMPLE_ACCOUNTING_CSV = [
  MOCK_CSV_COLUMNS.join(","),
  "2026-11-12,MB-001,Sample Suisan,320000,32000,352000",
  "2026-11-12,MB-002,Demo Sengyo,64000,6400,70400",
  "2026-11-12,MB-003,Test Shoten,30000,3000,33000",
].join("\r\n") + "\r\n";

export const SAMPLE_ACCOUNTING_CSV_FILENAME = "accounting-export-sample.csv";
