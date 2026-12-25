// =============================================================================
//  KI-Klassifikation · Naiver Bayes
//  Aus Trainingsdaten mit Merkmalen (✓/✗) und bekannter Klasse werden
//  Wahrscheinlichkeiten gezählt. Eine neue Eingabe bekommt die Klasse mit der
//  größten Wahrscheinlichkeit – vier Beispiele zur Auswahl:
//    - Skript 5.2: Spam-Filter mit den Wörtern Geld, Gewinn, Meeting, Projekt
//    - Sortierstation: drei Sensoren → rotes, schwarzes, silbernes Werkstück
//    - Instandhaltung: Wörter in Störmeldungen → Mechanik, Elektrik, Pneumatik
//    - Messwerte: Sensorwerte in Volt und Prozent → eine Glockenkurve je Klasse
// =============================================================================
//
//  Dateien
//    basis.js        gemeinsame Grundlage (Layout, Farben, Kopfzeile, UI-Helfer)
//    daten.js        Trainingsdaten der vier Beispiele
//    bayes.js        der Algorithmus (Zählen, P(Merkmal|Klasse), Bayes)
//    glocken.js      Beispiel „Messwerte“: Glockenkurven statt Zählen
//    ui.js           Knöpfe, Kästchen, Auswahllisten
//    sketch.js       Ablauf, Zeichnen, Erklärungen (diese Datei)
//
//  Ablauf in fünf Schritten
//    ① P(Klasse)  ② Zählen  ③ P(Merkmal|Klasse)  ④ Produkt für die neue Eingabe
//    ⑤ Normieren (Satz von Bayes)
//
//  Bedienung
//    →         nächster Schritt
//    Leertaste automatisch ablaufen lassen / anhalten
//    R         neu starten
//    Klick     auf ✓/✗ oder die Klasse in der Trainingstabelle: Daten ändern
//    Klick     auf ein Merkmal der neuen Eingabe: an/aus
//    Ziehen    im Beispiel „Messwerte“: das neue Werkstück verschieben
//    Maus      auf eine Wahrscheinlichkeit: zugehörige Trainingsdaten leuchten
// =============================================================================

const APP_TITEL = "KI-Klassifikation";

const P_DATEN = { x: 24, y: 84, w: 820, h: 800, titel: "" };
const P_ERKL = { x: 860, y: 84, w: 716, h: 244, titel: "" };
const P_EINST = { x: 860, y: 344, w: 716, h: 132, titel: "Einstellungen" };
const P_NEU = { x: 860, y: 492, w: 716, h: 184, titel: "" };
const P_ERG = { x: 860, y: 692, w: 350, h: 192, titel: "" };
const P_BAYES = { x: 1226, y: 692, w: 350, h: 192, titel: "Satz von Bayes" };

// Spalten der Tabellen im Datenfeld
const T_X = 44;
const T_W = 780;
const SP_NR = 50; // Spalte Nr.
const SP_KL = 140; // Spalte Klasse
const SCHRITT_PAUSE = { langsam: 2800, mittel: 1700, schnell: 750 };

// -----------------------------------------------------------------------------
// Zustand
// -----------------------------------------------------------------------------
let szenario = "skript";
let daten = [];
let eingabe = [];

let laplace = false;
let auchFehlende = false;
let tempo = "mittel";

let stufe = 0; // 0 leer · 1 P(Klasse) · 2 gezählt · 3 P(M|K) · 4 Produkt · 5 normiert
let laufAuto = false;
let letzterSchritt = 0;

let zonen = []; // Klickzonen, werden in jedem Frame neu gesammelt …
let zonenFertig = []; // … und gelten ab dem nächsten Frame (für Maus und Hover)

// =============================================================================
// Start
// =============================================================================
function setup() {
  ladeSchriften();
  const [cw, ch] = zeichenflaeche();
  cnv = createCanvas(cw, ch);
  S = width / W;

  szenarioLaden("skript");
  erstelleUi();
  cnv.parent(huelle);
  layoutUi();
}

function nachFehler() {
  laufAuto = false;
}

