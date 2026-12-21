# Die Premiere mit einer Android-Aufnahme prüfen

Die Auswertung läuft lokal mit Node.js 22. Sie braucht nur `analyse.cjs` und `premiere.rgb.gz` im selben Verzeichnis. Sie öffnet keine Bluetooth-Verbindung und überträgt keine Bilder.

## Messung

1. Die 72-Sekunden-Premiere mit 120 BPM starten. Das Smartphone ruhig und möglichst frontal ausrichten. Der zugeschnittene Bildausschnitt sollte die gesamte LED-Matrix im Querformat ohne Gehäuse zeigen. Wenn möglich Fokus und Belichtung sperren. Die Messkamera liefert bis zu 90 Sekunden. Für den Vergleich über die Schleifengrenze möglichst einen ganzen 90-Sekunden-Durchgang bei 30 bis 60 Bildern/s aufnehmen.
2. Die beiden zusammengehörigen Dateien `capture.rgb` und `timestamps.json` in denselben Ordner legen. Die Rohdatei enthält je Kamerabild 128 × 32 × 3 Byte, zeilenweise von links oben in RGB-Reihenfolge. Die zweite Datei enthält ein JSON-Array streng steigender Zeitstempel in Millisekunden. Den ursprünglichen Zeitabstand der Bilder erhalten. Beim Export künstlich ergänzte Bilder können Aufnahmelücken verdecken.
3. Im Verzeichnis der Auswertung ausführen.

```sh
node analyse.cjs "/Pfad/zum/Aufnahmeordner"
```

Die Auswertung schreibt `bericht.md` und `analyse.json` in den Aufnahmeordner. Bereits vorhandene Berichte mit diesen Namen werden überschrieben. Der Kurzbericht zeigt die ersten zwölf Stellen. Alle Zeitangaben beginnen am ersten aufgenommenen Bild. Die JSON-Datei führt sämtliche Fundstellen der jeweiligen Kategorie auf.

## Was die Angaben bedeuten

- **Kameratempo** nennt zwei Werte. Der Kehrwert des mittleren Bildabstands (Median) beschreibt den typischen Takt. Der tatsächliche Durchschnitt teilt die Zahl der Bildabstände durch die Dauer vom ersten bis zum letzten Bild, einschließlich aller Lücken. In `analyse.json` heißen diese Werte `kameraFps` und `kameraFpsMittel`.
- **Bildabstände** zeigen die zeitliche Auflösung. `bildabstandP95Ms` ist der kleinste beobachtete Abstand, den mindestens 95 % aller Abstände einhalten oder unterschreiten, gerundet auf zwei Nachkommastellen. `abstaendeUeber50Ms` und `anteilUeber50MsProzent` zählen Abstände über 50 ms und geben ihren Anteil in Prozent an. In solchen Lücken kann ein komplettes Filmbild liegen. Die Messung belegt damit keinen Ausfall des Schilds.
- **Aufnahmelücke** bedeutet, dass zwei Kamerazeitstempel mindestens 65 ms und mindestens das 2,5-Fache des üblichen Bildabstands auseinanderliegen. Die Zahl der fehlenden Bilder ist bei variabler Framerate eine Schätzung. Der Vergleich überbrückt diese Lücke bei der Rucklersuche nicht.
- **Identische Aufnahmebilder** bedeutet, dass die Rohdaten von mindestens fünf Bildern über mindestens 240 ms bytegleich sind. Das kann etwa ein wiederholtes Bild beim Export sein. Ein echter Stillstand des Schilds bleibt ebenfalls möglich.
- **Stillstandsverdacht** erfordert über mindestens 240 ms und fünf Bilder eine fast unveränderte Struktur. Zu dieser Stelle muss die Referenz erkennbare Bewegung erwarten. Die benachbarten Kamerabilder müssen zum zeitlichen Verlauf passen. Die gemeldete Dauer misst den Abstand zwischen dem ersten und letzten ruhigen Bild. Das kann von der tatsächlichen Pausenlänge abweichen.
- **Möglicher Sprung** bezeichnet einen geschätzten Versatz von 215 ms bis 3,5 s mit konsistenter Bildfolge auf beiden Seiten. Die Zeitschätzung verwendet 50-ms-Schritte aus der Referenz. Ein Filmschnitt, der in der Premiere so vorkommt, ist kein Sprung im zeitlichen Verlauf.
- **Umlaufzeit** schätzt den Median des zeitlichen Abstands zwischen wiederkehrenden Vorlagenbildern. Mindestens sechs verschiedene Filmsekunden müssen zur Schätzung beitragen. Bei einer kurzen oder schlecht zugeordneten Aufnahme fehlt der Wert.

