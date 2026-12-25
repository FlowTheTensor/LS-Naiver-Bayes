// =============================================================================
//  ui.js – HTML-Bedienelemente über der Zeichenfläche
// =============================================================================
//  Positionen im logischen 1600×900-Raster (Helfer in basis.js).
//  Die Tabellenfelder selbst sind auf die Zeichenfläche gemalt und werden in
//  sketch.js über "Klickzonen" angeklickt.
// =============================================================================

function erstelleUi() {
  erstelleHuelle();
  erstelleBeispielReiter(szenarioWechseln);

  ui.zuruecksetzen = knopf(1210, 12, 170, "Daten zurücksetzen", datenZuruecksetzen, "kopf");
  ui.csv = knopf(1388, 12, 148, "CSV speichern", csvSpeichern, "kopf");

  // --- unter der Tabelle -----------------------------------------------------
  ui.plus = knopf(40, 830, 190, "+ Zeile anhängen", zeileAnhaengen);
  ui.minus = knopf(240, 830, 210, "− letzte Zeile löschen", zeileLoeschen);

  // --- Ablauf (Erklärfeld) ---------------------------------------------------
  ui.schritt = knopf(876, 284, 190, "Schritt ▶ (→)", schritt, "dunkel");
  ui.auto = knopf(1074, 284, 190, "▶ Automatisch", autoUmschalten, "primaer");
  ui.neu = knopf(1272, 284, 190, "↺ Neu starten (R)", neuStarten);

  // --- Einstellungen ---------------------------------------------------------
  ui.laplace = kaestchen(876, 380, 520, "Laplace-Glättung: (Anzahl + 1) / (Anzahl der Klasse + 2)", laplace, (an) => {
    laplace = an;
    zeigeHinweis(an ? "Laplace-Glättung an: Keine Wahrscheinlichkeit ist mehr genau 0 – ein einzelnes neues Merkmal kann nicht mehr alles „auslöschen“." : "Laplace-Glättung aus: Nie gesehene Merkmale haben die Wahrscheinlichkeit 0.");
  });

  platziere(createSpan("Tempo"), 1418, 380, 56);
  ui.tempo = auswahl(
    1474,
    380,
    90,
    ["langsam", "mittel", "schnell"].map((v) => [v, v]),
    tempo,
    (v) => {
      tempo = v;
    }
  );

  ui.fehlende = kaestchen(876, 418, 690, "Auch fehlende Merkmale (✗) einrechnen: Faktor 1 − P(✓ | Klasse)", auchFehlende, (an) => {
    auchFehlende = an;
    zeigeHinweis(an ? "Jetzt zählt auch, welche Merkmale NICHT vorkommen. Das Ergebnis weicht vom Skript-Rechenweg ab." : "Nur Merkmale, die vorkommen, gehen ins Produkt ein (Rechenweg wie im Skript).");
  });

  // --- nur im Beispiel „Messwerte“ (glocken.js) --------------------------------
  ui.flaechen = kaestchen(876, 380, 270, "Entscheidungsflächen einfärben", flaechenAn, (an) => {
    flaechenAn = an;
  });
  ui.rauschText = platziere(createSpan("Streuung der Sensoren"), 876, 418, 170);
  ui.rauschen = platziere(createSlider(0.6, 2, rauschen, 0.05), 1050, 422, 260);
  ui.rauschen.input(() => rauschenSetzen(Number(ui.rauschen.value())));
  ui.rauschen.changed(() => ui.rauschen.elt.blur());
  ui.rauschWert = platziere(createSpan(""), 1322, 418, 240);
  ui.neuX = [];
  ui.neuWert = [];
  SZENARIEN.messwerte.merkmale.forEach((m, j) => {
    const x = 876 + j * 350;
    ui.neuX.push(platziere(createSpan(SZENARIEN.messwerte.kurz[j]), x, 534, 76));
    const r = platziere(createSlider(m.min, m.max, SZENARIEN.messwerte.neu[j], Math.pow(10, -m.stellen)), x + 80, 538, 170);
    r.input(() => {
      eingabe[j] = Number(r.value());
    });
    r.changed(() => r.elt.blur());
    ui.neuX.push(r);
    ui.neuWert.push(platziere(createSpan(""), x + 262, 534, 70));
  });
}

// Ein- und Ausblenden (die Beispiele brauchen verschiedene Bedienelemente)
function zeige(el, an) {
  const wert = an ? "" : "none";
  if (el.elt.style.display !== wert) {
    el.elt.style.display = wert;
  }
}

function aktualisiereGlockenUi() {
  const an = !!SZ.messwerte;
  for (const el of [ui.flaechen, ui.rauschText, ui.rauschen, ui.rauschWert, ...ui.neuX, ...ui.neuWert]) {
    zeige(el, an);
  }
  for (const el of [ui.plus, ui.minus, ui.laplace, ui.fehlende]) {
    zeige(el, !an);
  }
  if (!an) {
    return;
  }
  if (ui.flaechen.checked() !== flaechenAn) {
    ui.flaechen.checked(flaechenAn);
  }
  if (Number(ui.rauschen.value()) !== rauschen) {
    ui.rauschen.value(rauschen);
  }
  beschrifte(ui.rauschWert, rauschen < 0.95 ? "genauer als normal" : rauschen > 1.05 ? `${fKomma(rauschen, 2)}-fach` : "normal");
  SZ.merkmale.forEach((m, j) => {
    const r = ui.neuX[2 * j + 1];
    if (Number(r.value()) !== eingabe[j]) {
      r.value(eingabe[j]);
    }
    beschrifte(ui.neuWert[j], `<b>${messText(eingabe[j], j)}</b>`);
  });
}

// wird in jedem Frame aufgerufen
function aktualisiereUi() {
  beschrifte(ui.auto, laufAuto ? "■ Anhalten" : "▶ Automatisch");
  klasse(ui.auto, "primaer", !laufAuto);
  klasse(ui.auto, "dunkel", laufAuto);

  aktualisiereGlockenUi();
  const texte = SZ.messwerte
    ? ["① P(Klasse) ▶ (→)", "② Mittelwert ▶ (→)", "③ Glockenkurven ▶", "④ Neues Teil ▶ (→)", "⑤ Normieren ▶ (→)", "Fertig ✓"]
    : ["① P(Klasse) ▶ (→)", "② Zählen ▶ (→)", "③ P(Merkmal|Klasse) ▶", "④ Neue Eingabe ▶ (→)", "⑤ Normieren ▶ (→)", "Fertig ✓"];
  beschrifte(ui.schritt, texte[stufe]);
  sperre(ui.schritt, laufAuto || stufe >= 5);
  sperre(ui.auto, stufe >= 5);

  if (ui.laplace.checked() !== laplace) {
    ui.laplace.checked(laplace);
  }
  if (ui.fehlende.checked() !== auchFehlende) {
    ui.fehlende.checked(auchFehlende);
  }
  aktualisiereBeispielReiter(szenario, laufAuto);
  sperre(ui.minus, laufAuto || daten.length <= 2);
  sperre(ui.plus, laufAuto || daten.length >= 14);
  for (const el of [ui.zuruecksetzen, ui.neu]) {
    sperre(el, laufAuto);
  }
}
