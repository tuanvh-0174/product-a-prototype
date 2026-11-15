// REVIEW: AI-drafted translation, not yet reviewed by a native speaker.
import type { Messages } from "../../types";

export const enums: Messages["enums"] = {
  participantType: {
    "卸売業者": "卸売業者",
    "仲卸": "仲卸",
    "売買参加者": "売買参加者",
    "買出人": "買出人",
  },
  participantStatus: {
    "有効": "有効",
    "一時停止": "一時停止",
    "失効": "失効",
  },
  participantBasis: {
    "市場登録": "市場登録",
    "許可": "許可",
    "承認": "承認",
    "登録": "登録",
  },
  roleStatus: {
    "付与": "付与",
    "停止": "停止",
  },
  lotStatus: {
    "受付": "受付",
    "下見済": "下見済",
    "確定": "確定",
  },
  unit: {
    case: "ケース",
    kg: "kg",
  },
  tradeKind: {
    "相対": "相対",
    "せり": "せり",
  },
  deliveryStatus: {
    "待機中": "待機中",
    "引渡し中": "引渡し中",
    "完了": "完了",
  },
  dayStatus: {
    "未締め": "未締め",
    "締め済み": "締め済み",
  },
  reconciliationStatus: {
    "暫定": "暫定",
  },
};
