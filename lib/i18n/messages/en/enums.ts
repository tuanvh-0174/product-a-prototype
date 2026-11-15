// REVIEW: AI-drafted translation, not yet reviewed by a native speaker.
import type { Messages } from "../../types";

/**
 * Approved glossary (user, 2026-11-14): one English gloss per domain term, reused in P4-P6.
 * ja keeps the original terms; the stored DB values never change.
 *
 *   Stored value | en                       | note
 *   -------------+--------------------------+------------------------
 *   卸売業者     | Wholesaler               | participant type
 *   仲卸         | Intermediate wholesaler  | participant type
 *   売買参加者   | Authorized buyer         | participant type
 *   買出人       | Retail buyer             | participant type
 *   有効         | Active                   | participant status
 *   一時停止     | Suspended                | participant status
 *   失効         | Expired                  | participant status
 *   市場登録     | Market registration      | participant basis
 *   許可         | Permit                   | participant basis
 *   承認         | Approval                 | participant basis
 *   登録         | Registration             | participant basis
 *   付与         | Granted                  | role status
 *   停止         | Suspended                | role status
 *   受付         | Received                 | lot status (P4)
 *   下見済       | Appraised                | lot status (P4)
 *   確定         | Sold out                 | lot status (P4: available quantity reached 0)
 *   case         | case                     | lot unit (P4; kg stays kg)
 *   相対         | Negotiated               | trade kind (P5)
 *   せり         | Auction                  | trade kind (P5)
 *   待機中       | Waiting                  | delivery status (P5)
 *   引渡し中     | Delivering               | delivery status (P5)
 *   完了         | Delivered                | delivery status (P5)
 */

export const enums: Messages["enums"] = {
  participantType: {
    "卸売業者": "Wholesaler",
    "仲卸": "Intermediate wholesaler",
    "売買参加者": "Authorized buyer",
    "買出人": "Retail buyer",
  },
  participantStatus: {
    "有効": "Active",
    "一時停止": "Suspended",
    "失効": "Expired",
  },
  participantBasis: {
    "市場登録": "Market registration",
    "許可": "Permit",
    "承認": "Approval",
    "登録": "Registration",
  },
  roleStatus: {
    "付与": "Granted",
    "停止": "Suspended",
  },
  lotStatus: {
    "受付": "Received",
    "下見済": "Appraised",
    "確定": "Sold out",
  },
  unit: {
    case: "case",
    kg: "kg",
  },
  tradeKind: {
    "相対": "Negotiated",
    "せり": "Auction",
  },
  deliveryStatus: {
    "待機中": "Waiting",
    "引渡し中": "Delivering",
    "完了": "Delivered",
  },
  dayStatus: {
    "未締め": "Open",
    "締め済み": "Locked",
  },
  reconciliationStatus: {
    "暫定": "Provisional",
  },
};
