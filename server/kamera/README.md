# Lichtpult · Messkamera für Android und Mac

So überprüfst du eine 72-Sekunden-Premiere auf dem CoolLEDUX. Das Schild muss schon laufen. Der Mac benötigt für die Messung keine Bluetooth-Verbindung.

1. **Am Mac** im Finder auf `Messen.command` doppelklicken oder in diesem Ordner `node empfang.cjs` starten und [das lokale Messfenster](http://127.0.0.1:8741/) öffnen. Das Terminal offen lassen. Die Sitzung endet nach 30 Minuten oder mit Ctrl-C. Bei einer neuen Sitzung den neuen Code verwenden.
2. **Am Android-Handy** im selben vertrauten WLAN den QR-Code im Messfenster scannen und den Link in Chrome öffnen. Auf **Kamera öffnen** tippen und Netzwerk und Kamera erlauben. Die erste Seite lädt über HTTPS. Im Link stehen die lokale Adresse und ein zufälliger Sitzungscode hinter dem Doppelkreuz. Den Code nicht weitergeben.
3. **Ausrichten.** Handy stabil abstellen, frontal zum Schild. Querformat erleichtert das Ausrichten. Erst das Leuchtfeld mittig in den goldenen Rahmen ziehen, dann Breite und Höhe anpassen. Möglichst nur die 64 × 16 LEDs einschließen. Ein kleiner dunkler Rand ist besser als abgeschnittene Buchstaben. Der kleine Kontrollstreifen zeigt die tatsächlich ausgewerteten Bilddaten.
4. **Messung starten.** Den Tab sichtbar lassen, Handy und Schild 90 Sekunden nicht bewegen. Die Kamera schließt danach automatisch. Der Mac meldet empfangene Bilder, prüft die Premiere und anschließend den weißen Schimmer im Logo. Die Auswertung nennt mögliche Auffälligkeiten. Zwei vergleichbare Durchläufe helfen bei der Einordnung.
5. **Ohne Livekamera.** Mit der Android-Kamera etwa 90 Sekunden filmen, wenn möglich mit 60 Bildern je Sekunde. Am Mac den alternativen Code aufklappen und scannen. Video auf dem Handy wählen, zuschneiden und die Messung starten. Die Seite verarbeitet das Video beim Abspielen. Dabei können Bilder übersprungen werden.

## Daten und Voraussetzungen

Die Seite fordert keine Mikrofonfreigabe an. Das vollständige Video bleibt auf dem Handy. Der Browser sendet nur den gewählten Ausschnitt mit 128 × 32 RGB-Pixeln und den Zeitstempel jedes Bildes direkt über HTTP zum Mac. Die Daten sind im WLAN unverschlüsselt, deshalb nur in einem vertrauten Netz einsetzen. Bei 30 bis 60 Bildern je Sekunde sind das etwa 33 bis 66 MB in 90 Sekunden. Maximal 100 MB pro Aufnahme und 250 MB pro Sitzung.

Unter `aufnahmen/` bleibt für jede Messung ein eigener Ordner mit den Bilddaten, Zeitstempeln und den Berichten `bericht.md` und `schimmer.md` sowie JSON-Dateien. Lokal gespeicherte Aufnahmen werden nach der Sitzung nicht automatisch gelöscht. Du kannst einen Aufnahmeordner entfernen, wenn du ihn nicht mehr brauchst. Der WLAN-Empfänger stellt keine gespeicherten Aufnahmen bereit. Der QR-Code und die Auswertung sind nur am Mac über die lokale Adresse sichtbar.

Getestete Umgebung ist Node.js 22 mit npm auf macOS. Der QR-Generator kommt aus dem mitgelieferten npm. Fehlt er, kann das Paket `qrcode-terminal` lokal installiert werden. Standard ist die private IPv4-Adresse von `en0`. Bei einem anderen Netzwerkanschluss lässt sich der Name über `LICHTPULT_INTERFACE` wählen. Bei Verbindungsproblemen WLAN-Gastmodus und lokale Netzwerkfreigabe prüfen. Die Livekamera benötigt einen sicheren Browserkontext und Unterstützung für den [Zugriff auf das lokale Netzwerk](https://developer.chrome.com/blog/local-network-access). Weitere Informationen zur [Kamerafreigabe](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia).

Die Schimmerprüfung ist separat mit `node analyse/schimmer.cjs aufnahmen/ORDNER` aufrufbar. `node analyse/schimmer.cjs --original` untersucht nur die Vorlage. Mit `node analyse/schimmer.cjs --test` sowie `node analyse/test.cjs` laufen die Simulationen.

[Details zu Zuordnung, Zeitmessung und Grenzen](analyse/README.md)