## Grenzen

Die Referenz enthält die 1.440 dekodierten GIF-Bilder aus neun Teilen von jeweils acht Sekunden. Die Auswertung vergleicht normalisierte Helligkeitsmuster in zwei Auflösungen und kompensiert einen konstanten Versatz von bis zu zwei Aufnahmepixeln. Die Übereinstimmungsquote bezeichnet lokal plausible Zuordnungen. Sie ist keine statistische Sicherheit. Das Verfahren setzt eine halbwegs gleichbleibende Kameraposition voraus. Reine Farbänderungen, lange ruhige Motive und feine Pixeldefekte sind damit kaum verlässlich messbar. Spiegelung, Verwacklung, automatische Belichtung, Überstrahlung und LED-Flimmern können zu Fehlmeldungen oder übersehenen Ereignissen führen.

Die Messung erfasst den sichtbaren Ablauf. Ein auffälliger Abschnitt allein erklärt weder seine Ursache noch den Bluetooth-Durchsatz. Für eine Trennung der Ursachen eignet sich ein zweiter Durchlauf mit derselben Premiere nach dem Trennen der Bluetooth-Verbindung.

## Automatische Ausrichtung im Studio

Bei `node ../studio/auswerten.cjs "/Pfad/zum/Aufnahmeordner"` prüft das Studio zusätzlich den bewegten Bildbereich und richtet ihn anhand des MALODIC-Schriftzugs aus. Es verwendet die korrigierte Geometrie nur bei höherer Zuordnungsquote. Kurze Lücken von bis zu zwei Kameraspalten oder einer Kamerazeile dürfen ein zusammenhängendes Feld nicht zerteilen. Die Auswertung nutzt dieselbe Geometrie für alle Bilder. Sie schreibt die Parameter in `feld.json` und benötigt keine weitere RGB-Datei.

`schimmer.md` prüft die Lichtschritte des goldenen Schriftzugs. `lichtspur.md` vergleicht wiederkehrende Reflexe und untersucht zusätzlich den Übergang von Kapitel 9 zu Kapitel 1. Dabei sucht die Prüfung zuerst den nach links wandernden Reflex in der Mitte des Namens. Sie verlangt die vorherige Drehung der Buchstaben und einen erkennbaren Nachlauf. Nimm mindestens 2,5 Sekunden vor und 0,6 Sekunden nach diesem Durchgang auf. Eine einzelne Goldschleife, fehlender Kontrast oder eine Kameralücke am Übergang können die Zuordnung verhindern.

Die Liste `uebergaenge` in `lichtspur.json` enthält je vollständigem Durchgang eine Einschätzung der Lichtverteilung. Bei Blaustich wird die Differenz zwischen Blau und Rot gemessen, bei goldener Schrift die Helligkeit weißer Pixel. Für jede Stelle gilt ein einziges Verfahren.

- **Doppelglanz** bedeutet, dass links und rechts gleichzeitig deutliche Reflexe auftreten und sich das Licht rasch nach rechts verlagert. **Ruhiger Glanz** bedeutet, dass die Überlappung gering ist und der Reflex rechts allmählicher erscheint. Zwischen beiden Fällen bleibt die Einstufung offen.
- **Lichtwechsel** misst die größte Änderung der Differenz zwischen rechtem und linkem Lichtsignal in 100 ms. Die Einheit ist die Stärke des rechten Reflexes beim anschließenden Durchgang. Der Messbereich beginnt 1,6 Sekunden vor dem Mittendurchgang und endet 0,5 Sekunden davor. Die Messung berücksichtigt auch lichtschwache Momente. Für die zusätzliche Bewegung in Spalten werden nur gut sichtbare Abschnitte ausgewertet.
- Zeitpunkte zwischen Kamerabildern sind linear geschätzt. Vergleiche möglichst dieselbe Ausrichtung, Belichtung und Messmethode. Die Werte beschreiben das Kamerabild. Sie bestimmen weder die genaue Zahl abgespielter LED-Bilder noch die Funkgeschwindigkeit.

Wer eine separate, ausgerichtete Rohkopie braucht, kann mit `node ausrichten.cjs "/Pfad/zum/Aufnahmeordner"` den Unterordner `feld` erzeugen. Das überschreibt frühere Exporte in diesem Unterordner und benötigt ungefähr so viel Platz wie die Rohaufnahme. Mit `node lichtspur.cjs "/Pfad/zum/Aufnahmeordner/feld"` lässt sich diese Kopie einzeln prüfen.

