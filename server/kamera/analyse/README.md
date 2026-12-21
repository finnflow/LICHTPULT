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

`schimmer.md` prüft die Lichtschritte des goldenen Schriftzugs. `lichtspur.md` sucht die charakteristische Doppelblende der ursprünglichen Premiere und vergleicht wiederkehrende Reflexe. Ein fehlender Treffer kann auch an einer anderen Animation oder ungenügendem Farbkontrast liegen.

Wer eine separate, ausgerichtete Rohkopie braucht, kann mit `node ausrichten.cjs "/Pfad/zum/Aufnahmeordner"` den Unterordner `feld` erzeugen. Das überschreibt frühere Exporte in diesem Unterordner und benötigt ungefähr so viel Platz wie die Rohaufnahme. Mit `node lichtspur.cjs "/Pfad/zum/Aufnahmeordner/feld"` lässt sich diese Kopie einzeln prüfen.

## Test ohne Schild

`node test.cjs` prüft synthetische Aufnahmen mit 30 und 60 Bildern/s, unterschiedlichen Startpunkten, Bildrauschen, wechselnder Belichtung, einem leicht verschobenen Ausschnitt und ungültigen Eingaben. `node test.cjs --demo` erzeugt einen neuen Beispielordner für die CLI mit rund 37 MB Daten. Im Beispiel fehlen bei 17 s Kamerabilder, die Wiedergabe pausiert bei 29,5 s für 700 ms, bei 32 s wiederholt der Export dasselbe Bild und bei 40 s springt die Wiedergabe um 500 ms vor. Diese Daten stammen vollständig aus der Simulation.

`referenz.cjs` dient der Entwicklung und erzeugt die Referenzdatei im Projektordner neu. Dafür benötigt es die App-Quellen unter `../../../dist`. Die normale Auswertung nutzt die bereits vorbereitete Referenz.
