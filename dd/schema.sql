-- GENERALT a dd/sema.json-bol (node dd_gen.mjs) - ne szerkeszd kezzel.
-- Sema-valtozat: 5

CREATE TABLE IF NOT EXISTS dd_lanc (
  id TEXT PRIMARY KEY NOT NULL,
  cim TEXT NOT NULL,
  cel TEXT NOT NULL,
  letrehozta TEXT NOT NULL CHECK (letrehozta IN ('dani', 'gabor')),
  agent_dani TEXT REFERENCES dd_agent(id),
  agent_gabor TEXT REFERENCES dd_agent(id),
  aktualis_stadium TEXT NOT NULL DEFAULT 'tervezes' CHECK (aktualis_stadium IN ('tervezes', 'beallitas', 'fejlesztes')),
  allapot TEXT NOT NULL DEFAULT 'tervezett' CHECK (allapot IN ('tervezett', 'fut', 'leallitva_vesz', 'kesz', 'elvetve')),
  elozo_allapot TEXT CHECK (elozo_allapot IN ('tervezett', 'fut', 'leallitva_vesz', 'kesz', 'elvetve')),
  leallitotta TEXT CHECK (leallitotta IN ('dani', 'gabor')),
  verzio INTEGER NOT NULL DEFAULT 1,
  sema_verzio INTEGER NOT NULL,
  letrehozva TEXT NOT NULL DEFAULT (datetime('now')),
  modositva TEXT NOT NULL DEFAULT (datetime('now')));

CREATE TABLE IF NOT EXISTS dd_stadium (
  lanc_id TEXT NOT NULL REFERENCES dd_lanc(id),
  kod TEXT NOT NULL CHECK (kod IN ('tervezes', 'beallitas', 'fejlesztes')),
  ir TEXT NOT NULL CHECK (ir IN ('orchestrator', 'builder')),
  reflektal TEXT NOT NULL CHECK (reflektal IN ('orchestrator', 'builder')),
  max_lepcso INTEGER,
  allapot TEXT NOT NULL DEFAULT 'nem_indult' CHECK (allapot IN ('nem_indult', 'fut', 'kesz', 'felfuggesztve')),
  jovahagyta_dani TEXT,
  jovahagyta_gabor TEXT,
  kimenet_fajta TEXT CHECK (kimenet_fajta IN ('terv', 'terv_json', 'kod')),
  kimenet_hely TEXT,
  PRIMARY KEY (lanc_id, kod));

CREATE TABLE IF NOT EXISTS dd_lepes (
  id TEXT PRIMARY KEY NOT NULL,
  lanc_id TEXT NOT NULL REFERENCES dd_lanc(id),
  stadium TEXT NOT NULL CHECK (stadium IN ('tervezes', 'beallitas', 'fejlesztes')),
  sorszam INTEGER NOT NULL,
  cim TEXT NOT NULL,
  mit TEXT NOT NULL,
  hol TEXT NOT NULL,
  osszefugges TEXT,
  kesz_ha TEXT NOT NULL,
  proba TEXT,
  vegrehajto TEXT NOT NULL,
  var_ra TEXT NOT NULL DEFAULT '[]',
  bemenet TEXT,
  kimenet TEXT,
  worktree TEXT,
  ag TEXT,
  allapot TEXT NOT NULL DEFAULT 'tervezett' CHECK (allapot IN ('tervezett', 'fut', 'kesz', 'elbukott', 'felfuggesztve', 'jovahagyva')),
  elozo_allapot TEXT CHECK (elozo_allapot IN ('tervezett', 'fut', 'kesz', 'elbukott', 'felfuggesztve', 'jovahagyva')),
  reflexio TEXT,
  eredet TEXT CHECK (eredet IN ('auto', 'prompt', 'info', 'vegyes')),
  modositva TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (lanc_id, stadium, sorszam));

CREATE INDEX IF NOT EXISTS dd_lepes_lanc_id_allapot ON dd_lepes (lanc_id, allapot);

CREATE TABLE IF NOT EXISTS dd_otlet_lanc (
  otlet_id INTEGER PRIMARY KEY NOT NULL,
  lanc_id TEXT NOT NULL REFERENCES dd_lanc(id),
  letrehozta TEXT NOT NULL CHECK (letrehozta IN ('dani', 'gabor')),
  letrehozva TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (lanc_id));

CREATE TABLE IF NOT EXISTS dd_agent (
  id TEXT PRIMARY KEY NOT NULL,
  gazda TEXT NOT NULL CHECK (gazda IN ('dani', 'gabor')),
  fo_feladatkor TEXT NOT NULL CHECK (fo_feladatkor IN ('orchestrator', 'builder')),
  allapot TEXT NOT NULL DEFAULT 'all' CHECK (allapot IN ('all', 'fut', 'leallitva')),
  token_hash TEXT NOT NULL,
  utolso_jel TEXT,
  letrehozva TEXT NOT NULL DEFAULT (datetime('now')));

CREATE TABLE IF NOT EXISTS dd_trigger_naplo (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lanc_id TEXT NOT NULL REFERENCES dd_lanc(id),
  kod TEXT NOT NULL CHECK (kod IN ('T_INDIT', 'T_BELESZOL', 'T_VALASZ', 'T_KOV_LEPCSO', 'T_ELEG', 'T_SORREND', 'T_ATAD', 'T_JOVAHAGY', 'T_OK_COMMIT', 'T_UJRA', 'T_VISSZA', 'T_STOP', 'T_VESZ', 'T_VESZ_VEGE', 'AGENT_ALLAPOT')),
  ki TEXT NOT NULL,
  cel_fajta TEXT NOT NULL CHECK (cel_fajta IN ('lanc', 'stadium', 'lepes', 'agent')),
  cel_id TEXT NOT NULL,
  honnan TEXT,
  hova TEXT,
  indoklas TEXT,
  eredmeny TEXT NOT NULL CHECK (eredmeny IN ('alkalmazva', 'elutasitva')),
  ok TEXT,
  ido TEXT NOT NULL DEFAULT (datetime('now')));

CREATE INDEX IF NOT EXISTS dd_trigger_naplo_lanc_id_id ON dd_trigger_naplo (lanc_id, id);
