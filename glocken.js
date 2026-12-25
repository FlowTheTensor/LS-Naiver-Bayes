// =============================================================================
//  glocken.js – Beispiel „Messwerte“: Naiver Bayes mit Glockenkurven
// =============================================================================
//  Bei ✓/✗-Merkmalen kann man zählen. Bei Messwerten (5,3 V) geht das nicht,
//  weil kaum ein Wert zweimal genau gleich vorkommt. Deshalb beschreibt der
//  Gaußsche Naive Bayes jede Klasse je Merkmal durch zwei Zahlen:
//    μ (Mittelwert) und σ (Streuung)  →  Glockenkurve (Normalverteilung)
//
//  Die Höhe der Glockenkurve p(x | Klasse) ersetzt die gezählte
//  Wahrscheinlichkeit. Der restliche Rechenweg bleibt gleich:
//    P(Klasse) · p(x₁ | Klasse) · p(x₂ | Klasse), danach normieren.
//
//  Die Kurvenhöhe ist eine Dichte, keine Wahrscheinlichkeit (sie kann bei
//  schmalen Kurven auch größer als 1 werden). Für den Vergleich genügt sie.
//  σ wird wie in sklearn (GaussianNB) mit n im Nenner berechnet.
// =============================================================================

const GPLOT = { x: 204, y: 158, w: 610, h: 500 }; // Diagramm
const KURVE_TIEFE = 108; // größte Höhe der Glockenkurven in Pixeln
const KURVE_X = GPLOT.x - 32; // Grundlinie der Kurven links …
const KURVE_Y = GPLOT.y + GPLOT.h + 24; // … und unten

let rauschen = 1; // Streuung der Sensoren (Faktor)
let flaechenAn = false;
let stufeT0 = 0; // Beginn des aktuellen Schritts (für die Animation)
let ziehtNeu = false;
let flaechenBild = null; // {schluessel, bild}

// -----------------------------------------------------------------------------
// Daten: gleicher Startwert, nur die Streuung ändert sich
// -----------------------------------------------------------------------------
function glockenDaten(faktor) {
  const [m1, m2] = SZ.merkmale;
  const rnd = zufallsGenerator(SZ.startwert);
  const liste = [];
  SZ.wolken.forEach((w, k) => {
    for (let i = 0; i < w.n; i++) {
      // Ausreißer begrenzen, damit alle Punkte im Diagramm bleiben
      const a = begrenzen(gaussZahl(rnd), -2, 2);
      const b = begrenzen(gaussZahl(rnd), -2, 2);
      liste.push({
        id: liste.length + 1,
        k,
        m: [begrenzen(w.mx + a * w.sx * faktor, m1.min, m1.max), begrenzen(w.my + b * w.sy * faktor, m2.min, m2.max)],
      });
    }
  });
  return liste;
}

function rauschenSetzen(v) {
  rauschen = v;
  daten = glockenDaten(rauschen);
}

// Anzahl, Mittelwert und Streuung je Klasse und Merkmal
function glockenStatistik(liste) {
  const s = SZ.klassen.map(() => ({ n: 0, mu: [0, 0], sigma: [0, 0] }));
  for (const p of liste) {
    s[p.k].n++;
    for (let j = 0; j < 2; j++) {
      s[p.k].mu[j] += p.m[j];
    }
  }
  for (const c of s) {
    c.mu = c.mu.map((v) => v / c.n);
  }
  for (const p of liste) {
    for (let j = 0; j < 2; j++) {
      s[p.k].sigma[j] += (p.m[j] - s[p.k].mu[j]) ** 2;
    }
  }
  for (const c of s) {
    c.sigma = c.sigma.map((v) => Math.sqrt(v / c.n));
  }
  return s;
}

// Höhe der Glockenkurve an der Stelle x
function glocke(x, mu, sigma) {
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
}

