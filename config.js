/* Nastavení prodeje – mění se tady, ne v app.js. */
window.PLES_CONFIG = {
  // adresa webové aplikace skriptu v tabulce (Implementovat → Spravovat implementace → Adresa URL)
  api: "https://script.google.com/macros/s/AKfycbzuvbLkyi66cpQQXxTrfLdcLl7BgkG7yj9YuAcMTRHoKqDbmpcizSLFYqZDVutiS-4r/exec",
  // skript pro plánovač plesu (organizace.html) – verze 9 v tabulce Organizace
  orgApi: "https://script.google.com/macros/s/AKfycbyCrz5uV00dCfXUnR4wm_qt3YYWli09BV1vNN-PaplG5B2-crjOiQVSARM9c3COvwG0/exec",
  // plesový účet a cena vstupenky
  iban: "CZ7820100000002203629553",
  account: "2203629553/2010",
  price: 450,
  // stoly celé rezervované pro učitele (po kliknutí se ukáže „rezervovaný pro učitele“);
  // u VS 22 mají učitelé jen místa 1–4, zbytek stolu je v prodeji
  teacherTables: ["VS 10", "VS 14", "VS 18"],
  // jiné rezervované stoly a co se u nich po kliknutí ukáže
  reservedNotes: { "VS 5": "Tento stůl je pro zvukaře.", "G 26": "Tento stůl je rezervovaný pro projekci." }
};
