import { z } from "zod";

/** Login form / POST /api/auth/login body. Shared by the form and the route (SCR-Login §6). */
export const loginSchema = z.object({
  email: z.string().trim().min(1, "Hãy nhập email").pipe(z.email("Email không hợp lệ")),
  password: z.string().min(1, "Hãy nhập mật khẩu"),
});

export type LoginInput = z.infer<typeof loginSchema>;
