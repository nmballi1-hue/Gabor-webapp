// GENERALT a dd/sema.json-bol (node dd_gen.mjs) - ne szerkeszd kezzel.
export const SEMA_VERZIO = 5;
export const TABLAK = [
  "CREATE TABLE IF NOT EXISTS dd_lanc (\n  id TEXT PRIMARY KEY NOT NULL,\n  cim TEXT NOT NULL,\n  cel TEXT NOT NULL,\n  letrehozta TEXT NOT NULL CHECK (letrehozta IN ('dani', 'gabor')),\n  agent_dani TEXT REFERENCES dd_agent(id),\n  agent_gabor TEXT REFERENCES dd_agent(id),\n  aktualis_stadium TEXT NOT NULL DEFAULT 'tervezes' CHECK (aktualis_stadium IN ('tervezes', 'beallitas', 'fejlesztes')),\n  allapot TEXT NOT NULL DEFAULT 'tervezett' CHECK (allapot IN ('tervezett', 'fut', 'leallitva_vesz', 'kesz', 'elvetve')),\n  elozo_allapot TEXT CHECK (elozo_allapot IN ('tervezett', 'fut', 'leallitva_vesz', 'kesz', 'elvetve')),\n  leallitotta TEXT CHECK (leallitotta IN ('dani', 'gabor')),\n  verzio INTEGER NOT NULL DEFAULT 1,\n  sema_verzio INTEGER NOT NULL,\n  letrehozva TEXT NOT NULL DEFAULT (datetime('now')),\n  modositva TEXT NOT NULL DEFAULT (datetime('now')))",
  "CREATE TABLE IF NOT EXISTS dd_stadium (\n  lanc_id TEXT NOT NULL REFERENCES dd_lanc(id),\n  kod TEXT NOT NULL CHECK (kod IN ('tervezes', 'beallitas', 'fejlesztes')),\n  ir TEXT NOT NULL CHECK (ir IN ('orchestrator', 'builder')),\n  reflektal TEXT NOT NULL CHECK (reflektal IN ('orchestrator', 'builder')),\n  max_lepcso INTEGER,\n  allapot TEXT NOT NULL DEFAULT 'nem_indult' CHECK (allapot IN ('nem_indult', 'fut', 'kesz', 'felfuggesztve')),\n  jovahagyta_dani TEXT,\n  jovahagyta_gabor TEXT,\n  kimenet_fajta TEXT CHECK (kimenet_fajta IN ('terv', 'terv_json', 'kod')),\n  kimenet_hely TEXT,\n  PRIMARY KEY (lanc_id, kod))",
  "CREATE TABLE IF NOT EXISTS dd_lepes (\n  id TEXT PRIMARY KEY NOT NULL,\n  lanc_id TEXT NOT NULL REFERENCES dd_lanc(id),\n  stadium TEXT NOT NULL CHECK (stadium IN ('tervezes', 'beallitas', 'fejlesztes')),\n  sorszam INTEGER NOT NULL,\n  cim TEXT NOT NULL,\n  mit TEXT NOT NULL,\n  hol TEXT NOT NULL,\n  osszefugges TEXT,\n  kesz_ha TEXT NOT NULL,\n  proba TEXT,\n  vegrehajto TEXT NOT NULL,\n  var_ra TEXT NOT NULL DEFAULT '[]',\n  bemenet TEXT,\n  kimenet TEXT,\n  worktree TEXT,\n  ag TEXT,\n  allapot TEXT NOT NULL DEFAULT 'tervezett' CHECK (allapot IN ('tervezett', 'fut', 'kesz', 'elbukott', 'felfuggesztve', 'jovahagyva')),\n  elozo_allapot TEXT CHECK (elozo_allapot IN ('tervezett', 'fut', 'kesz', 'elbukott', 'felfuggesztve', 'jovahagyva')),\n  reflexio TEXT,\n  eredet TEXT CHECK (eredet IN ('auto', 'prompt', 'info', 'vegyes')),\n  modositva TEXT NOT NULL DEFAULT (datetime('now')),\n  UNIQUE (lanc_id, stadium, sorszam))",
  "CREATE INDEX IF NOT EXISTS dd_lepes_lanc_id_allapot ON dd_lepes (lanc_id, allapot)",
  "CREATE TABLE IF NOT EXISTS dd_otlet_lanc (\n  otlet_id INTEGER PRIMARY KEY NOT NULL,\n  lanc_id TEXT NOT NULL REFERENCES dd_lanc(id),\n  letrehozta TEXT NOT NULL CHECK (letrehozta IN ('dani', 'gabor')),\n  letrehozva TEXT NOT NULL DEFAULT (datetime('now')),\n  UNIQUE (lanc_id))",
  "CREATE TABLE IF NOT EXISTS dd_agent (\n  id TEXT PRIMARY KEY NOT NULL,\n  gazda TEXT NOT NULL CHECK (gazda IN ('dani', 'gabor')),\n  fo_feladatkor TEXT NOT NULL CHECK (fo_feladatkor IN ('orchestrator', 'builder')),\n  allapot TEXT NOT NULL DEFAULT 'all' CHECK (allapot IN ('all', 'fut', 'leallitva')),\n  token_hash TEXT NOT NULL,\n  utolso_jel TEXT,\n  letrehozva TEXT NOT NULL DEFAULT (datetime('now')))",
  "CREATE TABLE IF NOT EXISTS dd_trigger_naplo (\n  id INTEGER PRIMARY KEY AUTOINCREMENT,\n  lanc_id TEXT NOT NULL REFERENCES dd_lanc(id),\n  kod TEXT NOT NULL CHECK (kod IN ('T_INDIT', 'T_BELESZOL', 'T_VALASZ', 'T_KOV_LEPCSO', 'T_ELEG', 'T_SORREND', 'T_ATAD', 'T_JOVAHAGY', 'T_OK_COMMIT', 'T_UJRA', 'T_VISSZA', 'T_STOP', 'T_VESZ', 'T_VESZ_VEGE', 'AGENT_ALLAPOT')),\n  ki TEXT NOT NULL,\n  cel_fajta TEXT NOT NULL CHECK (cel_fajta IN ('lanc', 'stadium', 'lepes', 'agent')),\n  cel_id TEXT NOT NULL,\n  honnan TEXT,\n  hova TEXT,\n  indoklas TEXT,\n  eredmeny TEXT NOT NULL CHECK (eredmeny IN ('alkalmazva', 'elutasitva')),\n  ok TEXT,\n  ido TEXT NOT NULL DEFAULT (datetime('now')))",
  "CREATE INDEX IF NOT EXISTS dd_trigger_naplo_lanc_id_id ON dd_trigger_naplo (lanc_id, id)"
];
export const ENUMOK = {
  "lanc": {
    "letrehozta": [
      "dani",
      "gabor"
    ],
    "aktualis_stadium": [
      "tervezes",
      "beallitas",
      "fejlesztes"
    ],
    "allapot": [
      "tervezett",
      "fut",
      "leallitva_vesz",
      "kesz",
      "elvetve"
    ],
    "elozo_allapot": [
      "tervezett",
      "fut",
      "leallitva_vesz",
      "kesz",
      "elvetve"
    ],
    "leallitotta": [
      "dani",
      "gabor"
    ]
  },
  "stadium": {
    "kod": [
      "tervezes",
      "beallitas",
      "fejlesztes"
    ],
    "ir": [
      "orchestrator",
      "builder"
    ],
    "reflektal": [
      "orchestrator",
      "builder"
    ],
    "allapot": [
      "nem_indult",
      "fut",
      "kesz",
      "felfuggesztve"
    ],
    "kimenet_fajta": [
      "terv",
      "terv_json",
      "kod"
    ]
  },
  "lepes": {
    "stadium": [
      "tervezes",
      "beallitas",
      "fejlesztes"
    ],
    "allapot": [
      "tervezett",
      "fut",
      "kesz",
      "elbukott",
      "felfuggesztve",
      "jovahagyva"
    ],
    "elozo_allapot": [
      "tervezett",
      "fut",
      "kesz",
      "elbukott",
      "felfuggesztve",
      "jovahagyva"
    ],
    "eredet": [
      "auto",
      "prompt",
      "info",
      "vegyes"
    ]
  },
  "otlet_lanc": {
    "letrehozta": [
      "dani",
      "gabor"
    ]
  },
  "agent": {
    "gazda": [
      "dani",
      "gabor"
    ],
    "fo_feladatkor": [
      "orchestrator",
      "builder"
    ],
    "allapot": [
      "all",
      "fut",
      "leallitva"
    ]
  },
  "trigger_naplo": {
    "kod": [
      "T_INDIT",
      "T_BELESZOL",
      "T_VALASZ",
      "T_KOV_LEPCSO",
      "T_ELEG",
      "T_SORREND",
      "T_ATAD",
      "T_JOVAHAGY",
      "T_OK_COMMIT",
      "T_UJRA",
      "T_VISSZA",
      "T_STOP",
      "T_VESZ",
      "T_VESZ_VEGE",
      "AGENT_ALLAPOT"
    ],
    "cel_fajta": [
      "lanc",
      "stadium",
      "lepes",
      "agent"
    ],
    "eredmeny": [
      "alkalmazva",
      "elutasitva"
    ]
  }
};
export const KOTELEZO = {
  "lanc": [
    "id",
    "cim",
    "cel",
    "letrehozta",
    "sema_verzio"
  ],
  "stadium": [
    "lanc_id",
    "kod",
    "ir",
    "reflektal"
  ],
  "lepes": [
    "id",
    "lanc_id",
    "stadium",
    "sorszam",
    "cim",
    "mit",
    "hol",
    "kesz_ha",
    "vegrehajto"
  ],
  "otlet_lanc": [
    "otlet_id",
    "lanc_id",
    "letrehozta"
  ],
  "agent": [
    "id",
    "gazda",
    "fo_feladatkor",
    "token_hash"
  ],
  "trigger_naplo": [
    "lanc_id",
    "kod",
    "ki",
    "cel_fajta",
    "cel_id",
    "eredmeny"
  ]
};
export const TRIGGEREK = {
  "T_INDIT": {
    "cim": "Lanc inditasa",
    "stadium": [
      "tervezes"
    ],
    "ki": "barki",
    "felulet": "csomopont",
    "cel": "lanc",
    "hatas": "tervezett -> fut"
  },
  "T_BELESZOL": {
    "cim": "Beleszolas",
    "stadium": [
      "tervezes"
    ],
    "ki": "barki",
    "felulet": "informacio",
    "cel": "lepes",
    "hatas": "nincs allapotvaltas; bejegyzes az informacioba"
  },
  "T_VALASZ": {
    "cim": "Valasz egy ⚑-re",
    "stadium": [
      "tervezes"
    ],
    "ki": "barki",
    "felulet": "informacio",
    "cel": "lepes",
    "hatas": "a ⚑ lezarul"
  },
  "T_KOV_LEPCSO": {
    "cim": "Kovetkezo lepcso",
    "stadium": [
      "tervezes"
    ],
    "ki": "barki",
    "felulet": "csomopont",
    "cel": "stadium",
    "hatas": "uj lepcso indul (max_lepcso-ig)"
  },
  "T_ELEG": {
    "cim": "Eleg, johet a beallitas",
    "stadium": [
      "tervezes"
    ],
    "ki": "barki",
    "felulet": "csomopont",
    "cel": "stadium",
    "hatas": "tervezes kesz -> beallitas fut"
  },
  "T_SORREND": {
    "cim": "Sorrend / hierarchia modositasa",
    "stadium": [
      "beallitas"
    ],
    "ki": "barki",
    "felulet": "csomopont",
    "cel": "lepes",
    "hatas": "var_ra es sorszam valtozik"
  },
  "T_ATAD": {
    "cim": "Lepes atadasa a masik agentnek",
    "stadium": [
      "beallitas"
    ],
    "ki": "sajat_agent_gazdaja",
    "felulet": "csomopont",
    "cel": "lepes",
    "hatas": "vegrehajto valtozik"
  },
  "T_JOVAHAGY": {
    "cim": "Terv es beallitas jovahagyasa",
    "stadium": [
      "beallitas"
    ],
    "ki": "barki",
    "felulet": "csomopont",
    "cel": "stadium",
    "hatas": "beallitas kesz -> fejlesztes fut",
    "feltetel": "MINDKET human jovahagyasa (commitja) kell (Gabor, 2026-12-06); az elso utan a stadium 'egy jovahagyas' jelzest kap, a masodik utan indul a fejlesztes"
  },
  "T_OK_COMMIT": {
    "cim": "OK / Commit",
    "stadium": [
      "fejlesztes"
    ],
    "ki": "sajat_agent_gazdaja",
    "felulet": "vezerlopult",
    "cel": "lepes",
    "hatas": "kesz -> jovahagyva",
    "feltetel": "a proba zold"
  },
  "T_UJRA": {
    "cim": "Lepes ujra",
    "stadium": [
      "fejlesztes"
    ],
    "ki": "barki",
    "felulet": "csomopont",
    "cel": "lepes",
    "hatas": "elbukott | kesz -> fut"
  },
  "T_VISSZA": {
    "cim": "Vissza egy stadiummal",
    "stadium": [
      "beallitas",
      "fejlesztes"
    ],
    "ki": "barki",
    "felulet": "csomopont",
    "cel": "stadium",
    "hatas": "az aktualis stadium felfuggesztve -> az elozo fut",
    "indoklas": "kotelezo"
  },
  "T_STOP": {
    "cim": "Stop (sajat agent)",
    "stadium": "mind",
    "ki": "sajat_agent_gazdaja",
    "felulet": "vezerlopult",
    "cel": "agent",
    "hatas": "az agent fut -> all; a lepese felfuggesztve"
  },
  "T_VESZ": {
    "cim": "Veszleallito",
    "stadium": "mind",
    "ki": "barki",
    "felulet": "vezerlopult",
    "cel": "lanc",
    "hatas": "fut -> leallitva_vesz; minden agent es script all",
    "indoklas": "nem kell (a gyorsasag fontosabb)"
  },
  "T_VESZ_VEGE": {
    "cim": "Ujrainditas a veszleallitas utan",
    "stadium": "mind",
    "ki": "aki_leallitotta",
    "felulet": "vezerlopult",
    "cel": "lanc",
    "hatas": "leallitva_vesz -> az elozo allapot",
    "indoklas": "kotelezo"
  }
};
export const FELHASZNALOK = {
  "gabor": "gabor",
  "daniel": "dani"
};
// tabla -> [[oszlop, ALTER-hez valo oszlop-DDL]]: a _db.js potolja, ami a regi tablabol hianyzik
export const OSZLOP_POTLAS = {
  "dd_lanc": [
    [
      "agent_dani",
      "agent_dani TEXT REFERENCES dd_agent(id)"
    ],
    [
      "agent_gabor",
      "agent_gabor TEXT REFERENCES dd_agent(id)"
    ],
    [
      "aktualis_stadium",
      "aktualis_stadium TEXT NOT NULL DEFAULT 'tervezes' CHECK (aktualis_stadium IN ('tervezes', 'beallitas', 'fejlesztes'))"
    ],
    [
      "allapot",
      "allapot TEXT NOT NULL DEFAULT 'tervezett' CHECK (allapot IN ('tervezett', 'fut', 'leallitva_vesz', 'kesz', 'elvetve'))"
    ],
    [
      "elozo_allapot",
      "elozo_allapot TEXT CHECK (elozo_allapot IN ('tervezett', 'fut', 'leallitva_vesz', 'kesz', 'elvetve'))"
    ],
    [
      "leallitotta",
      "leallitotta TEXT CHECK (leallitotta IN ('dani', 'gabor'))"
    ],
    [
      "verzio",
      "verzio INTEGER NOT NULL DEFAULT 1"
    ]
  ],
  "dd_stadium": [
    [
      "max_lepcso",
      "max_lepcso INTEGER"
    ],
    [
      "allapot",
      "allapot TEXT NOT NULL DEFAULT 'nem_indult' CHECK (allapot IN ('nem_indult', 'fut', 'kesz', 'felfuggesztve'))"
    ],
    [
      "jovahagyta_dani",
      "jovahagyta_dani TEXT"
    ],
    [
      "jovahagyta_gabor",
      "jovahagyta_gabor TEXT"
    ],
    [
      "kimenet_fajta",
      "kimenet_fajta TEXT CHECK (kimenet_fajta IN ('terv', 'terv_json', 'kod'))"
    ],
    [
      "kimenet_hely",
      "kimenet_hely TEXT"
    ]
  ],
  "dd_lepes": [
    [
      "osszefugges",
      "osszefugges TEXT"
    ],
    [
      "proba",
      "proba TEXT"
    ],
    [
      "var_ra",
      "var_ra TEXT NOT NULL DEFAULT '[]'"
    ],
    [
      "bemenet",
      "bemenet TEXT"
    ],
    [
      "kimenet",
      "kimenet TEXT"
    ],
    [
      "worktree",
      "worktree TEXT"
    ],
    [
      "ag",
      "ag TEXT"
    ],
    [
      "allapot",
      "allapot TEXT NOT NULL DEFAULT 'tervezett' CHECK (allapot IN ('tervezett', 'fut', 'kesz', 'elbukott', 'felfuggesztve', 'jovahagyva'))"
    ],
    [
      "elozo_allapot",
      "elozo_allapot TEXT CHECK (elozo_allapot IN ('tervezett', 'fut', 'kesz', 'elbukott', 'felfuggesztve', 'jovahagyva'))"
    ],
    [
      "reflexio",
      "reflexio TEXT"
    ],
    [
      "eredet",
      "eredet TEXT CHECK (eredet IN ('auto', 'prompt', 'info', 'vegyes'))"
    ]
  ],
  "dd_agent": [
    [
      "allapot",
      "allapot TEXT NOT NULL DEFAULT 'all' CHECK (allapot IN ('all', 'fut', 'leallitva'))"
    ],
    [
      "utolso_jel",
      "utolso_jel TEXT"
    ]
  ],
  "dd_trigger_naplo": [
    [
      "honnan",
      "honnan TEXT"
    ],
    [
      "hova",
      "hova TEXT"
    ],
    [
      "indoklas",
      "indoklas TEXT"
    ],
    [
      "ok",
      "ok TEXT"
    ]
  ]
};
export const AGENT_LEKERDEZES_MP = 10;
export const STADIUMOK = ["tervezes","beallitas","fejlesztes"];
export const STADIUM_BETU = {"tervezes":"T","beallitas":"B","fejlesztes":"F"};
export const ALAP_SZEREPEK = {
  "tervezes": {
    "ir": "orchestrator",
    "reflektal": "builder"
  },
  "beallitas": {
    "ir": "orchestrator",
    "reflektal": "builder"
  },
  "fejlesztes": {
    "ir": "builder",
    "reflektal": "orchestrator"
  }
};
export const KIMENET_FAJTA = {"tervezes":"terv","beallitas":"terv_json","fejlesztes":"kod"};
