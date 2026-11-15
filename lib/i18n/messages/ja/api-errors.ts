// REVIEW: AI-drafted translation, not yet reviewed by a native speaker.
import type { Messages } from "../../types";

export const apiErrors: Messages["apiErrors"] = {
  UNAUTHENTICATED: "ログインしていないか、セッションの有効期限が切れています",
  FORBIDDEN: "この機能を利用する権限がありません",
  NOT_FOUND: "データが見つかりません",
  CONFLICT: "データが重複しているか、他のユーザーが先に変更しました",
  INVALID_STATE: "現在のステータスではこの操作はできません",
  VALIDATION_FAILED: "データが正しくありません",
  INTERNAL_ERROR: "エラーが発生しました。もう一度お試しください",
  INVALID_CREDENTIALS: "メールアドレスまたはパスワードが正しくありません",
  NO_ACTIVE_ROLE: "アカウントに有効なロールがありません",
  CODE_TAKEN: "このコードは既に使用されています",
  EMAIL_TAKEN: "このメールアドレスは既に使用されています",
  NO_OPEN_BUSINESS_DAY: "未締めの営業日がないため、基準日を特定できません",
  ROLE_ALREADY_GRANTED: "このアカウントには既にそのロールがあります",
  ROLE_STATUS_UNCHANGED: "ロールは既にそのステータスです",
  STALE: "レコードが変更されました。再読み込みしてください",
  EXPIRED_USE_REINSTATE: "失効済みです。「再付与」を使用してください",
  SELF_ROLE_CHANGE: "別の管理者が実施する必要があります",
  TRANSITION_NOT_ALLOWED: "現在のステータスではこの操作はできません",
  DAY_NOT_OPEN: "未締めの営業日がないため、ロットを受け付けできません",
  INVALID_WHOLESALER: "卸売業者が正しくありません",
  LOT_FINALIZED: "ロットは確定済みのため、評価結果を記録できません",
  STALE_LOT: "他のユーザーが先に評価結果を記録しました。現在の結果を確認してください",
  AUTH_UNAVAILABLE: "ログインできませんでした。もう一度お試しください",
  NETWORK_ERROR: "サーバーに接続できません。もう一度お試しください",
  UNKNOWN: "データを取得できません。もう一度お試しください",
};

export const apiDetails: Messages["apiDetails"] = {
  bodyNotJson: "リクエストは JSON 形式で送信してください",
  bodyUnreadable: "送信されたデータを読み取れません",
  participantNotFound: "参加者レコードが見つかりません",
  accountNotFound: "アカウントが見つかりません",
  roleNotFound: "このアカウントにこのロールはありません",
  weakPassword: "パスワードが弱すぎます。別のパスワードを選んでください",
  accountCreateFailed: "アカウントを作成できませんでした。もう一度お試しください",
  transitionSame: "ステータスは既に「{status}」のため、「{action}」はできません",
  transitionFrom: "「{from}」から「{to}」へは変更できません",
};
