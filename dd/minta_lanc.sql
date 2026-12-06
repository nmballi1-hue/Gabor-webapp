-- GENERALT a dd/sema.json-bol (node dd_gen.mjs) - ne szerkeszd kezzel.
-- A minta lanc (semak/minta_lanc): DD-2026-12-06-01 "Double-Double motor". Csak helyi D1-be: npm run dd:minta:local

INSERT OR IGNORE INTO dd_lanc (id, cim, cel, letrehozta, sema_verzio)
  VALUES ('DD-2026-12-06-01', 'Double-Double motor', 'a vezerlesi lanc sema, tarolas, API es felulet a webappban', 'gabor', 4);
INSERT OR IGNORE INTO dd_stadium (lanc_id, kod, ir, reflektal, kimenet_fajta)
  VALUES ('DD-2026-12-06-01', 'tervezes', 'orchestrator', 'builder', 'terv');
INSERT OR IGNORE INTO dd_stadium (lanc_id, kod, ir, reflektal, kimenet_fajta)
  VALUES ('DD-2026-12-06-01', 'beallitas', 'orchestrator', 'builder', 'terv_json');
INSERT OR IGNORE INTO dd_stadium (lanc_id, kod, ir, reflektal, kimenet_fajta)
  VALUES ('DD-2026-12-06-01', 'fejlesztes', 'builder', 'orchestrator', 'kod');
INSERT OR IGNORE INTO dd_lepes (id, lanc_id, stadium, sorszam, cim, mit, hol, osszefugges, kesz_ha, proba, vegrehajto, var_ra)
  VALUES ('DD-2026-12-06-01/F1', 'DD-2026-12-06-01', 'fejlesztes', 1, 'tipusok a semaban', 'tipusok a semaban', 'C:/Metriarch/gabor_webapp', NULL, 'a proba RENDBEN, a valtozas commitolva', NULL, 'agent:builder', '[]');
INSERT OR IGNORE INTO dd_lepes (id, lanc_id, stadium, sorszam, cim, mit, hol, osszefugges, kesz_ha, proba, vegrehajto, var_ra)
  VALUES ('DD-2026-12-06-01/F2', 'DD-2026-12-06-01', 'fejlesztes', 2, 'generator: JSON + TS + schema.sql', 'generator: JSON + TS + schema.sql', 'C:/Metriarch/gabor_webapp', NULL, 'a proba RENDBEN, a valtozas commitolva', NULL, 'agent:builder', '["DD-2026-12-06-01/F1"]');
INSERT OR IGNORE INTO dd_lepes (id, lanc_id, stadium, sorszam, cim, mit, hol, osszefugges, kesz_ha, proba, vegrehajto, var_ra)
  VALUES ('DD-2026-12-06-01/F3', 'DD-2026-12-06-01', 'fejlesztes', 3, 'D1 tablak + a minta lanc', 'D1 tablak + a minta lanc', 'C:/Metriarch/gabor_webapp', NULL, 'a proba RENDBEN, a valtozas commitolva', NULL, 'agent:builder', '["DD-2026-12-06-01/F2"]');
INSERT OR IGNORE INTO dd_lepes (id, lanc_id, stadium, sorszam, cim, mit, hol, osszefugges, kesz_ha, proba, vegrehajto, var_ra)
  VALUES ('DD-2026-12-06-01/F4', 'DD-2026-12-06-01', 'fejlesztes', 4, 'lanc- es lepes-API', 'lanc- es lepes-API', 'C:/Metriarch/gabor_webapp', NULL, 'a proba RENDBEN, a valtozas commitolva', NULL, 'agent:builder', '["DD-2026-12-06-01/F3"]');
INSERT OR IGNORE INTO dd_lepes (id, lanc_id, stadium, sorszam, cim, mit, hol, osszefugges, kesz_ha, proba, vegrehajto, var_ra)
  VALUES ('DD-2026-12-06-01/F5', 'DD-2026-12-06-01', 'fejlesztes', 5, 'trigger-vegpont: jogosultsag, allapotgep, naplo', 'trigger-vegpont: jogosultsag, allapotgep, naplo', 'C:/Metriarch/gabor_webapp', NULL, 'a proba RENDBEN, a valtozas commitolva', NULL, 'agent:builder', '["DD-2026-12-06-01/F4"]');
INSERT OR IGNORE INTO dd_lepes (id, lanc_id, stadium, sorszam, cim, mit, hol, osszefugges, kesz_ha, proba, vegrehajto, var_ra)
  VALUES ('DD-2026-12-06-01/F6', 'DD-2026-12-06-01', 'fejlesztes', 6, 'agent-API', 'agent-API', 'C:/Metriarch/gabor_webapp', NULL, 'a proba RENDBEN, a valtozas commitolva', NULL, 'agent:builder', '["DD-2026-12-06-01/F5"]');
INSERT OR IGNORE INTO dd_lepes (id, lanc_id, stadium, sorszam, cim, mit, hol, osszefugges, kesz_ha, proba, vegrehajto, var_ra)
  VALUES ('DD-2026-12-06-01/F7', 'DD-2026-12-06-01', 'fejlesztes', 7, 'csomopont mezo es vezerlopult a feluleten (rejtett ful)', 'csomopont mezo es vezerlopult a feluleten (rejtett ful)', 'C:/Metriarch/gabor_webapp', NULL, 'a proba RENDBEN, a valtozas commitolva', NULL, 'agent:builder', '["DD-2026-12-06-01/F4"]');
INSERT OR IGNORE INTO dd_lepes (id, lanc_id, stadium, sorszam, cim, mit, hol, osszefugges, kesz_ha, proba, vegrehajto, var_ra)
  VALUES ('DD-2026-12-06-01/F8', 'DD-2026-12-06-01', 'fejlesztes', 8, 'helyi proba a minta lancon', 'helyi proba a minta lancon', 'C:/Metriarch/gabor_webapp', NULL, 'a proba RENDBEN, a valtozas commitolva', NULL, 'agent:builder', '["DD-2026-12-06-01/F5","DD-2026-12-06-01/F6","DD-2026-12-06-01/F7"]');
INSERT OR IGNORE INTO dd_lepes (id, lanc_id, stadium, sorszam, cim, mit, hol, osszefugges, kesz_ha, proba, vegrehajto, var_ra)
  VALUES ('DD-2026-12-06-01/F9', 'DD-2026-12-06-01', 'fejlesztes', 9, 'push a main-re, elesites', 'push a main-re, elesites', 'C:/Metriarch/gabor_webapp', NULL, 'a proba RENDBEN, a valtozas commitolva', NULL, 'agent:builder', '["DD-2026-12-06-01/F8"]');
