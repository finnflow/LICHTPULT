# Lichtpult

Ein kleines DJ-Lichtpult für ein 64 × 16 Pixel großes CoolLEDUX-Panel. Es berechnet Animationen im Browser, verpackt sie als GIF und schickt sie über Bluetooth an das Schild. Es braucht keinen eigenen Server für die Animationen, keine Kontodaten und keinen API-Schlüssel.

[App öffnen](https://malodic.finnjona.chatgpt.site/) · [Mit KI gestalten](https://malodic.finnjona.chatgpt.site/#ki) · [KI-Anleitung](KI.md) · [Technik und Messwerte](TECHNIK.md)

## Sofort ausprobieren

- Unter **Motive** wählst du eine Animation aus. „Motiv hinzufügen“ öffnet den Editor für Text, Bilder, GIFs und KI-Entwürfe.
- Unter **Abendshow** startest du eine fertige Show oder stellst mit „Show hinzufügen“ eine eigene aus mindestens zwei Motiven zusammen. Die Vorschau funktioniert ohne Schild. Die echte Show braucht eine offene App und die Verbindung zum Panel.
- Zum Senden eignet sich ein Browser mit Web Bluetooth. Als Ausgangspunkt eignen sich Chrome auf dem Computer und Bluefy auf dem iPhone. Wähle dein Panel beim ersten Senden aus. Ein Upload ersetzt das aktuelle Motiv. Prüfe deinen Aufbau vor einem Auftritt am echten Gerät.

## Warp, Party und Weihnachten

„Warp · NCC-1701“ beginnt an einer Triebwerksgondel, zeigt das Schiff bei einer Drehung und endet mit dem Sprung ins Sternenfeld. „Warp“ bleibt die eigenständige Schleife. Unter „Abendshow“ findest du die fertigen Folgen „Party“ und „Weihnachten“. Mit „Konfigurieren“ stellst du deine eigene Variante zusammen.

Der [Flug](dist/voyage27.js) projiziert den Schiffsrumpf mit Tiefenpuffer auf das LED-Raster. Seine 80 Bilder sind zeitlich unterschiedlich verteilt. Die Nahaufnahme hält die Kennung lesbar. Für den Sprung folgen mehr Bilder pro Sekunde. Die [Partymotive](dist/party27.js), [Winterlandschaften](dist/winter27.js) und das [Kaminfeuer](dist/hearth27.js) nutzen kleine Farbpaletten und zum Bild passende Schleifen. Alle Animationen werden lokal berechnet.

## Gestalten mit einer KI

Gib [diese Anleitung](https://malodic.finnjona.chatgpt.site/ki.html) zusammen mit deiner Idee an Gemini, ChatGPT oder einen anderen Assistenten. Falls er keine Links öffnen kann, kopiere den vollständigen Prompt aus Lichtpult. Er enthält alle Vorgaben. Beispiele zum Einfügen findest du unter [Hochzeit](examples/hochzeit.json), [Nordlicht](examples/pixel-nordlicht.json) und [Orbit](examples/pixel-orbit.json).

Lichtpult akzeptiert ein JSON-Objekt mit Text und Effekten oder einen Satz mathematischer Formeln für die Bildpunkte. Der Editor wertet darin kein JavaScript aus. Die Vorschau sendet nichts ans Panel. Nur was du selbst im KI-Chat einfügst, gibst du an diesen Anbieter weiter.

## Eigene Installation

Die App besteht aus den Dateien in `dist/`. Es gibt keinen Build-Schritt. Für lokale Tests nach dem Klonen im Projektordner starten.

```sh
python3 -m http.server 8837 --bind 127.0.0.1 --directory dist
```

Öffne anschließend [localhost](http://127.0.0.1:8837/). Für die Nutzung auf anderen Geräten veröffentliche den Inhalt von `dist/` auf einem eigenen HTTPS-Host. `dist/instance.js` kann eine eigene Bezeichnung und zusätzliche Motive mit stabilen IDs enthalten. Diese Datei ist für jeden mit Zugriff auf diese Installation lesbar. Die [Entwicklungsanleitung](CONTRIBUTING.md) beschreibt den Ablauf.

Eigene Motive und Shows liegen im lokalen Speicher des jeweiligen Browserprofils und Ursprungs. Es gibt keine automatische Synchronisierung. Wer denselben Browser am selben Ort öffnet, kann auch die dort gespeicherten Motive sehen. Das Löschen von Websitedaten kann die Sammlung entfernen. Für Text und Formeln gibt es „Kopieren“, um einen Entwurf bewusst zu übertragen. Sichere eigene Bilddateien zusätzlich. Vor dem Speichern gleicht Lichtpult die geöffneten Listen mit dem Speicher ab. Wenn ein zweiter Tab inzwischen etwas geändert hat, sichere deinen Entwurf und lade den alten Tab neu. Der Abgleich ist keine Sperre für exakt gleichzeitige Schreibzugriffe.

Für den Austausch einzelner Motive zwischen zwei eigenen Installationen kannst du ein [optionales Postfach einrichten](server/README.md). Es ist in der statischen Version deaktiviert. Empfänger sehen eine Vorschau und können das Motiv annehmen oder ablehnen. Übernommene Motive lassen sich wieder aus der eigenen Sammlung löschen. Bei den drei Filmen kommt die gewählte Fassung mit 15 oder 60 Sekunden mit. Beim einzelnen Abspielen kannst du die Länge erneut wählen. Shows nutzen weiter den kurzen Schnitt.

Bei einem empfangenen Text oder Formelmuster enthält „Mit KI ändern“ die ursprüngliche Vorlage. Beschreibe die Änderung, wähle „Prompt kopieren“ und füge ihn in einen Chat deiner Wahl ein. Kopiere die Antwort zurück und wähle „Als Variante speichern“. So bleibt das Original erhalten. Für integrierte Motive bekommt die KI einen Link auf den betreffenden Quellcode. In importierten GIFs steckt kein bearbeitbarer Programmcode.

## Tests

Mit Node.js 22 im Projektordner, ohne zusätzliche Pakete und ohne BLE-Zugriff.

```sh
node --test tests/test-*.cjs tests/test-mail.mjs
```

## Mitarbeit und Lizenz

Du kannst den Code forken und in deiner eigenen Installation verändern. Für gemeinsame Verbesserungen bitte einen Pull Request öffnen. Dieser Quellcode veröffentlicht keine Änderungen automatisch in laufenden Installationen.

[MIT-Lizenz](LICENSE). Die Hinweise für das GIF-Modul stehen in [gif.js](dist/gif.js), die Protokollgrundlage von Charles Lennon ist in [CoolLEDUX-LICENSE.txt](dist/CoolLEDUX-LICENSE.txt) dokumentiert. Das Projekt ist unabhängig vom Hersteller.
