import { z } from "zod";

const EMAIL_MAX = 254;
const PASSWORD_MAX = 256;

/** Login form / POST /api/auth/login body. Shared by the form and the route (SCR004_Login §6). */
export const loginSchema = z.object({
  email: z
    .string({ error: "Hãy nhập email" })
    .trim()
    .min(1, "Hãy nhập email")
    .max(EMAIL_MAX, "Email quá dài")
    .pipe(z.email("Email không hợp lệ")),
  password: z
    .string({ error: "Hãy nhập mật khẩu" })
    .min(1, "Hãy nhập mật khẩu")
    .max(PASSWORD_MAX, "Mật khẩu quá dài"),
});

export type LoginInput = z.infer<typeof loginSchema>;