// =============================================================================
// Hauptschleife
// =============================================================================
function draw() {
  try {
    logik();
    zonen = [];
    zeichneRahmen(() => {
      if (SZ.messwerte) {
        zeichneGlocken();
        return;
      }
      zeichneStatusZeile(statusText());
      zeichneDatenPanel();
      zeichneErklaerung();
      zeichneEinstellungen();
      zeichneNeuPanel();
      zeichneErgebnis();
      zeichneBayes();
      zeichneTooltip();
    });
    zonenFertig = zonen;
    aktualisiereUi();
    const z = zoneUnterMaus();
    cursor(z && z.klick ? HAND : ARROW);
  } catch (err) {
    behandleFehler(err);
  }
}

function logik() {
  if (laufAuto && millis() - letzterSchritt > SCHRITT_PAUSE[tempo]) {
    schritt();
  }
  if (stufe >= 5) {
    laufAuto = false;
  }
}

// =============================================================================
// Daten und Ablauf
// =============================================================================
function szenarioLaden(id) {
  szenario = id;
  setzeSzenario(id);
  daten = kopiereDaten();
  eingabe = SZ.neu.slice();
  rauschen = 1;
  neuStarten();
}

function szenarioWechseln(id) {
  if (laufAuto || id === szenario) {
    return;
  }
  szenarioLaden(id);
}

function datenZuruecksetzen() {
  daten = kopiereDaten();
  eingabe = SZ.neu.slice();
  rauschen = 1;
  zeigeHinweis("Trainingsdaten und neue Eingabe wie im Original.");
}

function zeileAnhaengen() {
  if (daten.length >= 14) {
    return;
  }
  daten.push({ id: daten.length + 1, k: 0, m: new Array(SZ.merkmale.length).fill(0), text: "" });
  zeigeHinweis("Neue Zeile angehängt – Klasse und Merkmale per Klick einstellen.");
}

function zeileLoeschen() {
  if (daten.length > 2) {
    daten.pop();
  }
}

function neuStarten() {
  laufAuto = false;
  stufe = 0;
  stufeT0 = millis();
}

function schritt() {
  letzterSchritt = millis();
  if (stufe < 5) {
    stufe++;
    stufeT0 = millis();
  }
}

function autoUmschalten() {
  if (laufAuto) {
    laufAuto = false;
    return;
  }
  if (stufe >= 5) {
    return;
  }
  laufAuto = true;
  letzterSchritt = millis() - SCHRITT_PAUSE[tempo] + 300;
}

function nk() {
  return SZ.klassen.length;
}

function nm() {
  return SZ.merkmale.length;
}

function zaehlung() {
  return zaehle(daten, nk(), nm());
}

function bewertung() {
  if (SZ.messwerte) {
    return glockenBewertung(eingabe);
  }
  return bewerte(zaehlung(), eingabe, laplace, auchFehlende);
}

// =============================================================================
// Zahlen
// =============================================================================
function f2(v) {
  return fKomma(v, 2);
}

// sehr kleine Produkte lesbar darstellen
function fProdukt(v) {
  if (v === 0) {
    return "0";
  }
  if (v >= 0.001) {
    return fKomma(v, 4);
  }
  return v.toExponential(2).replace(".", ",");
}

function bruch(p) {
  return `${p.zaehler}/${p.nenner}`;
}

function statusText() {
  const z = zaehlung();
  const verteilung = SZ.klassen.map((k, i) => `${z.nK[i]}× ${k.name}`).join(", ");
  let s = `${daten.length} ${SZ.wort.mehrzahl} mit bekannter Klasse (${verteilung}) · ${nm()} Merkmale · ${laplace ? "mit" : "ohne"} Laplace-Glättung`;
  if (stufe >= 5) {
    const b = bewertung();
    s += b.sieger >= 0 ? ` · Ergebnis: ${SZ.klassen[b.sieger].name} (${prozent(b.klassen[b.sieger].post, 1)})` : " · keine Entscheidung möglich";
  }
  return s;
}

// =============================================================================
// Klickzonen
// =============================================================================
function zone(x, y, w, h, daten) {
  zonen.push({ x, y, w, h, ...daten });
}

function zoneUnterMaus() {
  const mx = mausX();
  const my = mausY();
  for (let i = zonenFertig.length - 1; i >= 0; i--) {
    const z = zonenFertig[i];
    if (mx >= z.x && mx <= z.x + z.w && my >= z.y && my <= z.y + z.h) {
      return z;
    }
  }
  return null;
}