// gleicher Aufbau wie bewerte() in bayes.js, damit Ergebnis- und Bayes-Feld passen
function glockenBewertung(x, statistik) {
  const s = statistik || glockenStatistik(daten);
  const n = daten.length;
  let summe = 0;
  const klassen = s.map((c, k) => {
    const prior = { zaehler: c.n, nenner: n, wert: c.n / n };
    const faktoren = [0, 1].map((j) => ({ j, vorkommen: true, wert: glocke(x[j], c.mu[j], c.sigma[j]) }));
    const produkt = prior.wert * faktoren[0].wert * faktoren[1].wert;
    summe += produkt;
    return { k, prior, faktoren, produkt };
  });
  let sieger = 0;
  for (const c of klassen) {
    c.post = summe > 0 ? c.produkt / summe : NaN;
    if (c.produkt > klassen[sieger].produkt) {
      sieger = c.k;
    }
  }
  return { klassen, summe, sieger: summe > 0 ? sieger : -1 };
}

// -----------------------------------------------------------------------------
// Umrechnung und Texte
// -----------------------------------------------------------------------------
function gx(v) {
  const m = SZ.merkmale[0];
  return GPLOT.x + ((v - m.min) / (m.max - m.min)) * GPLOT.w;
}

function gy(v) {
  const m = SZ.merkmale[1];
  return GPLOT.y + GPLOT.h - ((v - m.min) / (m.max - m.min)) * GPLOT.h;
}

function messText(v, j) {
  return fKomma(v, SZ.merkmale[j].stellen) + " " + SZ.merkmale[j].einheit;
}

function dichteText(v) {
  return v >= 0.0001 ? fKomma(v, 4) : v.toExponential(1).replace(".", ",");
}

// Fortschritt der Animation des Schritts st (0 = noch nicht, 1 = fertig)
function fortschritt(st) {
  if (stufe < st) {
    return 0;
  }
  if (stufe > st) {
    return 1;
  }
  const dauer = Math.min(1100, SCHRITT_PAUSE[tempo] * 0.6);
  return weich(begrenzen((millis() - stufeT0) / dauer, 0, 1));
}

// Pixel je Dichte-Einheit: bei normaler Streuung ist die höchste Kurve 60 % hoch
function kurvenMassstab(j) {
  let hoch = 0;
  for (const w of SZ.wolken) {
    hoch = Math.max(hoch, 1 / ((j === 0 ? w.sx : w.sy) * 0.87 * Math.sqrt(2 * Math.PI)));
  }
  return (KURVE_TIEFE * 0.6) / hoch;
}

// -----------------------------------------------------------------------------
// Zeichnen
// -----------------------------------------------------------------------------
function zeichneGlocken() {
  const s = glockenStatistik(daten);
  zeichneStatusZeile(glockenStatus());
  zeichneGlockenDiagramm(s);
  zeichneGlockenErklaerung(s);
  zeichneGlockenEinstellungen();
  zeichneGlockenNeu(s);
  zeichneErgebnis();
  zeichneBayes();
}

function glockenStatus() {
  let t = `${daten.length} Werkstücke mit bekannter Klasse (${SZ.klassen.map((c, k) => `${daten.filter((p) => p.k === k).length}× ${c.name}`).join(", ")}) · 2 Messwerte je Werkstück`;
  if (stufe >= 5) {
    const b = bewertung();
    t += ` · Ergebnis: ${SZ.klassen[b.sieger].name} (${prozent(b.klassen[b.sieger].post, 1)})`;
  }
  return t;
}