Das Studio berücksichtigt die optionale Empfangsbestätigung `abschluss.json`. Fehlen Bilder gegenüber der gemeldeten Sollzahl, weicht die Empfangszahl ab oder meldet der Empfänger einen Abbruch, kennzeichnen die Textberichte die Aufnahme als unvollständig. Die Auswertung nutzt die vorhandenen Bilder. Bei weniger als zehn Bildern schreibt `auswerten.cjs` nur einen Hinweis in `bericht.md`. Ältere Aufnahmen ohne Abschlussdatei bleiben auswertbar. Ihre Vollständigkeit lässt sich aus dieser Datei nicht prüfen.

## Stichprobe für die 96-Sekunden-Clubsuite

Das Studio prüft die Zugaben automatisch mit derselben Ausrichtung wie beim Hauptfilm. Die Resultate stehen in `zugaben.json` und `zugaben.md`. Bei einer zeitlich zugeordneten Folge erscheint der Befund zusätzlich am Mac und in `bericht.md`. Der anschließende Vergleich mit dem Hauptfilm nutzt weiterhin die 72-Sekunden-Vorlage. Im Bereich der Zugaben gelten die Angaben aus `zugaben.md`.

Für alle sechs Zugaben und den Wechsel zurück zum goldenen MALODIC-Logo rund 28 bis 30 Sekunden ab Filmsekunde 70 aufnehmen. Die Sollfolge bei 120 BPM beginnt bei 72 s mit Warp. Alle vier Sekunden folgen Spiegelkugel, Panther, Groove Crew, Doppelvinyl und Subwoofer. Für die optische Prüfung genügen Node.js 22, `zugaben41.cjs` und `zugaben41.bin.gz`. Der Aufruf liest die Aufnahme und gibt das Ergebnis auf der Konsole aus. Die Standardanalyse der 72-Sekunden-Premiere und ihre Berichte bleiben unverändert.

Für einen bereits ausgerichteten Ausschnitt genügt der erste Befehl. Den zweiten nur für **unveränderte Rohbilder** mit passender `feld.json` im selben Ordner verwenden. Er nutzt zusätzlich `ausrichten.cjs` und `analyse.cjs`. Bei einem exportierten Unterordner `feld` würde der Schalter die Ausrichtung zweimal anwenden. `--json` funktioniert in beiden Varianten.

```sh
node zugaben41.cjs "/Pfad/zum/Aufnahmeordner/feld"
node zugaben41.cjs "/Pfad/zum/Aufnahmeordner" --feld --json
```

- **Zeitanker** entstehen aus dem ähnlichsten Referenzbild. Für den geschätzten Beginn der Folge zählen nur Spiegelkugel, Panther, Groove Crew und Subwoofer. Warp und Doppelvinyl haben ähnliche Bilder im Hauptfilm. Die Auswertung sucht mindestens 20 zeitlich passende Treffer mit Korrelation ab 0,73. Mindestens zwei der vier Motive müssen jeweils acht Treffer über mindestens 500 ms liefern und anschließend die Motivprüfung bestehen. `warpStartSollMs` kann negativ sein, wenn die Aufnahme erst nach Beginn der Zugaben startet. `ankerP95Ms` ist das 95. Perzentil der absoluten zeitlichen Abweichungen **unter den ausgewählten Ankern** innerhalb von ±100 ms. Der Wert misst die Streuung dieser Auswahl.
- **Median r** beschreibt die Ähnlichkeit der Helligkeitsverteilung in 32 × 8 Gruppen. Pro Bild wird die größte Pearson-Korrelation im jeweiligen Motiv bis ±100 ms um die Sollposition gesucht. Fehlender Kontrast und negative Werte zählen als null. Mindestens 65 % der vorhandenen Kamerabilder müssen r ≥ 0,68 erreichen und dürfen höchstens 0,10 unter ihrem besten freien Treffer liegen. Zusätzlich müssen mindestens acht zeitlich passende freie Treffer mit r ≥ 0,73 über mindestens eine Sekunde und drei verschiedene Halbsekunden fallen. Damit genügt ein einzelnes ähnliches Standbild nicht. Ein erkanntes Motiv belegt nur den beobachteten Ausschnitt.
- **Rückkehr** grenzt den Wechsel zwischen dem letzten passenden Subwooferbild und dem ersten passenden Goldlogo ein. Innerhalb von ±500 ms um den erwarteten Wechsel sind je mindestens fünf passende Bilder über mindestens 250 ms erforderlich. Eine Kameralücke ab 100 ms im Prüfbereich oder mehr als 100 ms zwischen den beiden Treffern lässt den Übergang offen. Beim Logo muss die Summe der Rotwerte mehr als 12 % über der Summe der Blauwerte liegen. Ein Farbstich kann die Zuordnung verfälschen.