function maus(x, y, w, h) {
  const mx = mausX();
  const my = mausY();
  return mx >= x && mx <= x + w && my >= y && my <= y + h;
}

// =============================================================================
// Datenfeld: Trainingstabelle und Wahrscheinlichkeiten
// =============================================================================
function abschnitt(s, y) {
  noStroke();
  fill(...FARBE.text);
  textFont(TITEL);
  textStyle(BOLD);
  textSize(15);
  textAlign(LEFT, CENTER);
  text(s, T_X, y);
  textStyle(NORMAL);
}

function spalteX(j) {
  const x0 = T_X + SP_NR + SP_KL;
  const w = (T_W - SP_NR - SP_KL) / nm();
  return { x: x0 + j * w, w };
}

function klassenPille(k, cx, cy, w, aktiv) {
  const f = SZ.klassen[k].farbe;
  noStroke();
  fill(f[0], f[1], f[2], aktiv ? 255 : 36);
  rect(cx - w / 2, cy - 10, w, 20, 10);
  fill(...(aktiv ? [255, 255, 255] : f));
  textFont(SCHRIFT);
  textStyle(BOLD);
  textSize(12);
  textAlign(CENTER, CENTER);
  text(SZ.klassen[k].name, cx, cy);
  textStyle(NORMAL);
}

function zeichneHaken(v, cx, cy, leuchtet) {
  if (leuchtet) {
    noStroke();
    fill(...FARBE.senf, 70);
    rect(cx - 16, cy - 11, 32, 22, 6);
  }
  noStroke();
  textFont(SCHRIFT);
  textStyle(BOLD);
  textSize(16);
  textAlign(CENTER, CENTER);
  fill(...(v ? FARBE.gruen : FARBE.neutral));
  text(v ? "✓" : "✗", cx, cy);
  textStyle(NORMAL);
}