function zeichneGlockenDiagramm(s) {
  P_DATEN.titel = SZ.titel;
  panel(P_DATEN);
  const [m1, m2] = SZ.merkmale;
  const P = GPLOT;

  // Legende
  let lx = P.x;
  const ly = P_DATEN.y + KOPF_H + 20;
  SZ.klassen.forEach((c, k) => {
    noStroke();
    fill(...c.farbe);
    circle(lx + 6, ly, 11);
    fill(...FARBE.text);
    textFont(SCHRIFT);
    textStyle(BOLD);
    textSize(13);
    textAlign(LEFT, CENTER);
    text(c.name, lx + 17, ly);
    lx += 17 + textWidth(c.name);
    textStyle(NORMAL);
    if (stufe >= 1) {
      fill(...FARBE.grau);
      const t = `  ${s[k].n} von ${daten.length}`;
      text(t, lx, ly);
      lx += textWidth(t);
    }
    lx += 26;
  });

  // Fläche und Gitter
  stroke(...FARBE.linie);
  strokeWeight(1);
  fill(...FARBE.papier);
  rect(P.x, P.y, P.w, P.h);
  if (flaechenAn && stufe >= 3) {
    zeichneFlaechen(s);
  }
  textFont(MONO);
  textSize(11);
  for (let v = m1.min; v <= m1.max + 1e-9; v += m1.gitter) {
    stroke(...FARBE.linie);
    line(gx(v), P.y, gx(v), P.y + P.h);
    noStroke();
    fill(...FARBE.blass);
    textAlign(CENTER, CENTER);
    text(v, gx(v), P.y + P.h + 11);
  }
  for (let v = m2.min; v <= m2.max + 1e-9; v += m2.gitter) {
    stroke(...FARBE.linie);
    line(P.x, gy(v), P.x + P.w, gy(v));
    noStroke();
    fill(...FARBE.blass);
    textAlign(RIGHT, CENTER);
    text(v, P.x - 6, gy(v));
  }
  noStroke();
  fill(...FARBE.grau);
  textFont(SCHRIFT);
  textSize(13);
  textAlign(CENTER, CENTER);
  text(`${m1.name} in ${m1.einheit}`, P.x + P.w / 2, KURVE_Y + KURVE_TIEFE + 14);
  push();
  translate(P_DATEN.x + 18, P.y + P.h / 2);
  rotate(-HALF_PI);
  text(`${m2.name} in ${m2.einheit}`, 0, 0);
  pop();

  // Ellipsen: 1σ und 2σ (nach den Glockenkurven)
  const f3 = fortschritt(3);
  if (f3 > 0) {
    clipRechteck(P.x, P.y, P.w, P.h);
    s.forEach((c, k) => {
      const f = SZ.klassen[k].farbe;
      const rx = (c.sigma[0] / (m1.max - m1.min)) * P.w * 2;
      const ry = (c.sigma[1] / (m2.max - m2.min)) * P.h * 2;
      noFill();
      stroke(f[0], f[1], f[2], 230 * f3);
      strokeWeight(1.6);
      ellipse(gx(c.mu[0]), gy(c.mu[1]), rx, ry);
      gestrichelt(true);
      ellipse(gx(c.mu[0]), gy(c.mu[1]), rx * 2, ry * 2);
      gestrichelt(false);
    });
    clipEnde();
  }

  // Punkte
  for (const p of daten) {
    const f = SZ.klassen[p.k].farbe;
    stroke(...FARBE.flaeche);
    strokeWeight(1.3);
    fill(f[0], f[1], f[2], stufe >= 4 ? 150 : 255);
    circle(gx(p.m[0]), gy(p.m[1]), 12);
  }

  // Schritt ②: jeder Punkt wandert als kleiner Punkt auf beide Achsen
  const f2a = fortschritt(2);
  stroke(...FARBE.neutral);
  strokeWeight(1);
  if (f2a > 0) {
    line(P.x, KURVE_Y, P.x + P.w, KURVE_Y);
    line(KURVE_X, P.y, KURVE_X, P.y + P.h);
  }

  // Schritt ③: Glockenkurven wachsen aus den Achsen
  if (f3 > 0) {
    zeichneKurven(s, f3);
  }
  if (f2a > 0) {
    noStroke();
    for (const p of daten) {
      const f = SZ.klassen[p.k].farbe;
      fill(f[0], f[1], f[2], 200);
      const px = gx(p.m[0]);
      const py = gy(p.m[1]);
      circle(px, py + (KURVE_Y - py) * f2a, 6);
      circle(px + (KURVE_X - px) * f2a, py, 6);
    }
  }
  if (stufe === 2 && f2a >= 1) {
    zeichneMittelwerte(s);
  }

  if (stufe >= 4) {
    zeichneNeuesTeil(s);
  } else if (stufe < 2) {
    noStroke();
    fill(...FARBE.blass);
    textFont(SCHRIFT);
    textSize(12);
    textAlign(CENTER, CENTER);
    text("Hier entstehen ab Schritt ② die Glockenkurven für den Sensor", P.x + P.w / 2, KURVE_Y + 44);
  }

  noStroke();
  fill(...FARBE.blass);
  textFont(SCHRIFT);
  textSize(12);
  textAlign(LEFT, CENTER);
  let t = "Jeder Punkt ist ein Werkstück, von dem bekannt ist, woraus es besteht.";
  if (stufe === 2) {
    t = "Senkrechter Strich = Mittelwert μ, Klammer = μ ± σ (Streuung).";
  } else if (stufe === 3) {
    t = "Ellipsen: Hier liegen die meisten Teile der Klasse (innen 1 σ, gestrichelt 2 σ).";
  } else if (stufe >= 4) {
    t = "Das neue Werkstück lässt sich mit der Maus ziehen. Die Höhe der Kurven an seinen Linien zählt.";
  }
  text(t, P_DATEN.x + 18, P_DATEN.y + P_DATEN.h - 30);
}

