// =============================================================================
//  bayes.js – der Algorithmus
// =============================================================================
//  Satz von Bayes:   P(A|B) = P(B|A) · P(A) / P(B)
//
//  Angewendet auf den Klassifikator (Skript 5.2):
//    P(Klasse | Merkmale) = P(Merkmale | Klasse) · P(Klasse) / P(Merkmale)
//
//  Naiv: Die Merkmale werden als unabhängig angenommen. Dann ist
//    P(Merkmale | Klasse) = P(Merkmal₁ | Klasse) · P(Merkmal₂ | Klasse) · …
//
//  Ablauf
//    1. Grundwahrscheinlichkeit   P(Klasse) = Anzahl der Klasse / Anzahl gesamt
//    2. Zählen                    wie oft kommt jedes Merkmal in jeder Klasse vor?
//    3. bedingte Wahrscheinlichk. P(Merkmal | Klasse) = Anzahl / Anzahl der Klasse
//    4. neue Eingabe              Produkt je Klasse: P(Klasse) · Π P(Merkmal | Klasse)
//    5. normieren                 durch die Summe teilen = P(Merkmale) im Nenner
//
//  Laplace-Glättung: (Anzahl + 1) / (Anzahl der Klasse + 2)
//    verhindert, dass ein einziges nie gesehenes Merkmal das Produkt auf 0 setzt.
// =============================================================================

function zaehle(daten, anzahlKlassen, anzahlMerkmale) {
  const nK = new Array(anzahlKlassen).fill(0);
  const anz = [];
  for (let k = 0; k < anzahlKlassen; k++) {
    anz.push(new Array(anzahlMerkmale).fill(0));
  }
  for (const z of daten) {
    nK[z.k]++;
    for (let j = 0; j < anzahlMerkmale; j++) {
      anz[z.k][j] += z.m[j];
    }
  }
  return { n: daten.length, nK, anz };
}

// P(Klasse) als Bruch und Zahl
function pKlasse(z, k) {
  return { zaehler: z.nK[k], nenner: z.n, wert: z.n > 0 ? z.nK[k] / z.n : 0 };
}

// P(Merkmal j kommt vor | Klasse k) – mit oder ohne Laplace-Glättung
function pMerkmal(z, k, j, laplace) {
  const zaehler = z.anz[k][j] + (laplace ? 1 : 0);
  const nenner = z.nK[k] + (laplace ? 2 : 0);
  return { zaehler, nenner, wert: nenner > 0 ? zaehler / nenner : 0 };
}

// Bewertung einer neuen Eingabe (Array aus 1/0)
//   auchFehlende = false: nur Merkmale, die vorkommen, gehen ins Produkt ein (wie im Skript)
//   auchFehlende = true:  fehlende Merkmale zählen mit P(✗ | Klasse) = 1 − P(✓ | Klasse)
function bewerte(z, eingabe, laplace, auchFehlende) {
  const klassen = [];
  let summe = 0;
  for (let k = 0; k < z.nK.length; k++) {
    const prior = pKlasse(z, k);
    const faktoren = [];
    let produkt = prior.wert;
    eingabe.forEach((v, j) => {
      if (!v && !auchFehlende) {
        return;
      }
      const p = pMerkmal(z, k, j, laplace);
      const f = v ? p : { zaehler: p.nenner - p.zaehler, nenner: p.nenner, wert: 1 - p.wert };
      faktoren.push({ j, vorkommen: !!v, ...f });
      produkt *= f.wert;
    });
    klassen.push({ k, prior, faktoren, produkt });
    summe += produkt;
  }
  for (const c of klassen) {
    c.post = summe > 0 ? c.produkt / summe : NaN;
  }
  let sieger = -1;
  if (summe > 0) {
    sieger = 0;
    for (const c of klassen) {
      if (c.produkt > klassen[sieger].produkt) {
        sieger = c.k;
      }
    }
  }
  return { klassen, summe, sieger };
}
