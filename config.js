/* Nastavení prodeje – mění se tady, ne v app.js. */
window.PLES_CONFIG = {
  // adresa webové aplikace skriptu v tabulce (Implementovat → Spravovat implementace → Adresa URL)
  api: "https://script.google.com/macros/s/AKfycbx_mRX9pEQnjBsGhoSixQSNeqsP1DZN_UpGVdEns13SGnlv0s_MHdqSw14ZQyRUUn99/exec",
  // skript pro plánovač plesu (organizace.html) – verze 9 v tabulce Organizace
  orgApi: "https://script.google.com/macros/s/AKfycbyCrz5uV00dCfXUnR4wm_qt3YYWli09BV1vNN-PaplG5B2-crjOiQVSARM9c3COvwG0/exec",
  // plesový účet a cena vstupenky
  iban: "CZ7820100000002203629553",
  account: "2203629553/2010",
  price: 450,
  // stoly, které se až do daného času ukazují jako volné (jen zobrazení, místa jsou držená)
  hideUntil: { at: "2026-12-15T20:00:00+01:00", tables: ["VS 3", "VS 4"] },
  // stoly rezervované pro učitele (po kliknutí se ukáže „rezervovaný pro učitele“)
  teacherTables: ["VS 10", "VS 14", "VS 18", "VS 22", "VS 26"],
  // jiné rezervované stoly a co se u nich po kliknutí ukáže
  reservedNotes: { "VS 5": "Tento stůl je pro zvukaře.", "G 26": "Tento stůl je rezervovaný pro projekci." }
};
