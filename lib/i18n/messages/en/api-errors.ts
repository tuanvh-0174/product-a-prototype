// REVIEW: AI-drafted translation, not yet reviewed by a native speaker.
import type { Messages } from "../../types";

export const apiErrors: Messages["apiErrors"] = {
  UNAUTHENTICATED: "You are not signed in or your session has expired",
  FORBIDDEN: "You do not have permission to use this function",
  NOT_FOUND: "Data not found",
  CONFLICT: "The data is a duplicate or was just changed by someone else",
  INVALID_STATE: "The current status does not allow this action",
  VALIDATION_FAILED: "Invalid data",
  INTERNAL_ERROR: "Something went wrong, please try again",
  INVALID_CREDENTIALS: "Incorrect email or password",
  NO_ACTIVE_ROLE: "This account has no effective role",
  CODE_TAKEN: "This code is already in use",
  EMAIL_TAKEN: "This email is already in use",
  NO_OPEN_BUSINESS_DAY: "No business day is open (未締め), so the reference date cannot be determined",
  ROLE_ALREADY_GRANTED: "This account already has that role",
  ROLE_STATUS_UNCHANGED: "The role is already in this status",
  STALE: "The profile has been changed, please reload",
  EXPIRED_USE_REINSTATE: "The profile has expired, use Reinstate",
  SELF_ROLE_CHANGE: "Another administrator must do this",
  TRANSITION_NOT_ALLOWED: "The current status does not allow this action",
  DAY_NOT_OPEN: "No business day is open, so lots cannot be received",
  INVALID_WHOLESALER: "Invalid wholesaler",
  LOT_FINALIZED: "The lot is sold out, so no appraisal can be recorded",
  STALE_LOT: "Someone else has just recorded an appraisal for this lot; check the current result",
  AUTH_UNAVAILABLE: "Could not sign in, please try again",
  NETWORK_ERROR: "Could not reach the server, please try again",
  UNKNOWN: "Could not load the data, please try again",
};

export const apiDetails: Messages["apiDetails"] = {
  bodyNotJson: "The request must be sent as JSON",
  bodyUnreadable: "The submitted data could not be read",
  participantNotFound: "Profile not found",
  accountNotFound: "Account not found",
  roleNotFound: "The account does not have this role",
  weakPassword: "The password is too weak, choose another one",
  accountCreateFailed: "Could not create the account, please try again",
  transitionSame: "The profile is already {status}; you cannot {action} it",
  transitionFrom: "Cannot change from {from} to {to}",
};