function zeichneMittelwerte(s) {
  const n = SZ.klassen.length;
  s.forEach((c, k) => {
    const f = SZ.klassen[k].farbe;
    stroke(...f);
    strokeWeight(2);
    // letzte Klasse oben, damit keine Mittelwert-Linie durch eine Beschriftung läuft
    const y = KURVE_Y + 20 + (n - 1 - k) * 24;
    const x0 = gx(c.mu[0] - c.sigma[0]);
    const x1 = gx(c.mu[0] + c.sigma[0]);
    line(x0, y, x1, y);
    line(x0, y - 4, x0, y + 4);
    line(x1, y - 4, x1, y + 4);
    line(gx(c.mu[0]), KURVE_Y, gx(c.mu[0]), y + 6);
    const x = KURVE_X - 20 - k * 24;
    const y0 = gy(c.mu[1] - c.sigma[1]);
    const y1 = gy(c.mu[1] + c.sigma[1]);
    line(x, y0, x, y1);
    line(x - 4, y0, x + 4, y0);
    line(x - 4, y1, x + 4, y1);
    line(KURVE_X, gy(c.mu[1]), x - 6, gy(c.mu[1]));
    noStroke();
    fill(...f);
    textFont(MONO);
    textStyle(BOLD);
    textSize(12);
    const rechts = k === n - 1 && x1 > GPLOT.x + GPLOT.w - 130;
    textAlign(rechts ? RIGHT : LEFT, CENTER);
    text(`μ = ${fKomma(c.mu[0], 1)}  σ = ${fKomma(c.sigma[0], 1)}`, rechts ? x0 - 8 : x1 + 8, y);
    textStyle(NORMAL);
  });
}