Die Vorlage umfasst 480 Zugabenbilder und die ersten 800 ms des Logos. Eine kurze Teilaufnahme, ein abweichendes Tempo oder ein längerer Halt können die zeitliche Zuordnung verhindern. Eine leere Liste `reihen` lässt die Wiedergabe offen. Die Prüfung identifiziert weder die ersten 72 Sekunden noch den vollständigen Umlauf. Auch eine separat gestartete, optisch gleiche Folge kann passen. Die 96 Sekunden sind die Sollzeit. Die Kennzahlen messen keine Speichergröße, Funkgeschwindigkeit oder lückenlose Einzelbildwiedergabe.

## Reiseszenen zuordnen

Das Studio vergleicht die Aufnahme automatisch mit Kilimandscharo, Nachtfahrt, Tiefblau und Side A. Die Dateien `reise.md` und `reise.json` enthalten die erkannten Abschnitte. Sie funktionieren auch für einzelne Motive und für Ausschnitte aus dem 112-Sekunden-Film. Die Helligkeitsmuster in `reise41.bin.gz` stammen aus den vier Animationen der App. Die Prüfung benötigt keine gespeicherten Vergleichsaufnahmen.

Ein Treffer verlangt mehrere passende Bilder und Bewegung. Ein einzelnes ähnliches Bild reicht nicht aus. Die Messzeiten zählen ab dem ersten Kamerabild. `phaseMs` gibt die geschätzte Position im Motiv zum Zeitpunkt `vonMs` an. Ein negativer `startMs` bedeutet, dass die Szene schon vor der Messung lief. Bei unsicherer Zeitzuordnung bleiben beide Werte leer. Eine angenommene Bildzeit von 50 ms liefert keine unabhängige Messung der tatsächlichen Umlaufzeit.

## Test ohne Schild

`node --test ../../../tests/test-analyse-reise41.cjs` prüft die vier Szenen mit Teilaufnahmen, Lücken und Gegenproben. `node referenz-reise41.cjs` erstellt die Referenz aus dem lokalen App-Code.

`node --test ../../../tests/test-auswerten41.cjs` prüft die Studio-Auswertung mit synthetischen Aufnahmen. Dazu gehören die gemeinsame Ausrichtung, der Übergang zum Goldlogo, unvollständige Übertragungen und ältere Aufnahmen ohne Abschlussdatei.

`node --test ../../../tests/test-zugaben41.cjs` prüft die optionale Stichprobe mit lokal erzeugten Aufnahmen, Teilfolgen, Aussetzern und Gegenproben. `node referenz-zugaben41.cjs` erzeugt die komprimierten Vier-Bit-Helligkeitsmuster neu und überschreibt die Referenz. Nur dieser Entwicklungsschritt und die Tests benötigen die lokalen App-Quellen unter `../../../dist` sowie `premiere.rgb.gz`.

`node --test ../../../tests/test-messdaten41.cjs` prüft im App-Projekt beide Logoübergänge mit simulierten Kameraaufnahmen, unterschiedliche Zeitabstände und Gegenproben wie Einzelkapitel, Standbild, Rücklauf und Lücken. Die Tests verwenden ausschließlich die lokalen Animationsvorlagen.

`node test.cjs` prüft synthetische Aufnahmen mit 30 und 60 Bildern/s, unterschiedlichen Startpunkten, Bildrauschen, wechselnder Belichtung, einem leicht verschobenen Ausschnitt und ungültigen Eingaben. `node test.cjs --demo` erzeugt einen neuen Beispielordner für die CLI mit rund 37 MB Daten. Im Beispiel fehlen bei 17 s Kamerabilder, die Wiedergabe pausiert bei 29,5 s für 700 ms, bei 32 s wiederholt der Export dasselbe Bild und bei 40 s springt die Wiedergabe um 500 ms vor. Diese Daten stammen vollständig aus der Simulation.

`referenz.cjs` dient der Entwicklung und erzeugt die Referenzdatei im Projektordner neu. Dafür benötigt es die App-Quellen unter `../../../dist`. Die normale Auswertung nutzt die bereits vorbereitete Referenz.
