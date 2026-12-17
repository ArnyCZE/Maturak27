/* Momenty z plesu – nastavení.
   api = adresa webové aplikace z Apps Scriptu (tabulka „Maturák 2027 – Momenty“), končí /exec.
   program = časy večera (hh:mm, po půlnoci = další den); zvýrazní se právě probíhající bod. */
window.MOMENTY = {
  api: "",
  url: "https://maturak.gypce.cz/momenty.html",
  date: "2027-01-30",
  program: [
    ["18:00", "Otevření sálu"],
    ["19:00", "Slavnostní zahájení"],
    ["19:15", "Proslov ředitele školy"],
    ["19:30", "Předtančení 4. F"],
    ["19:45", "Předtančení 4. H"],
    ["20:05", "Taneční vystoupení ČTS"],
    ["20:45", "Šerpování 4. F"],
    ["21:30", "Šerpování 4. H"],
    ["22:15", "Tanec s rodiči"],
    ["23:00", "Vyhlášení tomboly"],
    ["00:07", "Půlnoční překvapení"],
    ["02:00", "Konec plesu"]
  ]
};
