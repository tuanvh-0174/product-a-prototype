import { z } from "zod";

/**
 * F007 A1 query. BR-002: a malformed date is 400 INVALID_DATE (the route answers it before any
 * database call); a well-formed date without a business_days row is 422 NO_BUSINESS_DAY from
 * daily_report (migration 0018).
 */
export const reportDateSchema = z.iso.date();
