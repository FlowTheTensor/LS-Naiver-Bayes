# KI-Klassifikation · Naiver Bayes

Überwachtes Lernen zum Zuschauen und Ausprobieren: Der naive Bayes-Klassifikator zählt in den Trainingsdaten, wie oft jedes Merkmal in jeder Klasse vorkommt, und rechnet daraus Wahrscheinlichkeiten aus. Eine neue Eingabe bekommt die Klasse mit der größten Wahrscheinlichkeit. Jeder der fünf Schritte lässt sich einzeln verfolgen – als Bruch, als Zahl und mit den Trainingsdaten, aus denen er stammt.

Erstellt für den Unterricht an der Jakob-Preh-Schule ([bsnes.de](https://www.bsnes.de)).

**Live-Version:** [Hier direkt anschauen](https://flowthetensor.github.io/LS-Naiver-Bayes/)

---

## Worum geht es?

Die Merkmale sind in den ersten drei Beispielen keine Messwerte, sondern **ja/nein-Angaben** (✓/✗): Kommt ein Wort in der Mail vor? Schaltet ein Sensor? Zu jeder Zeile der Trainingsdaten ist die richtige Klasse bekannt (das „Label“). Aus diesen Daten wird gezählt – mehr „Training“ braucht der naive Bayes nicht. Er ist deshalb schnell, braucht wenig Daten und ist bis heute ein klassischer Spam-Filter.

In der roten **Beispiel-Leiste** unter der Kopfzeile stehen vier Beispiele zur Verfügung. Reiter 1 ist das Beispiel aus dem Skript (Kap. 5.2), die anderen drei kommen aus der Industrie. Die Beispiele 1 bis 3 arbeiten mit ja/nein-Angaben, Beispiel 4 mit Messwerten. Die Trainingsdaten lassen sich per Klick verändern: ✓/✗ umschalten, Klasse wechseln, Zeilen anhängen oder löschen.

### 1. Skript · Spam-Filter (Standard)

Die 6 Mails aus dem Skript mit den Wörtern „Geld“, „Gewinn“, „Meeting“, „Projekt“:

| Mail | Geld | Gewinn | Meeting | Projekt | Klasse |
|---|---|---|---|---|---|
| 1 | ✓ | ✓ | ✗ | ✗ | Spam |
| 2 | ✓ | ✗ | ✗ | ✗ | Spam |
| 3 | ✗ | ✓ | ✓ | ✓ | Kein Spam |
| 4 | ✗ | ✓ | ✓ | ✗ | Kein Spam |
| 5 | ✓ | ✓ | ✗ | ✗ | Spam |
| 6 | ✗ | ✗ | ✗ | ✓ | Kein Spam |

**Neue Mail:** enthält nur das Wort „Gewinn“. Weil „Gewinn“ in beiden Klassen gleich oft vorkommt (je 2 von 3), ergibt sich ein **Gleichstand**: $\tfrac{1}{2} \cdot \tfrac{2}{3} = \tfrac{1}{3}$ für beide Klassen, also je 50 %. Erst wenn weitere Wörter dazukommen, fällt eine Entscheidung.

### 2. Sortierstation · drei Sensoren

Die Sortierstation der Modellanlage erkennt Werkstücke mit drei Sensoren. 12 Werkstücke, je 4 pro Farbe:

| Sensor | schaltet bei |
|---|---|
| Induktiv (Metall) | silbernen Metallteilen |
| Optisch (hell) | hellen Werkstücken (rot, silber) |
| Farbsensor (rot) | roten Werkstücken |

Wie im echten Betrieb gibt es **Fehlmessungen**: ein rotes Werkstück mit matter Oberfläche (optisch dunkel), ein schwarzes mit Fremdlicht (Farbsensor meldet rot), ein silbernes, das zu weit vom induktiven Sensor entfernt liegt.

**Neues Werkstück:** Alle drei Sensoren schalten – eine Kombination, die in den Trainingsdaten nie vorkam. Ohne Laplace-Glättung werden alle Produkte 0 und es ist keine Entscheidung möglich.

### 3. Instandhaltung · Störmeldungen

Störmeldungen aus dem Instandhaltungs-System sollen automatisch dem richtigen Gewerk zugeordnet werden. Merkmale sind die Wörter „Druck“, „Ventil“, „Sicherung“, „Kabel“, „Lager“, „Geräusch“. 12 Meldungen, je 4 pro Gewerk, z. B.:

| Meldung | Klasse |
|---|---|
| Lager am Förderband macht laute Geräusche | Mechanik |
| Sicherung fliegt beim Motorstart, Kabel prüfen | Elektrik |
| Zischendes Geräusch, Druck fällt ab | Pneumatik |

**Neue Störmeldung:** enthält „Druck“ und „Geräusch“. Ein Geräusch kann von allem kommen – erst die Kombination mit „Druck“ macht es eindeutig: Pneumatik (mit Laplace-Glättung 61,5 %).

### 4. Messwerte · Glockenkurven

Die Sortierstation liefert jetzt Zahlen: Spannung des induktiven Sensors in Volt und Reflexion in Prozent. 40 Werkstücke aus Kunststoff, Aluminium und Stahl. Zählen hilft hier nicht, weil kaum ein Messwert zweimal genau gleich vorkommt. Stattdessen beschreibt der Klassifikator jede Klasse je Messwert durch **Mittelwert μ** und **Streuung σ**, also durch eine Glockenkurve (Gaußscher Naiver Bayes).

| Schritt | Was man sieht |
|---|---|
| ① P(Klasse) | wie viele Teile jede Klasse hat |
| ② Mittelwert | die Punkte wandern auf beide Achsen, dort entstehen μ und σ |
| ③ Glockenkurven | je Klasse eine Kurve an jeder Achse, dazu Ellipsen im Diagramm |
| ④ Neues Teil | von seinen Messwerten geht es zu den Kurven, die Höhen werden abgelesen und multipliziert |
| ⑤ Normieren | Wahrscheinlichkeit je Klasse |

Das neue Werkstück lässt sich mit der Maus ziehen oder über zwei Regler einstellen. Ein weiterer Regler verändert die Streuung der Sensoren, ein Kästchen färbt die Entscheidungsflächen ein. Auf jeder Achse überlappen sich zwei Klassen; erst beide Messwerte zusammen trennen alle drei.

$$p(x \mid K) = \frac{1}{\sigma \sqrt{2\pi}} \, e^{-\frac{(x-\mu)^2}{2\sigma^2}}$$

Die Kurvenhöhe ist eine Dichte, keine Wahrscheinlichkeit. Für den Vergleich der Klassen genügt sie, nach dem Normieren stehen echte Wahrscheinlichkeiten da.

## Der naive Bayes-Klassifikator

**Satz von Bayes:**

$$P(A \mid B) = \frac{P(B \mid A) \cdot P(A)}{P(B)}$$

Angewendet auf den Klassifikator:

$$P(\text{Klasse} \mid \text{Merkmale}) = \frac{P(\text{Merkmale} \mid \text{Klasse}) \cdot P(\text{Klasse})}{P(\text{Merkmale})}$$

**Naiv** heißt: Die Merkmale werden so behandelt, als wären sie unabhängig voneinander. Dann darf man einfach multiplizieren:

$$P(\text{Merkmale} \mid \text{Klasse}) = P(M_1 \mid \text{Klasse}) \cdot P(M_2 \mid \text{Klasse}) \cdot \ldots$$

### Ablauf in fünf Schritten

```
① P(Klasse)            = Anzahl der Klasse / Anzahl gesamt
② Zählen:              wie oft kommt jedes Merkmal in jeder Klasse vor?
③ P(Merkmal | Klasse)  = Anzahl / Anzahl der Klasse
④ neue Eingabe:        Produkt je Klasse  P(Klasse) · Π P(Merkmal | Klasse)
⑤ Normieren:           jedes Produkt durch die Summe teilen
```

Die Produkte aus Schritt ④ sind noch keine Wahrscheinlichkeiten. Teilt man jedes durch ihre Summe, ergeben sie zusammen 100 %. Diese Summe ist genau der Nenner $P(\text{Merkmale})$ im Satz von Bayes. Für die Entscheidung allein braucht man ihn nicht – es gewinnt ohnehin das größte Produkt.

### Laplace-Glättung

Kommt ein Merkmal in einer Klasse **nie** vor, ist $P(\text{Merkmal} \mid \text{Klasse}) = 0$ – und damit das ganze Produkt, egal wie gut die übrigen Merkmale passen. Die Laplace-Glättung zählt deshalb zu jeder Anzahl 1 dazu:

$$P(\text{Merkmal} \mid \text{Klasse}) = \frac{\text{Anzahl} + 1}{\text{Anzahl der Klasse} + 2}$$

### Fehlende Merkmale einrechnen

Wie im Skript gehen normalerweise nur die Merkmale ins Produkt ein, die **vorkommen** (✓). Mit dem Kästchen „Auch fehlende Merkmale einrechnen“ zählen auch die ✗ mit, und zwar mit dem Faktor

$$P(✗ \mid \text{Klasse}) = 1 - P(✓ \mid \text{Klasse})$$

Das nutzt mehr Information („Das Wort *Meeting* kommt **nicht** vor“) und kann das Ergebnis deutlich verändern.

## Bedienung

| Aktion | Wirkung |
|---|---|
| Beispiel-Leiste (Reiter 1–4) | Spam-Filter, Sortierstation, Störmeldungen oder Messwerte |
| **→** oder „Schritt“ | nächster Schritt: P(Klasse) · Zählen · P(Merkmal\|Klasse) · Neue Eingabe · Normieren |
| **Leertaste** oder „Automatisch“ | bis zum Ende durchlaufen lassen / anhalten |
| **R** oder „Neu starten“ | wieder von vorne, gleiche Daten |
| Klick auf ✓/✗ in der Trainingstabelle | Merkmal dieser Zeile umschalten |
| Klick auf die Klasse in der Trainingstabelle | Klasse dieser Zeile wechseln |
| Klick auf ein Merkmal der neuen Eingabe | Merkmal an/aus |
| Ziehen im Diagramm (Beispiel 4) | das neue Werkstück verschieben |
| Maus auf eine Wahrscheinlichkeit | die zugehörigen Trainingsdaten leuchten auf |
| Mond / Sonne oben rechts | dunkles oder helles Farbschema; die Wahl wird im Browser gespeichert und gilt für alle Lernsituationen |

**Einstellungen:** Laplace-Glättung, Tempo, fehlende Merkmale einrechnen. Unter der Tabelle: „+ Zeile anhängen“ und „− letzte Zeile löschen“. In der Kopfzeile stellt „Daten zurücksetzen“ die Original-Trainingsdaten wieder her, „CSV speichern“ lädt die Daten herunter (z. B. für Excel oder Python). Das Feld unten rechts zeigt den Satz von Bayes mit den Zahlen der gewinnenden Klasse.

## Ideen für den Unterricht

- **Von Hand rechnen:** Spam-Beispiel erst auf Papier durchrechnen, dann mit → vergleichen. Warum kommt genau 50 % heraus?
- **Gleichstand auflösen:** Bei der neuen Mail zusätzlich „Geld“ anklicken – oder stattdessen „Meeting“. Wie ändert sich das Ergebnis, und warum so deutlich?
- **Trainingsdaten ändern:** Eine Mail mit „Gewinn“ von *Kein Spam* auf *Spam* umstellen. Was passiert mit P(Gewinn | Spam)?
- **Das Null-Problem:** Sortierstation ohne Laplace-Glättung bis Schritt ⑤ laufen lassen. Warum ist keine Entscheidung möglich? Dann Glättung einschalten – ist das Ergebnis jetzt überzeugend? Was würde ein Mensch an der Anlage vermuten?
- **Sensorfehler:** Welche Zeilen der Sortierstation sind Fehlmessungen? Was passiert mit den Wahrscheinlichkeiten, wenn man sie löscht?
- **Fehlende Merkmale:** Spam-Beispiel mit „Auch fehlende Merkmale einrechnen“. Warum wird die Mail jetzt sicher *Kein Spam*? Welche Rolle spielt dabei, dass „Geld“ **nicht** vorkommt?
- **Wie naiv ist naiv?** Bei der Sortierstation hängen „optisch hell“ und „Farbe rot“ zusammen. Warum ist die Unabhängigkeitsannahme hier falsch – und warum funktioniert der Klassifikator trotzdem oft gut?
- **Störmeldungen:** Eine eigene Störmeldung ausdenken, die Wörter anklicken und vorhersagen lassen. Stimmt das Gewerk?
- **Grenzen:** Was fehlt, wenn nur gezählt wird, *ob* ein Wort vorkommt, aber nicht wie oft oder in welcher Reihenfolge?
- **Glockenkurven:** Im Beispiel „Messwerte“ zuerst nur eine Achse ansehen: Welche zwei Klassen kann der Sensor allein nicht sicher unterscheiden?
- **Schlechte Sensoren:** Streuung auf das Doppelte stellen. Was passiert mit den Kurven, und wo wird die Entscheidung unsicher?
- **Weiterarbeit:** Daten als CSV speichern und in Python mit `sklearn.naive_bayes.BernoulliNB` nachrechnen (Beispiel 4: `GaussianNB`).

## Dateien

| Datei | Inhalt |
|---|---|
| `index.html` | Seite, bindet Schriften, p5.js und die Skripte ein |
| `style.css` | Gestaltung im Corporate Design der Schule |
| `basis.js` | gemeinsame Grundlage aller KI-Klassifikations-Seiten (Layout, Farben, Kopfzeile, Beispiel-Leiste, UI-Helfer) |
| `daten.js` | alle vier Beispiele (Klassen, Merkmale, Trainingszeilen, neue Eingabe, Texte) |
| `bayes.js` | der Algorithmus – Zählen, P(Merkmal\|Klasse), Laplace-Glättung, Bayes – reines JavaScript, ohne p5 |
| `glocken.js` | Beispiel 4: Mittelwert, Streuung, Glockenkurven, eigenes Diagramm |
| `ui.js` | Knöpfe, Kästchen, Auswahllisten |
| `sketch.js` | Ablauf, Zeichnen, Erklärtexte |
| `assets/logo-jps.png` | Logo der Jakob-Preh-Schule |
| `assets/logo-jps-hell.png` | Logo in Weiß für das dunkle Farbschema |
| `libraries/p5.min.js` | p5.js (lokal, damit die Seite auch offline läuft) |

Ein weiteres Beispiel lässt sich ergänzen, indem man in `daten.js` einen Eintrag in `SZENARIEN` hinzufügt (Klassen mit Farbe, Merkmale, Trainingszeilen als 1/0, neue Eingabe, Wörter für die Texte). Es erscheint dann automatisch als weiterer Reiter in der Beispiel-Leiste.

## Lokal starten

Am einfachsten in VS Code mit der Erweiterung **Live Server**: Rechtsklick auf `index.html` → „Open with Live Server“.

## Technische Hinweise

- Läuft mit **p5.js 1.x** (lokal mitgeliefert) und **p5.js 2.x**. Dafür verzichtet der Code bewusst auf Funktionen, die sich zwischen den Versionen geändert haben (z. B. `preload`, `loadFont`).
- Die Schriften (Quicksand, Inter, JetBrains Mono) kommen von Google Fonts. Ohne Internet weicht die Seite automatisch auf Systemschriften aus.
- Alle Schleifen haben geschweifte Klammern: Der p5-Web-Editor baut in Schleifen eine Endlosschleifen-Sicherung ein, die bei Schleifen ohne Klammern fehlschlägt.
- Fehler in `draw()` werden abgefangen und als Hinweis angezeigt, statt das Programm einzufrieren.
- Alle Wahrscheinlichkeiten werden auch als Bruch angezeigt, damit man sie direkt mit den gezählten Trainingsdaten vergleichen kann.
- `basis.js` ist in allen KI-Klassifikations-Seiten (Logistische Regression, kNN, Naiver Bayes, Entscheidungsbaum) identisch.
- **Farbschema hell/dunkel:** Alle Farben stehen in zwei Paletten (`FARBE_HELL`, `FARBE_DUNKEL`); `FARBE` enthält die aktive Palette und wird beim Umschalten in place überschrieben. Die CSS-Variablen in `style.css` wechseln über die Klasse `dunkelmodus` am `<html>`-Element. Die Wahl steht im `localStorage` unter `jps-lernsituationen-farbschema` (ohne Speicher gilt die Systemeinstellung). Im dunklen Schema zeigt die Kopfzeile `assets/logo-jps-hell.png`.

## Lizenz

[![CC BY 4.0](https://img.shields.io/badge/Lizenz-CC%20BY%204.0-lightgrey.svg)](https://creativecommons.org/licenses/by/4.0/deed.de)

**KI-Klassifikation · Naiver Bayes** von **Christoph Rothaug, Jakob-Preh-Schule Bad Neustadt**, steht unter der Lizenz [Creative Commons Namensnennung 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/deed.de). Der vollständige Lizenztext steht in der Datei [`LICENSE`](LICENSE).

Du darfst das Material (Quellcode, Texte, Aufgaben und Grafiken) kopieren, weitergeben und verändern, auch kommerziell. Dafür musst du

- den Urheber nennen: *Christoph Rothaug, Jakob-Preh-Schule Bad Neustadt*,
- auf die Lizenz verlinken: <https://creativecommons.org/licenses/by/4.0/deed.de>,
- angeben, ob du etwas verändert hast.

Vorschlag für die Namensnennung: *„KI-Klassifikation · Naiver Bayes“ von Christoph Rothaug, Jakob-Preh-Schule Bad Neustadt, CC BY 4.0, https://github.com/FlowTheTensor/LS-Naiver-Bayes*

**Ausgenommen** von dieser Lizenz sind:

| Bestandteil | Rechte |
|---|---|
| `libraries/p5.min.js` | [p5.js](https://p5js.org), GNU LGPL 2.1 |
| `assets/logo-jps.png`, `assets/logo-jps-hell.png` | Logo der Jakob-Preh-Schule – alle Rechte bei der Schule |
| Schriften Quicksand, Inter, JetBrains Mono | über Google Fonts eingebunden, SIL Open Font License 1.1 |
