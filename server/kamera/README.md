# Lichtpult · Messkamera für Android und Mac

So überprüfst du eine 72-Sekunden-Premiere auf dem CoolLEDUX. Das Schild muss schon laufen. Der Mac benötigt für die Messung keine Bluetooth-Verbindung.

1. **Am Mac** im Finder auf `Messen.command` doppelklicken oder in diesem Ordner `node empfang.cjs` starten und [das lokale Messfenster](http://127.0.0.1:8741/) öffnen. Das Terminal offen lassen. Die Sitzung endet nach 30 Minuten oder mit Ctrl-C. Bei einer neuen Sitzung den neuen Code verwenden.
2. **Am Android-Handy** im selben vertrauten WLAN den QR-Code im Messfenster scannen und den Link in Chrome öffnen. Auf **Einzelmessung öffnen** tippen und Netzwerk und Kamera erlauben. Die erste Seite lädt über HTTPS. Im Link stehen die lokale Adresse und ein zufälliger Sitzungscode hinter dem Doppelkreuz. Den Code nicht weitergeben.
3. **Ausrichten.** Handy stabil abstellen, frontal zum Schild. Querformat erleichtert das Ausrichten. Erst den goldenen Rahmen mittig über das Leuchtfeld ziehen, dann Breite und Höhe anpassen. Möglichst nur die 64 × 16 LEDs einschließen. Ein kleiner dunkler Rand ist besser als abgeschnittene Buchstaben. Der kleine Kontrollstreifen zeigt die tatsächlich ausgewerteten Bilddaten.
4. **Messung starten.** Den Tab sichtbar lassen, Handy und Schild 90 Sekunden nicht bewegen. Die Kamera schließt danach automatisch. Der Mac meldet empfangene Bilder, prüft die Premiere und anschließend den weißen Schimmer im Logo. Die Auswertung nennt mögliche Auffälligkeiten. Zwei vergleichbare Durchläufe helfen bei der Einordnung.
5. **Ohne Livekamera.** Mit der Android-Kamera etwa 90 Sekunden filmen, wenn möglich mit 60 Bildern je Sekunde. Am Mac den alternativen Code aufklappen und scannen. Video auf dem Handy wählen, zuschneiden und die Messung starten. Die Seite verarbeitet das Video beim Abspielen. Dabei können Bilder übersprungen werden.

## Längere Messreihe mit Start und Pause am Mac

1. **Steuerung.command** im Finder doppelklicken oder in diesem Ordner `node studio/empfang.cjs` starten. Das [Steuerfenster](http://127.0.0.1:8745/) läuft nur auf dem Mac mit dem Empfänger.
2. Am Android-Gerät den QR-Code öffnen, **Kamera für Mac-Steuerung öffnen** antippen und die LED-Fläche markieren. Mit **Mac-Steuerung 2 Stunden erlauben** gibst du die Aufnahme ausdrücklich frei. Breite, Höhe und Position des Rahmens werden auf dem Handy gespeichert. Nach einem Neuladen die Ausrichtung prüfen und wieder freigeben.
3. Der Mac kann während dieser Zeit Messungen starten und pausieren. Jede Messung dauert höchstens 90 Sekunden und wird automatisch lokal ausgewertet. Jede Wiederaufnahme beginnt eine neue Datei. In der Pause bleibt die Rückkamera mit lokaler Vorschau bereit, nur die Abfrage der Steuerbefehle läuft weiter. Der Bildschirm muss an und der Tab sichtbar bleiben. Die Seite versucht, den Ruhezustand während der Freigabe zu verhindern.
4. Zum Beenden **Freigabe beenden und Kamera schließen** antippen. Beim Verlassen des Tabs, Bildformatwechsel oder längerem Verbindungsabbruch endet ebenfalls die Freigabe. Der Empfänger beendet sich spätestens nach drei Stunden. Pro Lauf sind bis zu 96 Aufnahmen mit insgesamt 2 GB Rohdaten möglich. Das Studio berechnet die Ausrichtung bildweise im Arbeitsspeicher. Es speichert den gewählten Ausschnitt nur einmal, dazu die Bildzeiten, Berichte und gegebenenfalls die Geometrie in `feld.json`.
5. Die lokalen Dateien liegen in `studio/aufnahmen/`. Für die erneute Verwendung desselben Links bleiben `studio/kopplung.json` und `studio/code.png` lokal. Halte beide Dateien privat. Für einen neuen Code den Empfänger stoppen und beide Dateien entfernen. Wechselt die Adresse des Macs, den neu angezeigten Code scannen.

Der separaten Einzelmessung ist der Knopf **Einzelmessung öffnen** zugeordnet. Die beiden Startdateien nutzen unterschiedliche lokale Ports. Der QR-Code aus der Einzelmessung gilt nur für die Sitzung dieses Empfängers. Die Steuerung kann eine zuvor verwendete Kopplung weiterverwenden, wenn sie im privaten Ordner des Empfängers liegt.

## Schärfe und Zeitplan

Vor dem Öffnen der Kamera kannst du **Mehr Details bei größerem Abstand** wählen. Dann fragt die Seite 1.920 × 1.080 Pixel an, sonst 1.280 × 720. Das Handy entscheidet, welche Auflösung es liefert. Die Seite zeigt das tatsächliche Format und die Pixelzahl im Rahmen. Nach einem Formatwechsel den Ausschnitt erneut kontrollieren. Für die Zeitmessung ist ein gleichmäßiger Bildabstand wichtig. Falls die Bildrate sinkt, die Kamera schließen und ohne Full HD neu öffnen.

Während der Freigabe zeigt das Studio am Mac auch das gelieferte Kameraformat, den Full-HD-Wunsch und die Abmessungen des Rahmens an. Diese Angaben bleiben nur im Arbeitsspeicher. Dazu müssen die Handyseite und der Empfänger aktuell sein. Bei einem älteren Empfänger funktionieren die einzelnen Starts weiterhin. Beim Update das Studio erst nach der letzten Messung schließen, im selben Ordner neu starten und den bisherigen Link am Handy neu laden.

Mit der aktuellen Steuerung auf beiden Geräten kannst du am Mac drei Aufnahmen von jeweils 45 Sekunden starten. Die Starts liegen zehn Minuten auseinander. Dazwischen werden keine Bilder übertragen. Du kannst die Reihe auch in einer Pause stoppen. Bei Unterbrechung, einer fehlenden oder zu kurzen Aufnahme und bei zu wenig Speicher entfallen weitere Starts. Eine neue Freigabe am Handy setzt keine frühere Reihe fort.

Der Empfänger prüft das verbleibende Datenbudget und den freien Platz vor dem Start. Er fragt bei neueren Kameraseiten die Anzahl der aufgenommenen Bilder ab und kennzeichnet fehlende Pakete im Bericht und in `abschluss.json`. Nach einer Pause oder einem Widerruf nimmt er bis zu 15 Sekunden lang bereits aufgenommene Bilder für dieselbe Messung entgegen. Die Handyseite begrenzt den Nachlauf auf elf Sekunden.

## Daten und Voraussetzungen

Die Seite fordert keine Mikrofonfreigabe an. Das vollständige Video bleibt auf dem Handy. Der Browser sendet nur den gewählten Ausschnitt mit 128 × 32 RGB-Pixeln und den Zeitstempel jedes Bildes direkt über HTTP zum Mac. Die Daten sind im WLAN unverschlüsselt, deshalb nur in einem vertrauten Netz einsetzen. Bei 30 bis 60 Bildern je Sekunde sind das etwa 33 bis 66 MB in 90 Sekunden. Die Obergrenze beträgt 100 MB pro Aufnahme. Für die Einzelmessung gelten 250 MB pro Empfängersitzung, beim Studio mit Mac-Steuerung 2 GB Rohdaten.

Unter `aufnahmen/` bleibt für jede Messung ein eigener Ordner mit den Bilddaten, Zeitstempeln und den Berichten `bericht.md` und `schimmer.md` sowie JSON-Dateien. Im Studio prüfen außerdem `zugaben.md` und `reise.md`, welche Abschnitte der längeren Filme sichtbar waren. Bei 112 Sekunden Spielzeit kann eine einzelne 90-Sekunden-Messung nur einen Ausschnitt erfassen. Lokal gespeicherte Aufnahmen werden nach der Sitzung nicht automatisch gelöscht. Du kannst einen Aufnahmeordner entfernen, wenn du ihn nicht mehr brauchst. Der WLAN-Empfänger stellt keine gespeicherten Aufnahmen bereit. Der QR-Code und die Auswertung sind nur am Mac über die lokale Adresse sichtbar.

Getestete Umgebung ist Node.js 22 mit npm auf macOS. Der QR-Generator kommt aus dem mitgelieferten npm. Fehlt er, kann das Paket `qrcode-terminal` lokal installiert werden. Standard ist die private IPv4-Adresse von `en0`. Bei einem anderen Netzwerkanschluss lässt sich der Name über `LICHTPULT_INTERFACE` wählen. Bei Verbindungsproblemen WLAN-Gastmodus und lokale Netzwerkfreigabe prüfen. Die Livekamera benötigt einen sicheren Browserkontext und Unterstützung für den [Zugriff auf das lokale Netzwerk](https://developer.chrome.com/blog/local-network-access). Weitere Informationen zur [Kamerafreigabe](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia).

Die Schimmerprüfung ist separat mit `node analyse/schimmer.cjs aufnahmen/ORDNER` aufrufbar. `node analyse/schimmer.cjs --original` untersucht nur die Vorlage. Mit `node analyse/schimmer.cjs --test` sowie `node analyse/test.cjs` laufen die Simulationen.

[Details zu Zuordnung, Zeitmessung und Grenzen](analyse/README.md)
