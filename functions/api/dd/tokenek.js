import { getUser, json } from "../../_auth.js";
// Gábor Claude-jának tokenjei a Claude-órából (data/claude_orak.json; a claude_ora.mjs --token írja, a deployjal frissül).
import claudeOrak from "../../../data/claude_orak.json";
// Az elejétől számolt tokenek, lépések és a pénz (mért többletkeret, becsült API-ár és Pro-rész): token_elszamolas.mjs
import tokenElsz from "../../../data/token_elszamolas.json";

const TZ = "Europe/Budapest";
const nap = (iso) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
function hetfo(ymd) {
  const d = new Date(ymd + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

export async function onRequestGet({ request, env }) {
  if (!(await getUser(request, env))) return json({ error: "Jelentkezz be" }, 401);
  const ma = nap(new Date().toISOString()), het = hetfo(ma);
  const merve = (claudeOrak.munkamenetek || []).filter((m) => m.veg && Number(m.tokenek) > 0);
  const osszeg = (l) => l.reduce((s, m) => s + Number(m.tokenek), 0);
  const utolso = merve[merve.length - 1] || null;
  return json({
    ki: "gabor",
    ma: osszeg(merve.filter((m) => nap(m.kezdet) === ma)),
    het: osszeg(merve.filter((m) => hetfo(nap(m.kezdet)) === het)),
    utolso: utolso && { tokenek: Number(utolso.tokenek), megjegyzes: utolso.megjegyzes || "", veg: utolso.veg },
    usage: (() => {
      const m = (claudeOrak.munkamenetek || []).filter((x) => x.usage_veg || x.usage_kezdet).pop();
      const u = m && (m.usage_veg || m.usage_kezdet);
      return u ? { ot_ora: u.ot_ora, heti: u.heti, ido: u.ido,
        ma_heti: (claudeOrak.munkamenetek || []).filter((x) => nap(x.kezdet) === ma).reduce((s, x) => s + (Number(x.usage_heti_valtozas) || 0), 0) } : null;
    })(),
    elszamolas: tokenElsz.osszesen && {
      frissitve: tokenElsz.frissitve,
      osszesen: { tokenek: tokenElsz.osszesen.terv.tokenek + tokenElsz.osszesen.fejlesztes.tokenek, lepesek: tokenElsz.osszesen.terv.lepesek + tokenElsz.osszesen.fejlesztes.lepesek },
      ma: tokenElsz.ma, penz: tokenElsz.penz,
    },
    frissitve: (claudeOrak.munkamenetek || []).reduce((a, m) => (m.veg && m.veg > a ? m.veg : a), ""),
  });
}