function zeichneKurven(s, f) {
  const [m1, m2] = SZ.merkmale;
  const N = 120;
  for (let j = 0; j < 2; j++) {
    const m = j === 0 ? m1 : m2;
    const mass = kurvenMassstab(j) * f;
    s.forEach((c, k) => {
      const farbe = SZ.klassen[k].farbe;
      const punkte = [];
      for (let i = 0; i <= N; i++) {
        const v = m.min + ((m.max - m.min) * i) / N;
        const h = Math.min(KURVE_TIEFE, glocke(v, c.mu[j], c.sigma[j]) * mass);
        punkte.push(j === 0 ? [gx(v), KURVE_Y + h] : [KURVE_X - h, gy(v)]);
      }
      noStroke();
      fill(farbe[0], farbe[1], farbe[2], 50);
      beginShape();
      vertex(...(j === 0 ? [GPLOT.x, KURVE_Y] : [KURVE_X, GPLOT.y + GPLOT.h]));
      for (const p of punkte) {
        vertex(...p);
      }
      vertex(...(j === 0 ? [GPLOT.x + GPLOT.w, KURVE_Y] : [KURVE_X, GPLOT.y]));
      endShape(CLOSE);
      // Umriss nur dort, wo die Kurve sichtbar über der Achse liegt
      stroke(...farbe);
      strokeWeight(2);
      for (let i = 1; i <= N; i++) {
        const [a, b] = [punkte[i - 1], punkte[i]];
        const hoehe = j === 0 ? Math.max(a[1], b[1]) - KURVE_Y : KURVE_X - Math.min(a[0], b[0]);
        if (hoehe > 0.8) {
          line(...a, ...b);
        }
      }
    });
  }
}

function zeichneNeuesTeil(s) {
  const f = fortschritt(4);
  const px = gx(eingabe[0]);
  const py = gy(eingabe[1]);
  stroke(...FARBE.text);
  strokeWeight(1.5);
  gestrichelt(true);
  line(px, py, px, py + (KURVE_Y + KURVE_TIEFE - py) * f);
  line(px, py, px + (KURVE_X - KURVE_TIEFE - px) * f, py);
  gestrichelt(false);
  // Schnittpunkte mit den Kurven
  if (f >= 1) {
    const mass = [kurvenMassstab(0), kurvenMassstab(1)];
    s.forEach((c, k) => {
      stroke(...FARBE.flaeche);
      strokeWeight(1.5);
      fill(...SZ.klassen[k].farbe);
      circle(px, KURVE_Y + Math.min(KURVE_TIEFE, glocke(eingabe[0], c.mu[0], c.sigma[0]) * mass[0]), 11);
      circle(KURVE_X - Math.min(KURVE_TIEFE, glocke(eingabe[1], c.mu[1], c.sigma[1]) * mass[1]), py, 11);
    });
  }
  const b = bewertung();
  stroke(...FARBE.text);
  strokeWeight(2.5);
  fill(...(stufe >= 5 ? SZ.klassen[b.sieger].farbe : FARBE.flaeche));
  circle(px, py, 21);
  noStroke();
  fill(...(stufe >= 5 ? [255, 255, 255] : FARBE.text));
  textFont(SCHRIFT);
  textStyle(BOLD);
  textSize(13);
  textAlign(CENTER, CENTER);
  text(stufe >= 5 ? "✓" : "?", px, py + 1);
  textStyle(NORMAL);
}

// Welche Klasse gewinnt an welcher Stelle? (als kleines Bild zwischengespeichert)
function zeichneFlaechen(s) {
  const schluessel = `${rauschen}|${dunkelModus}`;
  if (!flaechenBild || flaechenBild.schluessel !== schluessel) {
    const [m1, m2] = SZ.merkmale;
    const nx = 156;
    const ny = 120;
    const bild = document.createElement("canvas");
    bild.width = nx;
    bild.height = ny;
    const ctx = bild.getContext("2d");
    const d = ctx.createImageData(nx, ny);
    for (let i = 0; i < ny; i++) {
      for (let j = 0; j < nx; j++) {
        const x = m1.min + ((j + 0.5) / nx) * (m1.max - m1.min);
        const y = m2.max - ((i + 0.5) / ny) * (m2.max - m2.min);
        const b = glockenBewertung([x, y], s);
        const f = b.sieger >= 0 ? SZ.klassen[b.sieger].farbe : FARBE.papier;
        const o = 4 * (i * nx + j);
        d.data[o] = f[0];
        d.data[o + 1] = f[1];
        d.data[o + 2] = f[2];
        d.data[o + 3] = 48;
      }
    }
    ctx.putImageData(d, 0, 0);
    flaechenBild = { schluessel, bild };
  }
  drawingContext.drawImage(flaechenBild.bild, GPLOT.x, GPLOT.y, GPLOT.w, GPLOT.h);
}