function zeichneDatenPanel() {
  P_DATEN.titel = SZ.titel;
  panel(P_DATEN);
  const z = zaehlung();
  const mk = markiertesFeld();

  // ---------------- Trainingstabelle ----------------
  abschnitt("Trainingsdaten", P_DATEN.y + KOPF_H + 22);
  noStroke();
  fill(...FARBE.blass);
  textFont(SCHRIFT);
  textSize(12);
  textAlign(RIGHT, CENTER);
  text("Klick auf ✓/✗ oder Klasse ändert die Daten", T_X + T_W, P_DATEN.y + KOPF_H + 22);

  const zh = daten.length > 8 ? 24 : 28;
  let y = P_DATEN.y + KOPF_H + 52;
  noStroke();
  fill(...FARBE.flaeche2);
  rect(T_X, y - 13, T_W, 26, 6);
  fill(...FARBE.grau);
  textFont(SCHRIFT);
  textStyle(BOLD);
  textSize(12);
  textAlign(CENTER, CENTER);
  text("Nr.", T_X + SP_NR / 2, y);
  text("Klasse", T_X + SP_NR + SP_KL / 2, y);
  for (let j = 0; j < nm(); j++) {
    const s = spalteX(j);
    const imInput = stufe >= 4 && (eingabe[j] || auchFehlende);
    if (imInput) {
      fill(...FARBE.senf);
    } else {
      fill(...FARBE.grau);
    }
    text(SZ.merkmale[j], s.x + s.w / 2, y);
  }
  textStyle(NORMAL);
  y += 13 + zh / 2;

  daten.forEach((r, i) => {
    const zeileLeuchtet = mk && mk.k === r.k;
    if (zeileLeuchtet) {
      noStroke();
      const f = SZ.klassen[r.k].farbe;
      fill(f[0], f[1], f[2], 20);
      rect(T_X, y - zh / 2, T_W, zh);
    }
    stroke(...FARBE.linie);
    strokeWeight(1);
    line(T_X, y + zh / 2, T_X + T_W, y + zh / 2);
    noStroke();
    fill(...FARBE.grau);
    textFont(MONO);
    textSize(12);
    textAlign(CENTER, CENTER);
    text(String(r.id), T_X + SP_NR / 2, y);
    const kx = T_X + SP_NR + SP_KL / 2;
    klassenPille(r.k, kx, y, 112, true);
    zone(kx - 56, y - 11, 112, 22, { klick: true, art: "klasse", zeile: i, tip: r.text ? `„${r.text}“ · Klick: Klasse wechseln` : "Klick: Klasse wechseln" });
    for (let j = 0; j < nm(); j++) {
      const s = spalteX(j);
      const cx = s.x + s.w / 2;
      const leuchtet = mk && mk.k === r.k && mk.j === j && r.m[j] === 1;
      zeichneHaken(r.m[j], cx, y, leuchtet);
      zone(cx - 18, y - zh / 2 + 1, 36, zh - 2, { klick: true, art: "merkmal", zeile: i, j, tip: r.text ? `„${r.text}“` : "" });
    }
    y += zh;
  });

  // ---------------- Häufigkeiten und Wahrscheinlichkeiten ----------------
  y += 22;
  abschnitt(stufe >= 3 ? "Häufigkeiten und Wahrscheinlichkeiten" : "Häufigkeiten", y);
  noStroke();
  fill(...FARBE.blass);
  textFont(SCHRIFT);
  textSize(12);
  textAlign(RIGHT, CENTER);
  if (stufe >= 3) {
    text(laplace ? "P(✓ | Klasse) = (Anzahl + 1) / (Anzahl der Klasse + 2)" : "P(✓ | Klasse) = Anzahl / Anzahl der Klasse", T_X + T_W, y);
  } else if (stufe < 1) {
    text("wird ab Schritt ① gefüllt", T_X + T_W, y);
  }
  y += 28;
  noStroke();
  fill(...FARBE.flaeche2);
  rect(T_X, y - 13, T_W, 26, 6);
  fill(...FARBE.grau);
  textFont(SCHRIFT);
  textStyle(BOLD);
  textSize(12);
  textAlign(CENTER, CENTER);
  text("Klasse", T_X + 50, y);
  text("P(Klasse)", T_X + 145, y);
  for (let j = 0; j < nm(); j++) {
    const s = spalteX(j);
    text(SZ.kurz[j] + " ✓", s.x + s.w / 2, y);
  }
  textStyle(NORMAL);
  y += 13;
  const rh = 56;
  for (let k = 0; k < nk(); k++) {
    const cy = y + rh / 2;
    stroke(...FARBE.linie);
    strokeWeight(1);
    line(T_X, y + rh, T_X + T_W, y + rh);
    klassenPille(k, T_X + 50, cy, 92, true);

    // P(Klasse)
    if (stufe >= 1) {
      const p = pKlasse(z, k);
      zeichneZelle(T_X + 145, cy, `${z.nK[k]} von ${z.n}`, `${bruch(p)}`, `= ${f2(p.wert)}`, false, false);
    }
    // Merkmale
    for (let j = 0; j < nm(); j++) {
      const s = spalteX(j);
      const cx = s.x + s.w / 2;
      if (stufe < 2) {
        continue;
      }
      const p = pMerkmal(z, k, j, laplace);
      const istMarkiert = mk && mk.k === k && mk.j === j;
      const zeile2 = stufe >= 3 ? (laplace ? `(${z.anz[k][j]}+1)/(${z.nK[k]}+2)` : bruch(p)) : "";
      const zeile3 = stufe >= 3 ? `= ${f2(p.wert)}` : "";
      zeichneZelle(cx, cy, `${z.anz[k][j]} von ${z.nK[k]}`, zeile2, zeile3, stufe >= 3 && p.wert === 0, istMarkiert, s.w - 6);
      zone(cx - s.w / 2 + 3, y + 2, s.w - 6, rh - 4, { art: "wkeit", k, j });
    }
    y += rh;
  }

  // Hinweis unten
  noStroke();
  fill(...FARBE.blass);
  textFont(SCHRIFT);
  textSize(12);
  textAlign(LEFT, CENTER);
  text("Maus auf eine Wahrscheinlichkeit:", 468, 838);
  text("die gezählten Trainingsdaten leuchten auf", 468, 856);
}

function zeichneZelle(cx, cy, z1, z2, z3, null0, markiert, breite) {
  const w = breite || 84;
  if (null0 || markiert) {
    noStroke();
    fill(...(markiert ? [...FARBE.senf, 60] : FARBE.rotFlaeche));
    rect(cx - w / 2, cy - 25, w, 50, 6);
  }
  noStroke();
  textAlign(CENTER, CENTER);
  fill(...FARBE.grau);
  textFont(SCHRIFT);
  textSize(11.5);
  text(z1, cx, cy - 15);
  fill(...FARBE.text);
  textFont(MONO);
  textSize(11.5);
  text(z2, cx, cy);
  textStyle(BOLD);
  fill(...(null0 ? FARBE.akzent : FARBE.text));
  textSize(12.5);
  text(z3, cx, cy + 15);
  textStyle(NORMAL);
}

