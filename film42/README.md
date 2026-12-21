# Die sechs LED-Programme bauen

Der Generator zeichnet jedes Bild aus dem Quellcode, verpackt die Kapitel und vergleicht das Ergebnis bytegenau mit `dist/film42.js`. Er läuft offline mit Node.js und dessen Standardbibliothek. Er benötigt weder Browser noch Bluetooth, Kamera, Audiodateien oder lokale Laboraufnahmen.

## Standardprüfung

Im Stammverzeichnis des Projekts ausführen.

```sh
node film42/build.cjs
```

Der Befehl erzeugt die sechs Programme vollständig im Speicher und lässt die Dateien unverändert. Er zeigt für jedes Programm die Kapitelzahl. Bei einer Abweichung endet er mit einem Fehler und nennt nach Möglichkeit das erste betroffene Kapitel. Alle Dateipfade werden relativ zu `build.cjs` aufgelöst.

## Geänderte Bilder übernehmen

Nach einer beabsichtigten Änderung an den Grafikquellen zuerst die geänderten Szenen prüfen. Dieser Befehl ersetzt die gesamte Ausgabedatei und vergleicht die geschriebenen Bytes anschließend mit dem erzeugten Inhalt.

```sh
node film42/build.cjs --write
```

## Aufbau der Programme

| Programm | Grafikquellen | Kapitel | Bilder je Kapitel | Dauer bei Standardtempo |
| --- | --- | ---: | ---: | ---: |
| Kino | Einzelmotive in diesem Ordner, `montage.js` und `dist/reise41.js` | 9 | 320 | 144 s |
| Lichtschrift | `linie/` mit vier gezeichneten Motiven je Kapitel | 9 | 640 | 288 s |
| Opening | `warp/`, Übergang zur Wanderung, DJ aus `beat/` und vier Kapitel aus „Zu zweit“ | 9 | 200 | 72 s |
| Techno | `beat/` | 9 | 192 | 67,5 s bei 128 BPM |
| Zu zweit | `personal/duo.js`, Wanderung, Bergpanorama, Volleyball und DJ | 6 | 200 | 48 s |
| Hochzeit | `personal/hochzeit.js` und `dist/wedding29.js` | 4 | 200 | 32 s |

Die sechs Abfolgen enthalten insgesamt 46 Kapitel und 14.168 Bilder. Davon werden 42 verschiedene Kapitel berechnet und gespeichert. `build.cjs` lädt die benötigten Grafik- und Codec-Module aus `dist/` über eine feste Dateiliste. Die Reihenfolge der Kapitel entspricht der Auswahl in `dist/lichtspiele42.js`.

- Für Kino legt `pairs` die Szenenpaare fest. `settings` enthält die Parameter der jeweiligen Kapitel.
- Für Lichtschrift erzeugt `linie/licht.js` die Bewegung entlang der Pfade und wählt für jedes Bild zwischen vollständigem und transparentem Neuzeichnen.
- Für die vier weiteren Programme enthalten `scores` und `flight` die Bildzahl pro Kapitel, die Zeichenfunktion und pro Kapitel ein festes Wertepaar `[level, epsilon]`. Jedes Kapitel umfasst 16 Beats. Die Abtastung erfolgt mit `16 * (Kapitelindex + Bildindex / Bildzahl)` und 85 Prozent Helligkeit.
- `order` legt die Montage des Openings fest. Die Einträge `warp` verwenden den ursprünglichen Kapitelindex der Premiere als Zeitbasis. In Kapitel drei führt `warp/portal.js` durch den Schriftzug in die Wanderung. Die Einträge `duo` verweisen direkt auf die bereits erzeugten Kapitel in `sourceGifts44.persoenlich`. Dadurch steht jedes GIF nur einmal in der Datei. Die Indizes beginnen bei null.
- In `pack.js` begrenzt `level` die Palettengröße einschließlich eines Platzes für Transparenz. `epsilon` steuert, wann ein Pixel seinen vorherigen Farbwert behalten darf. Ein Wert von null deaktiviert diese zeitliche Toleranz. Die Palette kann trotzdem Farben zusammenfassen.
- `optimieren.cjs` vergleicht für Kino und die vier weiteren Programme die tatsächlichen Transportpläne vor und nach der GIF-Optimierung. Die Optimierung darf die dekodierten Bilder der bereits gepackten Fassung nicht verändern. Sie verwendet nur Berechnungen aus dem Transportmodul.

## Dateiformat und Bildtakt

`sourceReels42`, `sourceSigns43` und `sourceGifts44` enthalten pro Kapitel ein Paar aus der Programmgröße und dem Base64-kodierten GIF. Zur GIF-Länge kommen 36 Bytes für das Geräteformat hinzu. Zusammen dürfen sie höchstens 80.000 Bytes ergeben.

Jedes GIF enthält vollständige Bilder mit 64 × 16 Pixeln, eine globale Palette und ein deckendes Startbild. Der gespeicherte Zeitwert beträgt einheitlich fünf Hundertstelsekunden. Erst der Player in `dist/lichtspiele42.js` setzt vor Vorschau und Versand die tatsächlichen Bildzeiten. Daher weicht die Laufzeit eines direkt geöffneten GIFs je nach Programm vom Tempo der App ab.

## Reproduzierbarkeit

Der Generator wurde mit Node.js 22.23.3 und 24.24.0 unter macOS auf ARM64 geprüft. Für die vollständige Berechnung sollte man einige Minuten einplanen.

Die Zeichenfunktionen nutzen Gleitkommarechnungen, unter anderem `Math.sin`, `Math.cos` und `Math.pow`. Andere JavaScript-Engines oder Prozessorarchitekturen können in den letzten Stellen abweichen. Nahe einer Rundungsgrenze kann dies einen Farbwert und damit die komprimierte Datei verändern. Bei einer unerwarteten Abweichung die Prüfung mit der genannten Node-22-Version wiederholen und die betreffende Szene kontrollieren, bevor die Referenzdatei ersetzt wird.
