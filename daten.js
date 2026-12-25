// =============================================================================
//  daten.js – Trainingsdaten der Beispiele (Merkmale ✓/✗, jeweils MIT Klasse)
// =============================================================================
//  Der naive Bayes-Klassifikator zählt, wie oft jedes Merkmal in jeder Klasse
//  vorkommt, und rechnet daraus Wahrscheinlichkeiten aus. Für eine neue
//  Eingabe werden diese Wahrscheinlichkeiten multipliziert (naiv: als ob die
//  Merkmale unabhängig wären) und mit dem Satz von Bayes verglichen.
//
//  Beispiel "skript" (Standard):
//    Skript 5.2: Spam-Klassifizierung von 6 Mails mit den Wörtern
//    „Geld“, „Gewinn“, „Meeting“, „Projekt“.
//
//  Beispiel "sortierung":
//    Sortierstation der Modellanlage mit drei Sensoren (induktiv, optisch,
//    Farbsensor). Manche Sensoren liefern Fehlmessungen.
//    → rotes, schwarzes oder silbernes Werkstück?
//
//  Beispiel "stoerung":
//    Störmeldungen aus dem Instandhaltungs-System. Welche Wörter kommen in
//    der Meldung vor? → Ist es ein Fall für Mechanik, Elektrik oder Pneumatik?
//
//  Beispiel "messwerte":
//    Sortierstation mit Messwerten statt ✓/✗ (induktiver Sensor in Volt,
//    Reflexion in Prozent). Statt zu zählen, beschreibt der Klassifikator jede
//    Klasse durch Mittelwert und Streuung (Glockenkurve), siehe glocken.js.
//    → Kunststoff, Aluminium oder Stahl?
//
//  Jede Zeile: { k: Klasse, m: [1/0 je Merkmal], text: Beschreibung (optional) }
// =============================================================================