// -----------------------------------------------------------------------------
// Erklärungen und rechte Felder
// -----------------------------------------------------------------------------
function glockenErklaerung(s) {
  const kl = SZ.klassen;
  if (stufe === 0) {
    return {
      titel: "Naiver Bayes mit Messwerten",
      text:
        "Die Sensoren liefern jetzt Zahlen statt ✓/✗. Zählen hilft nicht mehr, denn kaum ein Messwert kommt zweimal genau gleich vor. " +
        "Stattdessen merkt sich der Klassifikator für jede Klasse, wo ihre Messwerte liegen und wie stark sie streuen.",
      formeln: ["① P(Klasse)      ② Mittelwert μ und Streuung σ", "③ Glockenkurve je Klasse und Messwert", "④ Produkt der Kurvenhöhen   ⑤ Normieren"],
    };
  }
  if (stufe === 1) {
    return {
      titel: "① Grundwahrscheinlichkeit P(Klasse)",
      text: "Wie bei den ✓/✗-Beispielen: Wie oft kommt jede Klasse in den Trainingsdaten vor? Das gilt, bevor irgendein Messwert bekannt ist.",
      formeln: kl.map((c, k) => `${`P(${c.name})`.padEnd(14)} = ${s[k].n}/${daten.length} = ${f2(s[k].n / daten.length)}`),
    };
  }
  if (stufe === 2) {
    return {
      titel: "② Mittelwert und Streuung statt Zählen",
      text: "Jeder Punkt wird auf beide Achsen übertragen. „Naiv“ heißt hier: Jede Achse wird für sich allein betrachtet. Aus den Punkten auf der Achse entstehen je Klasse der Mittelwert μ und die Streuung σ.",
      formeln: kl.map((c, k) => `${c.name.padEnd(10)} Induktiv ${fKomma(s[k].mu[0], 1)} ± ${fKomma(s[k].sigma[0], 1)} V   Reflexion ${fKomma(s[k].mu[1], 0)} ± ${fKomma(s[k].sigma[1], 0)} %`),
    };
  }
  if (stufe === 3) {
    return {
      titel: "③ Glockenkurven p(x | Klasse)",
      text: "μ gibt die Mitte der Glockenkurve vor, σ ihre Breite. Hoch heißt: Dieser Messwert ist für die Klasse typisch. Auf jeder Achse überlappen sich zwei Kurven. Ein Messwert allein reicht also nicht immer aus.",
      formeln: ["p(x | K) = 1/(σ·√(2π)) · e^(−(x−μ)² / (2σ²))", "Reflexion: Kunststoff ≈ Stahl  ·  Induktiv trennt beide"],
    };
  }
  const b = bewertung();
  if (stufe === 4) {
    return {
      titel: "④ Neues Werkstück: Kurvenhöhen multiplizieren",
      text: "Von den Messwerten des neuen Teils geht es senkrecht und waagerecht zu den Kurven. Die Höhe an dieser Stelle wird für jede Klasse abgelesen und zusammen mit P(Klasse) multipliziert.",
      formeln: b.klassen.map((c) => `${kl[c.k].name.padEnd(10)} ${f2(c.prior.wert)} · ${dichteText(c.faktoren[0].wert)} · ${dichteText(c.faktoren[1].wert)} = ${fProdukt(c.produkt)}`),
    };
  }
  const g = b.klassen[b.sieger];
  return {
    titel: `⑤ Normieren → ${kl[b.sieger].name} (${prozent(g.post, 1)})`,
    text: "Jedes Produkt wird durch die Summe aller Produkte geteilt, damit zusammen 100 % herauskommen. Ziehe das Teil zwischen zwei Gruppen: Wo kippt die Entscheidung?",
    formeln: [`Summe = ${fProdukt(b.summe)}`, ...b.klassen.map((c) => `${`P(${kl[c.k].name} | x)`.padEnd(18)} = ${prozent(c.post, 1)}`)],
  };
}