function markiertesFeld() {
  const z = zoneUnterMaus();
  if (z && z.art === "wkeit") {
    return { k: z.k, j: z.j };
  }
  return null;
}

// =============================================================================
// Erklärfeld
// =============================================================================
function erklaerung() {
  const z = zaehlung();
  const kl = SZ.klassen;
  const wt = SZ.wort;

  if (stufe === 0) {
    return {
      titel: "Naiver Bayes · Wahrscheinlichkeiten zählen",
      text:
        `Der Klassifikator lernt aus ${daten.length} ${wt.mehrzahl}, deren Klasse bekannt ist. Er zählt nur: Wie oft kommt jede Klasse vor, ` +
        "und wie oft kommt jedes Merkmal in jeder Klasse vor? „Naiv“, weil er so tut, als hingen die Merkmale nicht voneinander ab.",
      formeln: [
        "① P(Klasse)            Anteil der Klasse an allen Daten",
        "② Zählen               Wie oft kommt jedes Merkmal pro Klasse vor?",
        "③ P(Merkmal | Klasse)  Anzahl / Anzahl der Klasse",
        "④ Produkt   ⑤ Normieren (Satz von Bayes)",
      ],
    };
  }
  if (stufe === 1) {
    return {
      titel: "① Grundwahrscheinlichkeit P(Klasse)",
      text: `Ohne irgendein Merkmal anzusehen: Wie wahrscheinlich ist jede Klasse? Man zählt die ${wt.mehrzahl} jeder Klasse und teilt durch alle ${z.n}.`,
      formeln: kl.map((c, k) => `P(${c.name}) = ${z.nK[k]}/${z.n} = ${f2(pKlasse(z, k).wert)}`),
    };
  }
  if (stufe === 2) {
    return {
      titel: "② Zählen: Wie oft kommt jedes Merkmal vor?",
      text: `Für jede Klasse wird gezählt, in wie vielen ${wt.mehrzahl} das ${wt.merkmal} ${wt.vorkommen} (✓). Die Zahlen stehen links in der unteren Tabelle.`,
      formeln: kl.map((c, k) => `${c.name.padEnd(10)} ${SZ.kurz.map((w, j) => `${w} ${z.anz[k][j]}`).join(" · ")}  (von ${z.nK[k]})`),
    };
  }
  if (stufe === 3) {
    // Beispiel: erstes Merkmal mit Anzahl > 0 in Klasse 0, und eine Null suchen
    let null0 = null;
    for (let k = 0; k < nk() && !null0; k++) {
      for (let j = 0; j < nm(); j++) {
        if (pMerkmal(z, k, j, laplace).wert === 0) {
          null0 = { k, j };
          break;
        }
      }
    }
    let j0 = SZ.kurz.length > 1 ? 1 : 0;
    const p = pMerkmal(z, 0, j0, laplace);
    const formeln = [
      laplace
        ? `P(${SZ.kurz[j0]} | ${kl[0].name}) = (${z.anz[0][j0]} + 1) / (${z.nK[0]} + 2) = ${f2(p.wert)}`
        : `P(${SZ.kurz[j0]} | ${kl[0].name}) = ${bruch(p)} = ${f2(p.wert)}`,
    ];
    if (null0) {
      formeln.push(`Achtung: P(${SZ.kurz[null0.j]} | ${kl[null0.k].name}) = 0  →  rot markiert`);
    }
    return {
      titel: "③ Bedingte Wahrscheinlichkeit P(Merkmal | Klasse)",
      text: `Wie wahrscheinlich ist das Merkmal, WENN die Klasse bekannt ist? Anzahl geteilt durch die Anzahl der Klasse. Maus auf ein Feld: Die gezählten Trainingsdaten leuchten auf.${null0 && !laplace ? " Eine 0 bedeutet: „nie gesehen“ – das wird gleich zum Problem." : ""}`,
      formeln,
    };
  }
  const b = bewertung();
  if (stufe === 4) {
    return {
      titel: `④ ${wt.neu}: Produkt je Klasse`,
      text: `Für die neue Eingabe (rechts unten auswählbar) werden je Klasse P(Klasse) und die Wahrscheinlichkeiten der ${auchFehlende ? "Merkmale (✓ und ✗)" : "vorkommenden Merkmale"} multipliziert. Naiv: als wären die Merkmale unabhängig.`,
      formeln: b.klassen.map((c) => `${kl[c.k].name.padEnd(10)} ${produktText(c)}`).slice(0, 3),
    };
  }
  if (b.summe === 0) {
    return {
      titel: "⑤ Normieren – alle Produkte sind 0!",
      text: "Jede Klasse enthält mindestens einen Faktor 0 – irgendein Merkmal wurde in dieser Klasse nie beobachtet. So ist keine Entscheidung möglich. Lösung: Laplace-Glättung einschalten.",
      formeln: b.klassen.map((c) => `${kl[c.k].name.padEnd(10)} Produkt = 0`),
    };
  }
  const s = b.klassen[b.sieger];
  return {
    titel: `⑤ Normieren → ${kl[b.sieger].name} (${prozent(s.post, 1)})`,
    text: "Die Produkte sind noch keine Wahrscheinlichkeiten. Teilt man jedes durch ihre Summe, ergeben sie zusammen 100 %. Diese Summe ist der Nenner P(Merkmale) im Satz von Bayes.",
    formeln: [`Summe = ${b.klassen.map((c) => fProdukt(c.produkt)).join(" + ")} = ${fProdukt(b.summe)}`, ...b.klassen.map((c) => `P(${kl[c.k].name} | Eingabe) = ${fProdukt(c.produkt)} / ${fProdukt(b.summe)} = ${prozent(c.post, 1)}`)],
  };
}

