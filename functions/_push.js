// Web Push (VAPID, RFC 8292) adat nelkul: a szerver csak "csenget", a service worker a /api/dd/kereses-bol
// olvassa ki, mi lett kesz (igy nem kell a push-uzenetet titkositani). Kulcsok (Cloudflare-titok / .dev.vars):
//   VAPID_PUBLIC  - a nyilvanos kulcs, base64url (65 bajt, 0x04 + x + y) - a bongeszo ezzel iratkozik fel
//   VAPID_PRIVATE - a privat kulcs d resze, base64url (32 bajt)          - csak a szerveren
// Ha nincs megadva, a szerver elso hasznalatkor maga general egy kulcsparat, es a D1-ben (dd_kulcs) tartja.
// Kezi generalas (ha megis titokba tennetek): node figyelo/vapid_kulcs.mjs
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const b64uBe = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));

// A kulcspar: a Cloudflare-titok, ha van; kulonben a D1 dd_kulcs tablaja (ha nincs, most general egyet).
export async function vapidKulcs(env) {
  if (env.VAPID_PUBLIC && env.VAPID_PRIVATE) return { pub: env.VAPID_PUBLIC, priv: env.VAPID_PRIVATE };
  const olvas = async () => {
    const { results } = await env.DB.prepare("SELECT nev, ertek FROM dd_kulcs WHERE nev IN ('vapid_public', 'vapid_private')").all();
    const m = Object.fromEntries(results.map((r) => [r.nev, r.ertek]));
    return m.vapid_public && m.vapid_private ? { pub: m.vapid_public, priv: m.vapid_private } : null;
  };
  const van = await olvas();
  if (van) return van;
  const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const pub = b64u(await crypto.subtle.exportKey("raw", kp.publicKey));
  const priv = (await crypto.subtle.exportKey("jwk", kp.privateKey)).d;
  await env.DB.batch([   // ha kozben mas is generalt, az elso marad (INSERT OR IGNORE), es azt olvassuk vissza
    env.DB.prepare("INSERT OR IGNORE INTO dd_kulcs (nev, ertek) VALUES ('vapid_public', ?)").bind(pub),
    env.DB.prepare("INSERT OR IGNORE INTO dd_kulcs (nev, ertek) VALUES ('vapid_private', ?)").bind(priv),
  ]);
  return olvas();
}

async function vapidJwt(k, aud) {
  const pub = b64uBe(k.pub);
  const kulcs = await crypto.subtle.importKey("jwk", {
    kty: "EC", crv: "P-256", d: k.priv, x: b64u(pub.slice(1, 33)), y: b64u(pub.slice(33, 65)), ext: true,
  }, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const enc = (o) => b64u(new TextEncoder().encode(JSON.stringify(o)));
  const alairando = `${enc({ typ: "JWT", alg: "ES256" })}.${enc({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: "https://gabor-webapp.pages.dev" })}`;
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, kulcs, new TextEncoder().encode(alairando));
  return `${alairando}.${b64u(sig)}`;
}

// Csenget mindenkinek, aki feliratkozott (ki: csak az o feliratkozasai); a lejart feliratkozast (404/410) torli.
// Visszaad: {kuldve, hiba, reszletek: [{szolgaltato, status, valasz}]} - a Proba-ertesites gomb ezt mutatja.
export async function pushMindenkinek(env, ki = null) {
  const k = await vapidKulcs(env);
  const { results } = await (ki ? env.DB.prepare("SELECT endpoint FROM dd_push WHERE ki = ?").bind(ki) : env.DB.prepare("SELECT endpoint FROM dd_push")).all();
  let kuldve = 0, hiba = 0;
  const reszletek = [];
  for (const { endpoint } of results) {
    const szolgaltato = new URL(endpoint).host;
    try {
      const jwt = await vapidJwt(k, new URL(endpoint).origin);
      const r = await fetch(endpoint, { method: "POST", headers: { Authorization: `vapid t=${jwt}, k=${k.pub}`, TTL: "86400", Urgency: "high", "Content-Length": "0" } });
      if (r.status === 404 || r.status === 410) await env.DB.prepare("DELETE FROM dd_push WHERE endpoint = ?").bind(endpoint).run();
      if (r.ok) kuldve++; else hiba++;
      reszletek.push({ szolgaltato, status: r.status, valasz: r.ok ? "" : (await r.text().catch(() => "")).slice(0, 300) });
    } catch (e) { hiba++; reszletek.push({ szolgaltato, status: 0, valasz: String(e && e.message || e).slice(0, 300) }); }
  }
  return { kuldve, hiba, reszletek };
}