function zeichneGlockenErklaerung(s) {
  const e = glockenErklaerung(s);
  P_ERKL.titel = e.titel;
  panel(P_ERKL);
  zeichneErklaerText(P_ERKL, e);
}

function zeichneGlockenEinstellungen() {
  const p = P_EINST;
  panel(p);
  noStroke();
  fill(...FARBE.blass);
  textFont(SCHRIFT);
  textSize(12);
  textAlign(LEFT, TOP);
  let t = "Tipp: Mehr Streuung macht die Glockenkurven breit und flach. Was passiert mit der Entscheidung?";
  if (flaechenAn && stufe < 3) {
    t = "Die Entscheidungsflächen erscheinen, sobald es Glockenkurven gibt (Schritt ③).";
  }
  text(t, p.x + 16, p.y + p.h - 22);
}

function zeichneGlockenNeu(s) {
  const p = P_NEU;
  p.titel = "Neues Werkstück: Was messen die Sensoren?";
  panel(p);
  let ty = p.y + KOPF_H + 54;
  noStroke();
  if (stufe < 4) {
    fill(...FARBE.grau);
    textFont(SCHRIFT);
    textSize(13);
    textAlign(LEFT, TOP);
    text("Die Messwerte lassen sich schon jetzt einstellen.\nAb Schritt ④ erscheint das Teil im Diagramm.", p.x + 16, ty);
    return;
  }
  const b = glockenBewertung(eingabe, s);
  for (const c of b.klassen) {
    const kl = SZ.klassen[c.k];
    noStroke();
    fill(...kl.farbe);
    circle(p.x + 22, ty + 7, 9);
    fill(...FARBE.text);
    textFont(SCHRIFT);
    textStyle(BOLD);
    textSize(12.5);
    textAlign(LEFT, CENTER);
    text(kl.name, p.x + 32, ty + 7);
    textStyle(NORMAL);
    textFont(MONO);
    textSize(12);
    fill(...FARBE.blass);
    text(`P(${kl.name}) · p(${messText(eingabe[0], 0)}) · p(${messText(eingabe[1], 1)})`, p.x + 130, ty + 1);
    fill(...FARBE.text);
    textStyle(c.k === b.sieger && stufe >= 5 ? BOLD : NORMAL);
    text(`${f2(c.prior.wert)} · ${dichteText(c.faktoren[0].wert)} · ${dichteText(c.faktoren[1].wert)} = ${fProdukt(c.produkt)}`, p.x + 130, ty + 15);
    textStyle(NORMAL);
    ty += 31;
  }
}

// -----------------------------------------------------------------------------
// Eingaben und CSV
// -----------------------------------------------------------------------------
function glockenZiehen(start) {
  const mx = mausX();
  const my = mausY();
  const P = GPLOT;
  if (start) {
    ziehtNeu = stufe >= 4 && mx >= P.x && mx <= P.x + P.w && my >= P.y && my <= P.y + P.h;
  }
  if (!ziehtNeu) {
    return;
  }
  const [m1, m2] = SZ.merkmale;
  const x = m1.min + ((mx - P.x) / P.w) * (m1.max - m1.min);
  const y = m2.min + ((P.y + P.h - my) / P.h) * (m2.max - m2.min);
  eingabe = [Number(begrenzen(x, m1.min, m1.max).toFixed(m1.stellen)), Number(begrenzen(y, m2.min, m2.max).toFixed(m2.stellen))];
}

function glockenCsv() {
  const zeilen = [["nr", "klasse", ...SZ.merkmale.map((m) => m.csv)].join(";")];
  for (const p of daten) {
    zeilen.push([p.id, SZ.klassen[p.k].name, p.m[0].toFixed(2), p.m[1].toFixed(1)].join(";"));
  }
  ladeHerunter(SZ.csvDatei, zeilen.join("\n") + "\n");
}