function produktText(c) {
  const teile = [f2(c.prior.wert)].concat(c.faktoren.map((f) => f2(f.wert)));
  return `${teile.join(" · ")} = ${fProdukt(c.produkt)}`;
}

function zeichneErklaerung() {
  const e = erklaerung();
  P_ERKL.titel = e.titel;
  panel(P_ERKL);
  zeichneErklaerText(P_ERKL, e);
}

function zeichneEinstellungen() {
  const p = P_EINST;
  panel(p);
  noStroke();
  fill(...FARBE.blass);
  textFont(SCHRIFT);
  textSize(12);
  textAlign(LEFT, TOP);
  const t = szenario === "sortierung" ? "Tipp: Alle drei Sensoren schalten – ohne Laplace-Glättung ist jede Klasse 0. Warum?" : "Tipp: In der Trainingstabelle ein ✓ umschalten und beobachten, wie sich alle Wahrscheinlichkeiten ändern.";
  text(t, p.x + 16, p.y + p.h - 22);
}

// =============================================================================
// Neue Eingabe
// =============================================================================
function zeichneNeuPanel() {
  const p = P_NEU;
  const wt = SZ.wort;
  p.titel = `${wt.neu}: Welche ${wt.merkmal === "Wort" ? "Wörter kommen" : "Sensoren schalten"} vor?`;
  panel(p);

  // Merkmale als Schalter
  const n = nm();
  const gap = 8;
  const cw = Math.min(150, (p.w - 32 - gap * (n - 1)) / n);
  let x = p.x + 16;
  const y = p.y + KOPF_H + 12;
  for (let j = 0; j < n; j++) {
    const an = eingabe[j] === 1;
    const hover = maus(x, y, cw, 34);
    stroke(...(an ? FARBE.gruen : FARBE.linie));
    strokeWeight(hover ? 2.4 : 1.4);
    fill(...(an ? FARBE.gruenFlaeche : FARBE.flaeche));
    rect(x, y, cw, 34, 17);
    noStroke();
    fill(...(an ? FARBE.gruen : FARBE.blass));
    textFont(SCHRIFT);
    textStyle(BOLD);
    textSize(13);
    textAlign(CENTER, CENTER);
    text(`${an ? "✓" : "✗"} ${SZ.kurz[j]}`, x + cw / 2, y + 17);
    textStyle(NORMAL);
    zone(x, y, cw, 34, { klick: true, art: "eingabe", j, tip: "Klick: an/aus" });
    x += cw + gap;
  }

  // Produkt je Klasse
  let ty = y + (nk() === 3 ? 46 : 56);
  if (stufe < 4) {
    noStroke();
    fill(...FARBE.grau);
    textFont(SCHRIFT);
    textSize(13);
    textAlign(LEFT, TOP);
    text("Die Eingabe kann schon jetzt gewählt werden.\nIn Schritt ④ wird hier je Klasse das Produkt berechnet.", p.x + 16, ty - 4);
    return;
  }
  const b = bewertung();
  for (const c of b.klassen) {
    const f = SZ.klassen[c.k].farbe;
    noStroke();
    fill(...f);
    circle(p.x + 22, ty + 7, 9);
    fill(...FARBE.text);
    textFont(SCHRIFT);
    textStyle(BOLD);
    textSize(12.5);
    textAlign(LEFT, CENTER);
    text(SZ.klassen[c.k].name, p.x + 32, ty + 7);
    textStyle(NORMAL);
    const terme = [`P(${SZ.klassen[c.k].name})`].concat(c.faktoren.map((fk) => `P(${fk.vorkommen ? "" : "¬"}${SZ.kurz[fk.j]})`));
    textFont(MONO);
    textSize(12);
    fill(...FARBE.blass);
    text(terme.join("·"), p.x + 120, ty + 1);
    fill(...(c.produkt === 0 ? FARBE.akzent : FARBE.text));
    textStyle(c.k === b.sieger && stufe >= 5 ? BOLD : NORMAL);
    text(produktText(c), p.x + 120, ty + 15);
    textStyle(NORMAL);
    ty += nk() === 3 ? 31 : 36;
  }
}

