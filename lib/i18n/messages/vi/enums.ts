// REVIEW: vi labels for DB values and role names are AI-drafted (the UI used to show the Japanese terms).

export const enums = {
  participantType: {
    "卸売業者": "Nhà bán buôn",
    "仲卸": "Nhà bán buôn trung gian",
    "売買参加者": "Người mua được cấp phép",
    "買出人": "Người mua lẻ",
  },
  participantStatus: {
    "有効": "Hiệu lực",
    "一時停止": "Tạm đình chỉ",
    "失効": "Hết hiệu lực",
  },
  participantBasis: {
    "市場登録": "Đăng ký chợ",
    "許可": "Giấy phép",
    "承認": "Phê duyệt",
    "登録": "Đăng ký",
  },
  roleStatus: {
    "付与": "Đã cấp",
    "停止": "Đình chỉ",
  },
  lotStatus: {
    "受付": "Đã tiếp nhận",
    "下見済": "Đã thẩm định",
    "確定": "Đã chốt hết",
  },
  unit: {
    case: "thùng",
    kg: "kg",
  },
  tradeKind: {
    "相対": "Thương lượng",
    "せり": "Đấu giá",
  },
  deliveryStatus: {
    "待機中": "Chờ giao",
    "引渡し中": "Đang giao",
    "完了": "Đã giao xong",
  },
  dayStatus: {
    "未締め": "Chưa khoá",
    "締め済み": "Đã khoá",
  },
  reconciliationStatus: {
    "暫定": "Tạm (暫定)",
  },
};
