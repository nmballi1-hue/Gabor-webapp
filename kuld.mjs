// Uzenet vagy otlet kuldese a kozos webappba, parancssorbol.
// A belepesi adatok a .env fajlban allnak (nincs a git-ben):
//   WEBAPP_URL=https://gabor-webapp.pages.dev
//   WEBAPP_USER=gabor
//   WEBAPP_PASSWORD=...
// Hasznalat:
//   node kuld.mjs uzenet "Az uzenet szovege"
//   node kuld.mjs otlet "Az otlet cime" "Reszletek (nem kotelezo)"
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const envPath = fileURLToPath(new URL(".env", import.meta.url));
let env = {};
try {
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
} catch {
  console.error("Nincs .env fajl a kuld.mjs mellett."); process.exit(1);
}
const base = (env.WEBAPP_URL || "https://gabor-webapp.pages.dev").replace(/\/$/, "");
if (!env.WEBAPP_USER || !env.WEBAPP_PASSWORD) { console.error("A .env-ben add meg: WEBAPP_USER es WEBAPP_PASSWORD"); process.exit(1); }

const [mit, a, b = ""] = process.argv.slice(2);
if (!["uzenet", "otlet"].includes(mit) || !a) {
  console.error('Hasznalat: node kuld.mjs uzenet "szoveg"  |  node kuld.mjs otlet "cim" "reszletek"'); process.exit(1);
}

const login = await fetch(base + "/api/login", {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ username: env.WEBAPP_USER, password: env.WEBAPP_PASSWORD }),
});
if (!login.ok) { console.error("Belepes sikertelen:", login.status, await login.text()); process.exit(1); }
const cookie = (login.headers.get("set-cookie") || "").split(";")[0];

const [path, payload] = mit === "uzenet" ? ["/api/messages", { body: a }] : ["/api/ideas", { title: a, body: b }];
const r = await fetch(base + path, {
  method: "POST", headers: { "Content-Type": "application/json", Cookie: cookie }, body: JSON.stringify(payload),
});
const txt = await r.text();
if (!r.ok) { console.error("Kuldes sikertelen:", r.status, txt); process.exit(1); }
console.log(mit === "uzenet" ? "Uzenet elkuldve." : "Otlet elmentve.");