// =============================================================================
// Ergebnis
// =============================================================================
function zeichneErgebnis() {
  const p = P_ERG;
  p.titel = "Ergebnis P(Klasse | Eingabe)";
  panel(p);
  if (stufe < 5) {
    leerText(p, "Nach dem Normieren steht hier,\nwie wahrscheinlich jede Klasse ist.");
    return;
  }
  const b = bewertung();
  if (b.summe === 0) {
    noStroke();
    fill(...FARBE.akzent);
    textFont(SCHRIFT);
    textStyle(BOLD);
    textSize(14);
    textAlign(CENTER, CENTER);
    text("Alle Produkte sind 0 –\nkeine Entscheidung möglich.", p.x + p.w / 2, p.y + 90);
    textStyle(NORMAL);
    fill(...FARBE.grau);
    textSize(12);
    text("→ Laplace-Glättung einschalten", p.x + p.w / 2, p.y + 140);
    return;
  }
  let y = p.y + KOPF_H + 22;
  const bh = nk() === 3 ? 38 : 50;
  const bx = p.x + 16;
  const bw = p.w - 32 - 64;
  for (const c of b.klassen) {
    const kl = SZ.klassen[c.k];
    noStroke();
    fill(...FARBE.grau);
    textFont(SCHRIFT);
    textSize(12);
    textStyle(c.k === b.sieger ? BOLD : NORMAL);
    textAlign(LEFT, CENTER);
    text(kl.name + (c.k === b.sieger ? "  ✓" : ""), bx, y);
    textStyle(NORMAL);
    fill(...FARBE.flaeche2);
    rect(bx, y + 9, bw, 13, 4);
    fill(...kl.farbe);
    rect(bx, y + 9, bw * c.post, 13, 4);
    fill(...FARBE.text);
    textFont(MONO);
    textStyle(c.k === b.sieger ? BOLD : NORMAL);
    textAlign(RIGHT, CENTER);
    text(prozent(c.post, 1), p.x + p.w - 16, y + 15);
    textStyle(NORMAL);
    y += bh;
  }
}

