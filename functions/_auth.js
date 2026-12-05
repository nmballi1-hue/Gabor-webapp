const COOKIE = "session";
// Browsers cap cookies at 400 days; /api/me renews it on every page load
const MAX_AGE = 60 * 60 * 24 * 400;
const enc = new TextEncoder();

function b64url(buf) {
  return btoa(String.fromCharCode(...new Uint8Array(buf)))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function hmac(secret, data) {
  const key = await crypto.subtle.importKey(
    "raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  return b64url(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
}

// Constant-time string comparison
function safeEqual(a, b) {
  const x = enc.encode(a), y = enc.encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

export function parseUsers(env) {
  const users = {};
  for (const pair of (env.USERS || "").split(",")) {
    const i = pair.indexOf(":");
    if (i > 0) users[pair.slice(0, i).trim().toLowerCase()] = pair.slice(i + 1).trim();
  }
  return users;
}

export function checkPassword(env, username, password) {
  const users = parseUsers(env);
  const name = String(username || "").trim().toLowerCase();
  const expected = users[name];
  if (expected === undefined) {
    safeEqual(String(password || ""), "dummy-password-value");
    return null;
  }
  return safeEqual(String(password || ""), expected) ? name : null;
}

export async function makeSessionCookie(env, username) {
  if (!env.SESSION_SECRET) throw new Error("SESSION_SECRET is not set");
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  const payload = `${username}.${exp}`;
  const sig = await hmac(env.SESSION_SECRET, payload);
  return `${COOKIE}=${payload}.${sig}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${MAX_AGE}`;
}

export function clearSessionCookie() {
  return `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

export async function getUser(request, env) {
  if (!env.SESSION_SECRET) return null;
  const cookie = request.headers.get("Cookie") || "";
  const m = cookie.match(/(?:^|;\s*)session=([^;]+)/);
  if (!m) return null;
  const parts = m[1].split(".");
  if (parts.length !== 3) return null;
  const [user, exp, sig] = parts;
  if (!safeEqual(sig, await hmac(env.SESSION_SECRET, `${user}.${exp}`))) return null;
  if (Number(exp) < Date.now() / 1000) return null;
  // A user removed from USERS loses access immediately
  if (!(user in parseUsers(env))) return null;
  return user;
}

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...headers },
  });
}
