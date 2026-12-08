// Web Push (VAPID, RFC 8292) adat nelkul: a szerver csak "csenget", a service worker a /api/dd/kereses-bol
// olvassa ki, mi lett kesz (igy nem kell a push-uzenetet titkositani). Kulcsok (Cloudflare-titok / .dev.vars):
//   VAPID_PUBLIC  - a nyilvanos kulcs, base64url (65 bajt, 0x04 + x + y) - a bongeszo ezzel iratkozik fel
//   VAPID_PRIVATE - a privat kulcs d resze, base64url (32 bajt)          - csak a szerveren
// Generalas: node figyelo/vapid_kulcs.mjs
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const b64uBe = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));

async function vapidJwt(env, aud) {
  const pub = b64uBe(env.VAPID_PUBLIC);
  const kulcs = await crypto.subtle.importKey("jwk", {
    kty: "EC", crv: "P-256", d: env.VAPID_PRIVATE, x: b64u(pub.slice(1, 33)), y: b64u(pub.slice(33, 65)), ext: true,
  }, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const enc = (o) => b64u(new TextEncoder().encode(JSON.stringify(o)));
  const alairando = `${enc({ typ: "JWT", alg: "ES256" })}.${enc({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: "https://gabor-webapp.pages.dev" })}`;
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, kulcs, new TextEncoder().encode(alairando));
  return `${alairando}.${b64u(sig)}`;
}

export const pushVan = (env) => !!(env.VAPID_PUBLIC && env.VAPID_PRIVATE);

// Mindenkinek csenget, aki feliratkozott; a lejart feliratkozast (404/410) torli. Visszaad: {kuldve, hiba}.
export async function pushMindenkinek(env) {
  if (!pushVan(env)) return { kuldve: 0, hiba: 0, nincs_kulcs: true };
  const { results } = await env.DB.prepare("SELECT endpoint FROM dd_push").all();
  let kuldve = 0, hiba = 0;
  for (const { endpoint } of results) {
    try {
      const jwt = await vapidJwt(env, new URL(endpoint).origin);
      const r = await fetch(endpoint, { method: "POST", headers: { Authorization: `vapid t=${jwt}, k=${env.VAPID_PUBLIC}`, TTL: "86400", Urgency: "normal", "Content-Length": "0" } });
      if (r.status === 404 || r.status === 410) await env.DB.prepare("DELETE FROM dd_push WHERE endpoint = ?").bind(endpoint).run();
      if (r.ok) kuldve++; else hiba++;
    } catch { hiba++; }
  }
  return { kuldve, hiba };
}