const SZENARIEN = {
  skript: {
    name: "Skript · Spam-Filter",
    titel: "Trainingsdaten · Mails",
    untertitel: "Beispiel aus dem Skript (5.2) · Naiver Bayes · Text-Klassifikation",
    klassen: [
      { name: "Spam", farbe: [200, 30, 58] },
      { name: "Kein Spam", farbe: [44, 92, 150] },
    ],
    merkmale: ["„Geld“", "„Gewinn“", "„Meeting“", "„Projekt“"],
    kurz: ["Geld", "Gewinn", "Meeting", "Projekt"],
    zeilen: [
      { k: 0, m: [1, 1, 0, 0] },
      { k: 0, m: [1, 0, 0, 0] },
      { k: 1, m: [0, 1, 1, 1] },
      { k: 1, m: [0, 1, 1, 0] },
      { k: 0, m: [1, 1, 0, 0] },
      { k: 1, m: [0, 0, 0, 1] },
    ],
    neu: [0, 1, 0, 0],
    wort: { einzahl: "Mail", mehrzahl: "Mails", neu: "Neue Mail", merkmal: "Wort", vorkommen: "kommt vor" },
    csvDatei: "spam_mails_skript.csv",
  },

  sortierung: {
    name: "Sortierstation · Sensoren",
    titel: "Sensordaten · Sortierstation",
    untertitel: "Drei Sensoren, drei Werkstückfarben · Naiver Bayes · Sensorfehler inklusive",
    klassen: [
      { name: "rot", farbe: [200, 30, 58] },
      { name: "schwarz", farbe: FARBE.teilSchwarz },
      { name: "silber", farbe: [120, 135, 150] },
    ],
    merkmale: ["Induktiv (Metall)", "Optisch (hell)", "Farbsensor (rot)"],
    kurz: ["Induktiv", "Optisch", "Farbe rot"],
    zeilen: [
      { k: 0, m: [0, 1, 1], text: "rotes Werkstück" },
      { k: 1, m: [0, 0, 0], text: "schwarzes Werkstück" },
      { k: 2, m: [1, 1, 0], text: "silbernes Werkstück" },
      { k: 0, m: [0, 1, 1], text: "rotes Werkstück" },
      { k: 2, m: [1, 1, 0], text: "silbernes Werkstück" },
      { k: 1, m: [0, 0, 0], text: "schwarzes Werkstück" },
      { k: 0, m: [0, 0, 1], text: "rotes Werkstück, Oberfläche matt → optisch dunkel" },
      { k: 1, m: [0, 0, 1], text: "schwarzes Werkstück, Fremdlicht → Farbsensor meldet rot" },
      { k: 2, m: [0, 1, 0], text: "silbernes Werkstück, zu weit vom induktiven Sensor" },
      { k: 0, m: [0, 1, 1], text: "rotes Werkstück" },
      { k: 1, m: [0, 0, 0], text: "schwarzes Werkstück" },
      { k: 2, m: [1, 1, 0], text: "silbernes Werkstück" },
    ],
    neu: [1, 1, 1],
    wort: { einzahl: "Werkstück", mehrzahl: "Werkstücke", neu: "Neues Werkstück", merkmal: "Sensor", vorkommen: "schaltet" },
    csvDatei: "sensoren_sortierstation.csv",
  },

  stoerung: {
    name: "Instandhaltung · Störmeldungen",
    titel: "Trainingsdaten · Störmeldungen",
    untertitel: "Störmeldungen zuordnen · Naiver Bayes · Text-Klassifikation in der Instandhaltung",
    klassen: [
      { name: "Mechanik", farbe: [184, 122, 28] },
      { name: "Elektrik", farbe: [44, 92, 150] },
      { name: "Pneumatik", farbe: [52, 128, 84] },
    ],
    merkmale: ["„Druck“", "„Ventil“", "„Sicherung“", "„Kabel“", "„Lager“", "„Geräusch“"],
    kurz: ["Druck", "Ventil", "Sicherung", "Kabel", "Lager", "Geräusch"],
    zeilen: [
      { k: 0, m: [0, 0, 0, 0, 1, 1], text: "Lager am Förderband macht laute Geräusche" },
      { k: 1, m: [0, 0, 1, 0, 0, 0], text: "Sicherung F3 hat ausgelöst" },
      { k: 2, m: [1, 1, 0, 0, 0, 0], text: "Druck zu niedrig, Ventil undicht" },
      { k: 0, m: [0, 0, 0, 0, 0, 1], text: "Geräusch an der Kette, Spannrolle prüfen" },
      { k: 1, m: [0, 0, 0, 1, 0, 0], text: "Kabel am Näherungsschalter gebrochen" },
      { k: 2, m: [0, 1, 0, 1, 0, 0], text: "Ventil schaltet nicht, Kabel geprüft – i. O." },
      { k: 0, m: [0, 0, 0, 0, 1, 0], text: "Lager der Spindel heiß gelaufen" },
      { k: 1, m: [0, 0, 1, 1, 0, 0], text: "Sicherung fliegt beim Motorstart, Kabel prüfen" },
      { k: 2, m: [1, 0, 0, 0, 0, 1], text: "Zischendes Geräusch, Druck fällt ab" },
      { k: 0, m: [0, 0, 0, 0, 0, 1], text: "Zahnriemen gerissen, vorher Geräusch" },
      { k: 1, m: [0, 0, 0, 1, 0, 0], text: "Sensor-Kabel lose, Signal flackert" },
      { k: 2, m: [1, 0, 0, 0, 0, 0], text: "Druckluft fehlt am Zylinder" },
    ],
    neu: [1, 0, 0, 0, 0, 1],
    wort: { einzahl: "Meldung", mehrzahl: "Meldungen", neu: "Neue Störmeldung", merkmal: "Wort", vorkommen: "kommt vor" },
    csvDatei: "stoermeldungen_instandhaltung.csv",
  },

  messwerte: {
    name: "Messwerte · Glockenkurven",
    titel: "Messwerte · Sortierstation",
    untertitel: "Zahlen statt ✓/✗ · Gaußscher Naiver Bayes · eine Glockenkurve je Klasse und Merkmal",
    messwerte: true, // eigene Darstellung, siehe glocken.js
    klassen: [
      { name: "Kunststoff", farbe: FARBE.senf },
      { name: "Aluminium", farbe: FARBE.blau },
      { name: "Stahl", farbe: FARBE.akzent },
    ],
    merkmale: [
      { name: "Induktiver Sensor", einheit: "V", min: 0, max: 10, gitter: 1, stellen: 1, csv: "induktiv_v" },
      { name: "Reflexion", einheit: "%", min: 0, max: 100, gitter: 10, stellen: 0, csv: "reflexion_prozent" },
    ],
    kurz: ["Induktiv", "Reflexion"],
    // je Klasse: Mittelwert und Streuung beider Merkmale, Anzahl
    wolken: [
      { mx: 2.2, sx: 0.7, my: 42, sy: 9, n: 16 },
      { mx: 5.3, sx: 0.75, my: 74, sy: 7, n: 12 },
      { mx: 7.2, sx: 0.75, my: 41, sy: 9, n: 12 },
    ],
    startwert: 20261225,
    neu: [6.2, 60],
    wort: { einzahl: "Werkstück", mehrzahl: "Werkstücke", neu: "Neues Werkstück", merkmal: "Messwert", vorkommen: "gemessen" },
    csvDatei: "messwerte_sortierstation.csv",
  },
};

// aktives Beispiel – wird mit setzeSzenario() umgeschaltet
let SZ = SZENARIEN.skript;

function setzeSzenario(schluessel) {
  SZ = SZENARIEN[schluessel];
}

// Kopie der Trainingsdaten (sie lassen sich per Klick verändern)
function kopiereDaten() {
  if (SZ.messwerte) {
    return glockenDaten(1);
  }
  return SZ.zeilen.map((z, i) => ({ id: i + 1, k: z.k, m: z.m.slice(), text: z.text || "" }));
}
