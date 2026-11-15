import { BASE_URL } from "./api-request";

/** The 8 demo accounts (README): role{code}@demo.local, one shared DEMO_PASSWORD. */
export type DemoRole = "001" | "002" | "003" | "004" | "005" | "007" | "008" | "009";

/**
 * Signs in through the app's own POST /api/auth/login (the browser's path) and returns the
 * session cookies as a `cookie` header value. The password comes from DEMO_PASSWORD
 * (.env.local or the environment) and is never logged.
 */
export async function loginAsDemoRole(role: DemoRole): Promise<string> {
  const password = process.env.DEMO_PASSWORD;
  if (!password) throw new Error("DEMO_PASSWORD is not set (.env.local or the environment)");

  const response = await fetch(`${BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: `role${role}@demo.local`, password }),
    redirect: "manual",
  });
  if (response.status !== 200) throw new Error(`login as role${role} failed: HTTP ${response.status}`);

  const cookie = response.headers
    .getSetCookie()
    .map((header) => header.split(";", 1)[0])
    .filter((pair) => !pair.endsWith("="))
    .join("; ");
  if (!cookie) throw new Error(`login as role${role} returned no session cookie`);
  return cookie;
}
