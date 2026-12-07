// GENERALT a dd/sema.json-bol (node dd_gen.mjs) - ne szerkeszd kezzel.
// Csak tipusok: futaskor nem csinal semmit.

export type Resztvevo = "dani" | "gabor";
export type TriggerKod = "T_INDIT" | "T_BELESZOL" | "T_VALASZ" | "T_KOV_LEPCSO" | "T_ELEG" | "T_SORREND" | "T_ATAD" | "T_JOVAHAGY" | "T_OK_COMMIT" | "T_UJRA" | "T_VISSZA" | "T_STOP" | "T_VESZ" | "T_VESZ_VEGE";

export interface DdLanc {
  id: string;
  cim: string;
  cel: string;
  letrehozta: "dani" | "gabor";
  agent_dani: string | null;
  agent_gabor: string | null;
  aktualis_stadium: "tervezes" | "beallitas" | "fejlesztes";
  allapot: "tervezett" | "fut" | "leallitva_vesz" | "kesz" | "elvetve";
  elozo_allapot: "tervezett" | "fut" | "leallitva_vesz" | "kesz" | "elvetve" | null;
  leallitotta: "dani" | "gabor" | null;
  verzio: number;
  sema_verzio: number;
  letrehozva: string;
  modositva: string;
}

export interface DdStadium {
  lanc_id: string;
  kod: "tervezes" | "beallitas" | "fejlesztes";
  ir: "orchestrator" | "builder";
  reflektal: "orchestrator" | "builder";
  max_lepcso: number | null;
  allapot: "nem_indult" | "fut" | "kesz" | "felfuggesztve";
  jovahagyta_dani: string | null;
  jovahagyta_gabor: string | null;
  kimenet_fajta: "terv" | "terv_json" | "kod" | null;
  kimenet_hely: string | null;
}

export interface DdLepes {
  id: string;
  lanc_id: string;
  stadium: "tervezes" | "beallitas" | "fejlesztes";
  sorszam: number;
  cim: string;
  mit: string;
  hol: string;
  osszefugges: string | null;
  kesz_ha: string;
  proba: string | null;
  vegrehajto: string;
  var_ra: string[];
  bemenet: string | null;
  kimenet: string | null;
  worktree: string | null;
  ag: string | null;
  allapot: "tervezett" | "fut" | "kesz" | "elbukott" | "felfuggesztve" | "jovahagyva";
  elozo_allapot: "tervezett" | "fut" | "kesz" | "elbukott" | "felfuggesztve" | "jovahagyva" | null;
  reflexio: string | null;
  eredet: "auto" | "prompt" | "info" | "vegyes" | null;
  modositva: string;
}

export interface DdOtletLanc {
  otlet_id: number;
  lanc_id: string;
  letrehozta: "dani" | "gabor";
  letrehozva: string;
}

export interface DdAgent {
  id: string;
  gazda: "dani" | "gabor";
  fo_feladatkor: "orchestrator" | "builder";
  allapot: "all" | "fut" | "leallitva";
  token_hash: string;
  utolso_jel: string | null;
  letrehozva: string;
}

export interface DdTriggerNaplo {
  id: number;
  lanc_id: string;
  kod: "T_INDIT" | "T_BELESZOL" | "T_VALASZ" | "T_KOV_LEPCSO" | "T_ELEG" | "T_SORREND" | "T_ATAD" | "T_JOVAHAGY" | "T_OK_COMMIT" | "T_UJRA" | "T_VISSZA" | "T_STOP" | "T_VESZ" | "T_VESZ_VEGE" | "AGENT_ALLAPOT";
  ki: string;
  cel_fajta: "lanc" | "stadium" | "lepes" | "agent";
  cel_id: string;
  honnan: string | null;
  hova: string | null;
  indoklas: string | null;
  eredmeny: "alkalmazva" | "elutasitva";
  ok: string | null;
  ido: string;
}

