// VAPID kulcspar a Web Push-hoz (egyszer kell). Kiirja a ket erteket; a privatot SOHA ne tedd a repoba.
//   VAPID_PUBLIC  -> Cloudflare Pages titok/valtozo (es .dev.vars helyi probahoz)
//   VAPID_PRIVATE -> Cloudflare Pages titok (es .dev.vars)
// Hasznalat: node figyelo/vapid_kulcs.mjs
const { subtle } = globalThis.crypto;
const kp = await subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
const pub = Buffer.from(await subtle.exportKey("raw", kp.publicKey)).toString("base64url");
const jwk = await subtle.exportKey("jwk", kp.privateKey);
console.log(`VAPID_PUBLIC=${pub}\nVAPID_PRIVATE=${jwk.d}`);