// =============================================================================
// Satz von Bayes – mit den Zahlen der Siegerklasse
// =============================================================================
function zeichneBayes() {
  const p = P_BAYES;
  panel(p);
  const x = p.x + 16;
  let y = p.y + KOPF_H + 18;
  noStroke();
  fill(...FARBE.text);
  textFont(MONO);
  textStyle(BOLD);
  textSize(12.5);
  textAlign(LEFT, CENTER);
  text("P(K | x) = P(x | K) · P(K) / P(x)", x, y);
  textStyle(NORMAL);
  y += 20;
  textFont(SCHRIFT);
  textSize(11.5);
  fill(...FARBE.grau);
  text("x = Eingabe, K = Klasse", x, y);
  if (stufe < 5) {
    y += 26;
    for (const z of umbrechen("P(x | K): Produkt der Merkmals-Wahrscheinlichkeiten (naiv). P(x): Summe über alle Klassen – sorgt dafür, dass zusammen 100 % herauskommen.", p.w - 32)) {
      text(z, x, y);
      y += 16;
    }
    return;
  }
  const b = bewertung();
  if (b.summe === 0) {
    y += 30;
    fill(...FARBE.akzent);
    text("P(x) = 0 → Division durch 0!", x, y);
    return;
  }
  const c = b.klassen[b.sieger];
  const name = SZ.klassen[b.sieger].name;
  const pxk = c.produkt / c.prior.wert;
  y += 26;
  textFont(MONO);
  textSize(12);
  fill(...FARBE.text);
  const zeilen = [
    `P(x | ${name}) = ${fProdukt(pxk)}`,
    `P(${name}) = ${f2(c.prior.wert)}`,
    `P(x) = ${fProdukt(b.summe)}`,
  ];
  for (const z of zeilen) {
    text(z, x, y);
    y += 18;
  }
  y += 4;
  textStyle(BOLD);
  fill(...SZ.klassen[b.sieger].farbe);
  text(`P(${name} | x) = ${prozent(c.post, 1)}`, x, y);
  textStyle(NORMAL);
}

// -----------------------------------------------------------------------------
// Tooltip
// -----------------------------------------------------------------------------
function zeichneTooltip() {
  const z = zoneUnterMaus();
  if (!z) {
    return;
  }
  if (z.art === "wkeit" && stufe >= 3) {
    const zz = zaehlung();
    const p = pMerkmal(zz, z.k, z.j, laplace);
    tooltip([`P(${SZ.kurz[z.j]} ✓ | ${SZ.klassen[z.k].name}) = ${laplace ? `(${zz.anz[z.k][z.j]} + 1) / (${zz.nK[z.k]} + 2)` : bruch(p)} = ${f2(p.wert)}`, `In ${zz.anz[z.k][z.j]} von ${zz.nK[z.k]} ${SZ.wort.mehrzahl} der Klasse „${SZ.klassen[z.k].name}“ ${SZ.wort.vorkommen} „${SZ.kurz[z.j]}“.`]);
  } else if (z.tip) {
    tooltip(z.tip);
  }
}

// =============================================================================
// Eingaben
// =============================================================================
function mousePressed() {
  if (laufAuto) {
    return;
  }
  if (SZ.messwerte) {
    glockenZiehen(true);
    return;
  }
  const z = zoneUnterMaus();
  if (!z || !z.klick) {
    return;
  }
  if (z.art === "klasse") {
    daten[z.zeile].k = (daten[z.zeile].k + 1) % nk();
  } else if (z.art === "merkmal") {
    daten[z.zeile].m[z.j] = 1 - daten[z.zeile].m[z.j];
  } else if (z.art === "eingabe") {
    eingabe[z.j] = 1 - eingabe[z.j];
  }
}

function mouseDragged() {
  if (SZ.messwerte) {
    glockenZiehen(false);
  }
}

function mouseReleased() {
  ziehtNeu = false;
}

function keyPressed() {
  if (!tastaturFrei()) {
    return true;
  }
  if (key === "ArrowRight") {
    if (!laufAuto) {
      schritt();
    }
    return false;
  }
  if (key === " ") {
    autoUmschalten();
    return false;
  }
  if ((key === "r" || key === "R") && !laufAuto) {
    neuStarten();
    return false;
  }
  return true;
}

// =============================================================================
// Daten als CSV speichern (z. B. für Orange: Naive Bayes-Widget)
// =============================================================================
function csvSpeichern() {
  if (SZ.messwerte) {
    glockenCsv();
    return;
  }
  const kopf = ["nr", "klasse"].concat(SZ.kurz.map((w) => w.toLowerCase()));
  const zeilen = [kopf.join(";")];
  for (const r of daten) {
    zeilen.push([r.id, SZ.klassen[r.k].name].concat(r.m.map((v) => (v ? "ja" : "nein"))).join(";"));
  }
  ladeHerunter(SZ.csvDatei, zeilen.join("\n") + "\n");
}
