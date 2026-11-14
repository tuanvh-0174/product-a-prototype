import { z } from "zod";
import { msg } from "@/lib/i18n/zod-issue-message";

const EMAIL_MAX = 254;
const PASSWORD_MAX = 256;

/** Login form / POST /api/auth/login body. Shared by the form and the route (SCR004_Login §6). Messages are catalog keys. */
export const loginSchema = z.object({
  email: z
    .string({ error: msg("validation.emailRequired") })
    .trim()
    .min(1, msg("validation.emailRequired"))
    .max(EMAIL_MAX, msg("validation.emailTooLong"))
    .pipe(z.email(msg("validation.emailInvalid"))),
  password: z
    .string({ error: msg("validation.passwordRequired") })
    .min(1, msg("validation.passwordRequired"))
    .max(PASSWORD_MAX, msg("validation.passwordTooLong")),
});

export type LoginInput = z.infer<typeof loginSchema>;
