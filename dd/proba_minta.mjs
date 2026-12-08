// Double-Double 8. lepes: a minta lanc vegigjatszasa a helyi D1-en (ket human + Gabor builder agentje).
//   Elotte: npm run dev (http://localhost:8788) es .dev.vars. Inditas: npm run dd:proba:local
//   (az torli a helyi dd_* adatot, ujrairja a minta lancot, aztan ezt futtatja). Elesben SOHA.
// A 9. lepes (push) human:gabor: a proba ott megall, a lanc fut, a tobbi 8 lepes jovahagyva.
import { readFileSync } from "node:fs";
const BASE = process.env.DD_BASE || "http://localhost:8788";
const vars = readFileSync(new URL("../.dev.vars", import.meta.url), "utf8");
const users = Object.fromEntries(vars.match(/^USERS=(.*)$/m)[1].split(",").map((p) => p.trim().split(":")));
const cookies = {};
async function belep(nev) {
  const r = await fetch(BASE + "/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username: nev, password: users[nev] }) });
  cookies[nev] = r.headers.get("set-cookie").split(";")[0];
  return r.status;
}
async function h(nev, mod, ut, b) {
  const r = await fetch(BASE + ut, { method: mod, headers: { "content-type": "application/json", cookie: cookies[nev] || "" }, body: b ? JSON.stringify(b) : undefined });
  let j; try { j = await r.json(); } catch { j = null; }
  return { s: r.status, j };
}
async function a(token, mod, ut, b) {
  const r = await fetch(BASE + ut, { method: mod, headers: { "content-type": "application/json", authorization: "Bearer " + token }, body: b ? JSON.stringify(b) : undefined });
  let j; try { j = await r.json(); } catch { j = null; }
  return { s: r.status, j };
}
let hibak = 0;
function var_(nev, felt, info = "") {
  console.log((felt ? "  ok   " : "  HIBA ") + nev + (felt ? "" : "  " + JSON.stringify(info).slice(0, 300)));
  if (!felt) hibak++;
}
const vege = () => { console.log(hibak ? `${hibak} HIBA` : "MIND RENDBEN"); process.exitCode = hibak ? 1 : 0; };

await belep("gabor"); await belep("daniel");
const L = "DD-2026-12-06-01";
const T = (ki, kod, cel_id, x = {}) => h(ki, "POST", "/api/dd/trigger", { kod, cel_id, ...x });
let r;
r = await h("gabor", "POST", "/api/dd/agent", { fo_feladatkor: "builder" });
var_("Gabor builder agentje", r.s === 201 && r.j.agent.id === "gabor-builder", r);
const gabor = r.j.token;
r = await h("daniel", "POST", "/api/dd/agent", { fo_feladatkor: "orchestrator" });
var_("Dani orchestrator agentje", r.s === 201 && r.j.agent.id === "dani-orchestrator", r);
const tok = { gabor, dani: r.j.token };

r = await T("gabor", "T_INDIT", L); var_("T_INDIT", r.s === 200, r);
r = await h("gabor", "GET", `/api/dd/lanc/${L}`);
var_("a lanc fut, resztvevok rogzitve", r.j.lanc.allapot === "fut" && r.j.lanc.agent_gabor === "gabor-builder" && r.j.lanc.agent_dani === "dani-orchestrator", r.j.lanc);

// tervezes: Dani beleszol, uj lepcso, Gabor: eleg
r = await T("daniel", "T_BELESZOL", L, { indoklas: "a 7. lepes (felulet) a 4. utan mehet, nem kell a 6-ra varnia" }); var_("Dani beleszol", r.s === 200, r);
r = await T("gabor", "T_KOV_LEPCSO", L); var_("kovetkezo lepcso", r.s === 200, r);
r = await a(tok.gabor, "GET", "/api/dd/agent/allapot"); var_("az agent latja: tervezesben reflektal, semmi nem indithato", r.j.lanc.szerep === "reflektal" && r.j.sajat_lepesek.every((l) => !l.indithato), r.j.lanc);
let kurzor = r.j.kurzor;
r = await T("gabor", "T_ELEG", L); var_("eleg, johet a beallitas", r.s === 200 && r.j.lanc.aktualis_stadium === "beallitas", r);

// beallitas: a 9. lepes (push) human:gabor-e, mert csak Gabor hagyhatja jova az elesitest
r = await h("gabor", "PATCH", `/api/dd/lepes/${L}/F9`, { vegrehajto: "human:gabor", kesz_ha: "Gabor kimondott jovahagyasaval pusholva, a deploy zold" });
var_("F9 vegrehajtoja human:gabor (PATCH a beallitasban)", r.s === 200 && r.j.lepes.vegrehajto === "human:gabor", r);
r = await T("gabor", "T_JOVAHAGY", L); var_("Gabor jovahagyja: egy jovahagyas", r.j.hova === "egy jovahagyas", r);
r = await a(tok.gabor, "POST", `/api/dd/agent/lepes/${L}/F1`, { allapot: "fut" }); var_("jovahagyas elott az agent nem indulhat", r.s === 409, r);
r = await T("daniel", "T_JOVAHAGY", L); var_("Dani jovahagyja: indul a fejlesztes", r.s === 200 && r.j.lanc.aktualis_stadium === "fejlesztes", r);

// fejlesztes: az agent-ciklus (a valodi agent 10 mp-enkent kerdez; itt gyorsitva)
const sorrend = [];
let vesztJatszott = false;
for (let kor = 0; kor < 40; kor++) {
  r = await a(tok.gabor, "GET", `/api/dd/agent/allapot?utan=${kurzor}`);
  kurzor = r.j.kurzor;
  if (r.j.vesz || r.j.stop) { await T("daniel", "T_VESZ_VEGE", L, { indoklas: "folytassuk" }); continue; }
  const indul = r.j.sajat_lepesek.filter((l) => l.indithato);
  const fut = r.j.sajat_lepesek.filter((l) => l.allapot === "fut");
  if (!indul.length && !fut.length) {
    const t = (await h("gabor", "GET", `/api/dd/lanc/${L}`)).j;
    const f9 = t.lepesek.find((l) => l.id === `${L}/F9`);
    if (f9.allapot === "tervezett" && t.lepesek.filter((l) => l.id !== f9.id).every((l) => l.allapot === "jovahagyva")) break;
    if (t.lanc.allapot === "kesz") break;
    continue;
  }
  for (const l of indul) {
    const w = await a(tok.gabor, "POST", `/api/dd/agent/lepes/${encodeURIComponent(l.id)}`, { allapot: "fut" });
    if (w.s !== 200 && !(vesztJatszott && /Veszleallitas/.test(w.j?.error || ""))) var_(`${l.id} indul`, false, w);
    if (l.id.endsWith("/F5") && !vesztJatszott) {
      vesztJatszott = true;
      const v = await T("daniel", "T_VESZ", L);
      var_("veszleallito futo lepes kozben", v.s === 200 && v.j.lepesek.find((x) => x.id === l.id).allapot === "felfuggesztve", v);
      const w2 = await a(tok.gabor, "POST", `/api/dd/agent/lepes/${encodeURIComponent(l.id)}`, { allapot: "kesz" });
      var_("vesz alatt az agent irasa elutasitva", w2.s === 409, w2);
    }
  }
  for (const l of fut) {
    const w = await a(tok.gabor, "POST", `/api/dd/agent/lepes/${encodeURIComponent(l.id)}`, { allapot: "kesz", kimenet: `helyi proba: ${l.cim}` });
    if (w.s !== 200) { var_(`${l.id} kesz`, false, w); continue; }
    sorrend.push(l.id.split("/").pop());
    const ok = await T("gabor", "T_OK_COMMIT", l.id);
    if (ok.s !== 200) var_(`${l.id} OK/Commit`, false, ok);
  }
  await a(tok.gabor, "POST", "/api/dd/agent/jel", {});
}
console.log("  az agent sorrendje:", sorrend.join(" "));
const poz = (x) => sorrend.indexOf(x);
var_("az agent 8 lepest csinalt meg", sorrend.length === 8, sorrend);
var_("a var_ra sorrend tartva (F4 < F5 < F6 < F8, F4 < F7 < F8)",
  poz("F1") < poz("F2") && poz("F2") < poz("F3") && poz("F3") < poz("F4") && poz("F4") < poz("F5") && poz("F5") < poz("F6") && poz("F4") < poz("F7") && poz("F6") < poz("F8") && poz("F7") < poz("F8"), sorrend);
var_("a veszleallitas lejatszva", vesztJatszott);

// F9 (push) human:gabor: itt csak megallunk - a lanc a 9. lepesnel var Gaborra
r = await h("gabor", "GET", `/api/dd/lanc/${L}`);
const f9 = r.j.lepesek.find((l) => l.id === `${L}/F9`);
var_("a lanc a 9. lepesnel (push) all: fut, F9 tervezett, a tobbi jovahagyva", r.j.lanc.allapot === "fut" && f9.allapot === "tervezett" && r.j.lepesek.filter((l) => l.allapot === "jovahagyva").length === 8, r.j.lepesek.map((l) => l.allapot));
const ev = r.j.esemenyek;
console.log(`  naplo: ${ev.length} (utolso 500-bol) - elutasitva: ${ev.filter((e) => e.eredmeny === "elutasitva").length}`);
// Otlet -> Muhely (sema 5): otletenkent legfeljebb egy lanc, folytatasi pont, eredet-jeloles
r = await h("gabor", "POST", "/api/ideas", { title: "Proba otlet a Muhelyhez", body: "Ez az elso mondat a cel. Ez mar nem." });
const otlet = r.j.idea.id;
r = await h("gabor", "POST", `/api/dd/otlet/${otlet}`);
var_("otlet megnyitasa: uj lanc, cel az elso mondat", r.s === 201 && r.j.uj === true, r);
const OL = r.j.lanc_id;
r = await h("daniel", "POST", `/api/dd/otlet/${otlet}`);
var_("masodszor (Dani): ugyanaz a lanc", r.s === 200 && r.j.uj === false && r.j.lanc_id === OL, r);
r = await h("gabor", "GET", "/api/ideas");
var_("az otletek listaja tudja a lancot", r.j.ideas.find((i) => i.id === otlet)?.lanc_id === OL, r.j.ideas?.[0]);
r = await h("gabor", "GET", `/api/dd/lanc/${OL}`);
var_("a lanc tudja az otletet, cel = az elso mondat, nincs lepes", r.j.otlet?.id === otlet && r.j.lanc.cel === "Ez az elso mondat a cel." && r.j.folytatas?.ok === "nincs_lepes", { otlet: r.j.otlet, cel: r.j.lanc.cel, f: r.j.folytatas });
const lepesB = (cim, x = {}) => ({ lanc_id: OL, stadium: "tervezes", cim, mit: cim, hol: "public/index.html", kesz_ha: "latszik", vegrehajto: "agent:gabor-builder", ...x });
r = await h("gabor", "POST", "/api/dd/lepes", lepesB("humán lepes"));
var_("humán feluletrol: eredet prompt ✎", r.s === 201 && r.j.lepes.eredet === "prompt", r);
r = await a(tok.gabor, "POST", "/api/dd/lepes", lepesB("agent lepes", { hol: "functions/_dd.js" }));
var_("agent-tokennel: eredet auto ⚙", r.s === 201 && r.j.lepes.eredet === "auto", r);
const autoId = r.j.lepes?.id;
r = await a(tok.gabor, "POST", "/api/dd/lepes", lepesB("kibontas", { eredet: "vegyes" }));
var_("agent megadhatja: vegyes ⇄", r.s === 201 && r.j.lepes.eredet === "vegyes", r);
r = await a(tok.dani, "POST", "/api/dd/lepes", lepesB("idegen"));
var_("nem resztvevo agent nem irhat a lancba", r.s === 403, r);
r = await h("gabor", "POST", "/api/dd/lepes", lepesB("rossz", { eredet: "valami" }));
var_("ismeretlen eredet elutasitva", r.s === 400, r);
r = await h("gabor", "PATCH", `/api/dd/lepes/${autoId}`, { mit: "Gabor atirta" });
var_("agent-lepest ember ir at: auto -> vegyes", r.s === 200 && r.j.lepes.eredet === "vegyes", r);
r = await h("gabor", "GET", `/api/dd/lanc/${OL}`);
var_("folytatas: a nem inditott lancban az elso nyitott lepes", r.j.folytatas?.lepes_id === `${OL}/T1` && r.j.folytatas.ok === "nyitott", r.j.folytatas);
r = await T("gabor", "T_INDIT", OL);
r = await T("daniel", "T_BELESZOL", autoId, { indoklas: "kontextus a lepeshez" });
var_("beleszolas a lepesre (ℹ, a naploban)", r.s === 200, r);
r = await h("gabor", "GET", `/api/dd/lanc/${OL}`);
var_("folytatas inditas utan: a kovetkezo indithato lepes", r.j.folytatas?.lepes_id === `${OL}/T1` && r.j.folytatas.ok === "kovetkezo", r.j.folytatas);
r = await a(tok.gabor, "POST", `/api/dd/agent/lepes/${encodeURIComponent(OL + "/T2")}`, { allapot: "fut" });
r = await h("gabor", "GET", `/api/dd/lanc/${OL}`);
var_("folytatas: a futo lepes", r.j.folytatas?.lepes_id === `${OL}/T2` && r.j.folytatas.ok === "fut", r.j.folytatas);
// A figyelo tervez (@claude tervezd): a gazda orchestratora a lancba irhat, ha a lancban a gazda buildere all
r = await h("gabor", "POST", "/api/dd/agent", { fo_feladatkor: "orchestrator" });
var_("Gabor orchestrator agentje (a figyelo)", r.s === 201 && r.j.agent.id === "gabor-orchestrator", r);
const orch = r.j.token;
r = await a(orch, "POST", "/api/dd/lepes", { lanc_id: OL, stadium: "tervezes", cim: "figyelo terve", mit: "terv", hol: "figyelo/",
  kesz_ha: "kesz", vegrehajto: "human:gabor", var_ra: [`${OL}/T1`] });
var_("a gazda orchestratora lepest vesz fel: tervezett, ⚙", r.s === 201 && r.j.lepes.allapot === "tervezett" && r.j.lepes.eredet === "auto", r);
// A figyelo fejleszt (@claude fejleszd): a gazda orchestratora a gazda lepeset viszi tervezett -> fut -> kesz
r = await a(orch, "POST", "/api/dd/lepes", { lanc_id: OL, stadium: "tervezes", cim: "figyelo fejleszti", mit: "m", hol: "figyelo/",
  kesz_ha: "kesz", vegrehajto: "human:gabor" });
const fl = r.j.lepes.id;
r = await a(tok.dani, "POST", `/api/dd/agent/lepes/${encodeURIComponent(fl)}`, { allapot: "fut" });
var_("mas gazda orchestratora nem viheti Gabor lepeset", r.s === 403, r);
r = await a(orch, "POST", `/api/dd/agent/lepes/${encodeURIComponent(fl)}`, { allapot: "fut" });
var_("Gabor orchestratora inditja (human:gabor lepes)", r.s === 200 && r.j.lepes.allapot === "fut", r);
r = await a(orch, "POST", `/api/dd/agent/lepes/${encodeURIComponent(fl)}`, { allapot: "kesz", kimenet: "abc1234 · proba RENDBEN" });
var_("kesz, kimenettel", r.s === 200 && r.j.lepes.allapot === "kesz" && r.j.lepes.kimenet.startsWith("abc1234"), r);
// Browser agent: Web search modul (dd_kereses) - human felveszi, a figyelo elviszi es visszairja; push-feliratkozas
r = await h("gabor", "POST", "/api/dd/kereses", { kerdes: "proba kerdes", modell: "haiku" });
var_("uj kereses: var", r.s === 201 && r.j.kereses.allapot === "var", r);
const kid = r.j.kereses.id;
r = await h("gabor", "POST", "/api/dd/kereses", { kerdes: "x", modell: "opus" });
var_("ismeretlen modell elutasitva", r.s === 400, r);
r = await a(orch, "GET", "/api/dd/agent/kereses");
var_("a figyelo elviszi: fut", r.s === 200 && r.j.kereses?.id === kid && r.j.kereses.allapot === "fut", r);
r = await a(orch, "GET", "/api/dd/agent/kereses");
var_("masodszor nincs mit elvinni", r.s === 200 && r.j.kereses === null, r);
r = await a(tok.dani, "POST", "/api/dd/agent/kereses", { id: kid, allapot: "kesz", eredmeny: "x" });
var_("mas agent nem irhatja vissza", r.s === 409, r);
r = await a(orch, "POST", "/api/dd/agent/kereses", { id: kid, allapot: "kesz", eredmeny: "osszefoglalo", linkek: [{ cim: "A", url: "https://example.com" }, { url: "javascript:alert(1)" }] });
var_("visszairva: kesz, csak http(s) link", r.s === 200 && r.j.kereses.allapot === "kesz" && r.j.kereses.linkek.length === 1, r);
r = await h("daniel", "GET", "/api/dd/kereses");
var_("a lista mutatja (Dani is)", r.j.keresesek?.[0]?.id === kid && r.j.keresesek[0].eredmeny === "osszefoglalo", r);
// F1-F2: ujrainditas es torles
r = await h("gabor", "POST", "/api/dd/kereses", { ujra: kid });
var_("ujra: a kesz kereses ujra var, eredmeny nelkul", r.s === 200 && r.j.kereses.allapot === "var" && !r.j.kereses.eredmeny, r);
r = await h("gabor", "POST", "/api/dd/kereses", { ujra: kid });
var_("a varo nem indithato ujra", r.s === 409, r);
await a(orch, "GET", "/api/dd/agent/kereses");
r = await h("gabor", "DELETE", "/api/dd/kereses", { id: kid });
var_("a futo nem torolheto", r.s === 409, r);
await a(orch, "POST", "/api/dd/agent/kereses", { id: kid, allapot: "hiba", eredmeny: "x" });
r = await h("gabor", "DELETE", "/api/dd/kereses", { id: kid });
var_("a hibas torolheto", r.s === 200, r);
r = await h("gabor", "POST", "/api/dd/push", { endpoint: "https://push.example.com/abc", keys: { p256dh: "p", auth: "a" } });
var_("push-feliratkozas", r.s === 201, r);
r = await h("gabor", "GET", "/api/dd/push");
var_("push: a feliratkozas szamolva", r.s === 200 && r.j.feliratkozasaid === 1, r);
const kulcs1 = r.j.kulcs;
r = await h("gabor", "POST", "/api/dd/push/proba", {});
var_("proba-ertesites: a sajat feliratkozasra, szolgaltato-valasszal", r.s === 200 && r.j.reszletek?.length === 1 && r.j.reszletek[0].szolgaltato === "push.example.com", r);
r = await h("daniel", "GET", "/api/dd/push");
var_("VAPID-kulcs magatol (D1), allando", /^[\w-]{87}$/.test(kulcs1 || "") && r.j.kulcs === kulcs1, { kulcs1, k2: r.j.kulcs });
await h("gabor", "DELETE", "/api/dd/push", { endpoint: "https://push.example.com/abc" });
await h("gabor", "DELETE", `/api/ideas/${otlet}`);
vege();
