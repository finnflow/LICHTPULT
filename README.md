# Lichtpult

Ein kleines DJ-Lichtpult für ein 64 × 16 Pixel großes CoolLEDUX-Panel. Es berechnet Animationen im Browser, verteilt einen Film auf bis zu neun GIF-Programme und schickt sie über Bluetooth an das Schild. Es braucht keinen eigenen Server für die Animationen, keine Kontodaten und keinen API-Schlüssel.

[App öffnen](https://malodic.finnjona.chatgpt.site/) · [Rundgang](https://malodic.finnjona.chatgpt.site/#start) · [Mit KI gestalten](https://malodic.finnjona.chatgpt.site/#ki) · [Eigene App mit GitHub und Gemini](WEITERENTWICKELN.md) · [KI-Anleitung](KI.md) · [Eigene Filme programmieren](FILME.md) · [Technik und Messwerte](TECHNIK.md)

## Sofort ausprobieren

- Unter **Motive** wählst du eine Animation aus. „Motiv hinzufügen“ öffnet den Editor für Text, Bilder, GIFs und KI-Entwürfe.
- Unter **Abendshow** startest du eine fertige Show oder stellst mit „Show hinzufügen“ eine eigene aus mindestens zwei Motiven zusammen. Die Vorschau funktioniert ohne Schild. Bei „Show starten“ bleibt die App geöffnet und mit dem Panel verbunden. „Motiv halten“ pausiert Wechsel und Uhr. Die Animation selbst läuft weiter.
- Zum Senden eignet sich ein Browser mit Web Bluetooth. Als Ausgangspunkt eignen sich Chrome auf dem Computer und Bluefy auf dem iPhone. Wähle dein Panel beim ersten Senden aus. Ein Upload ersetzt das aktuelle Motiv. Prüfe deinen Aufbau vor einem Auftritt am echten Gerät.

## MALODIC direkt beim Einschalten

Beim ersten Öffnen ist **Aurum** ausgewählt. Ein Herz merkt sich ein anderes Startmotiv für diesen Browser. Sende dein Wunschmotiv einmal und prüfe das Schild nach dem Trennen und Wiederanschließen der Stromversorgung.

- **Motive → Premiere → Film aufs Schild** speichert den Geschenkfilm in neun Teilen. Bei 120 BPM dauert die Runde 72 Sekunden. Nach Gold, Warp, dem roten Drop und der Clubsequenz führen Fanfare und Platin zurück zum Anfang. Mit **? → Premiere vorbereiten** stellst du die getestete Fassung bei 120 BPM und 85 % ein. Das Senden erfolgt separat.
- **Lichtstudien** enthält zwei Einzelszenen. Goldschnitt und Seidenlicht nutzen je neun Plätze für eine durchgehende Bewegung. Bei 120 BPM und 85 % ergeben sich jeweils 800 Bilder in 32 Sekunden.
- **Nur Motiv** schaltet bei einem der zehn Filme auf die einzelne Szene. „Ganzer Film“ kehrt zum Filmschnitt zurück. Weitere Szenen findest du unten im Archiv. Alte IDs bleiben für eigene Shows erhalten.
- **Abendshow → MALODIC → Folge ohne Handy** nutzt neun Programmplätze. „Folge ansehen“ spielt die geplante Runde in Originaldauer im Browser. „Folge aufs Schild“ ersetzt die bisherige Anzeige. Der Filmschnitt verbindet die Motive durch Übergänge. Ohne Haken erhältst du die kurzen Einzelfassungen.
- **Eigene Folge** lässt sich über „Show hinzufügen“ zusammenstellen und nach dem Speichern genauso übertragen. Dafür braucht das Panel mindestens so viele Programmplätze wie Motive. Jedes Motiv läuft einmal pro Runde. Prüfe am Gerät, ob alle Motive wechseln und nach einem Neustart wiederkehren.
- **Show starten** eignet sich für einen mehrstündigen Verlauf, Uhrzeit und Eingriffe während der Show. Tippe im Takt oder gib einen Wert von 96 bis 150 BPM ein. Das Tempo wird beim Erstellen der Programme eingerechnet. Ein Wechsel des Musiktempos am Pult ändert die gespeicherten Programme nicht.

## Warp, Party und Weihnachten

„Warp · NCC-1701“ beginnt an einer Triebwerksgondel, zeigt das Schiff bei einer Drehung und endet mit dem Sprung ins Sternenfeld. „Warp“ bleibt die eigenständige Schleife. Unter „Abendshow“ findest du die fertigen Folgen „Party“ und „Weihnachten“. Mit „Konfigurieren“ stellst du deine eigene Variante zusammen.

Der [Flug](dist/voyage27.js) projiziert den Schiffsrumpf mit Tiefenpuffer auf das LED-Raster. Im kompakten Schnitt für die verbundene Show sind seine 80 Bilder zeitlich unterschiedlich verteilt. Die Nahaufnahme hält die Kennung lesbar. Für den Sprung folgen mehr Bilder pro Sekunde. Die [Partymotive](dist/party27.js), [Winterlandschaften](dist/winter27.js) und das [Kaminfeuer](dist/hearth27.js) nutzen kleine Farbpaletten und zum Bild passende Schleifen. Alle Animationen werden lokal berechnet.

## Gestalten mit einer KI

Im KI-Editor entscheidest du zwischen **Motiv**, **Film** und **Abendshow**. Der [Film](https://malodic.finnjona.chatgpt.site/#film) verbindet bis zu neun Szenen zu einer Schleife für neun Programmplätze. Die [Abendshow](https://malodic.finnjona.chatgpt.site/#abendshow) lässt sich mit dem verbundenen Gerät und optionaler Uhrzeit abspielen. [Formate, Motivnummern und Beispiele](KI-SHOWS.md) · [Polarnacht im Editor ausprobieren](https://malodic.finnjona.chatgpt.site/#polarnacht)

Wähle **Motive → Motiv hinzufügen → Mit KI gestalten**. Probiere das Nordlicht direkt aus oder beschreibe deine Idee. „Prompt kopieren“ nimmt das aktuelle Motivformat mit. Füge den Prompt in Gemini, ChatGPT oder einen anderen Chat ein und kopiere die Antwort zurück. Im Fehlerfall kannst du eine Korrekturanfrage in denselben Chat einfügen. Für Tools mit Webzugriff gibt es auch die [Anleitung per Link](https://malodic.finnjona.chatgpt.site/ki.html).

Für eine Variante wähle vor dem Öffnen des Editors das gewünschte Motiv und verwende es im Editor als Vorlage. Bei einem eigenen Formelmotiv enthält der Prompt die Formeln. Bei einer programmierten Lichtstudie bekommt die KI die Beschreibung und den Quellcode-Link. Für eine exakte Änderung an der 3D-Berechnung arbeite in einer [eigenen Kopie](WEITERENTWICKELN.md).
 Beispiele zum Einfügen findest du unter [Hochzeit](examples/hochzeit.json), [Nordlicht](examples/pixel-nordlicht.json) und [Orbit](examples/pixel-orbit.json).

Lichtpult akzeptiert ein JSON-Objekt mit Text und Effekten oder einen Satz mathematischer Formeln für die Bildpunkte. Der Editor wertet darin kein JavaScript aus. Die Vorschau sendet nichts ans Panel. Nur was du selbst im KI-Chat einfügst, gibst du an diesen Anbieter weiter.

## Eigene Filme als Standard

Beginne mit [FILME.md](FILME.md). Eine einzige Zeichenfunktion kann den gesamten Speicher für einen zusammenhängenden Film nutzen. Die [Filmauswahl](dist/cuts30.js) beschreibt die Szenen in Schlägen. [Der Compiler](dist/cinema30.js) teilt sie nach Zeit auf, hält die Teilprogramme im Budget und passt die Farbtiefe je Abschnitt an. In einer eigenen Installation kannst du einen neuen Film über eine unveränderte Zeitachse gestalten. Das Hochladen von Code ist für den persönlichen Einsatz des [Formeleditors](KI.md) entbehrlich.

## Eigene Installation

Im [Leitfaden für die eigene App](WEITERENTWICKELN.md) stehen die Schritte für GitHub Pages, Google AI Studio und die Übernahme eigener Motive. Die Startseite im Projektordner leitet auf `./dist/` weiter. Ein Link mit `#start`, `#ki`, `#premiere` oder `#werkstatt` öffnet beim Laden direkt den jeweiligen Bereich.

Die App besteht aus den Dateien in `dist/`. Es gibt keinen Build-Schritt. Für lokale Tests nach dem Klonen im Projektordner starten.

```sh
python3 -m http.server 8837 --bind 127.0.0.1 --directory dist
```

Öffne anschließend [localhost](http://127.0.0.1:8837/). Für die Nutzung auf anderen Geräten veröffentliche den Inhalt von `dist/` auf einem eigenen HTTPS-Host. `dist/instance.js` kann eine eigene Bezeichnung und zusätzliche Motive mit stabilen IDs enthalten. Diese Datei ist für jeden mit Zugriff auf diese Installation lesbar. Die [Entwicklungsanleitung](CONTRIBUTING.md) beschreibt den Ablauf.

Eigene Motive und Shows liegen im lokalen Speicher des jeweiligen Browserprofils und Ursprungs. Es gibt keine automatische Synchronisierung. Wer denselben Browser am selben Ort öffnet, kann auch die dort gespeicherten Motive sehen. Das Löschen von Websitedaten kann die Sammlung entfernen. Für Text und Formeln gibt es „Kopieren“, um einen Entwurf bewusst zu übertragen. Sichere eigene Bilddateien zusätzlich. Vor dem Speichern gleicht Lichtpult die geöffneten Listen mit dem Speicher ab. Wenn ein zweiter Tab inzwischen etwas geändert hat, sichere deinen Entwurf und lade den alten Tab neu. Der Abgleich ist keine Sperre für exakt gleichzeitige Schreibzugriffe.

Für den Austausch einzelner Motive zwischen zwei eigenen Installationen kannst du ein [optionales Postfach einrichten](server/README.md). Es ist in der statischen Version deaktiviert. Empfänger sehen eine Vorschau und können das Motiv annehmen oder ablehnen. Übernommene Motive lassen sich wieder aus der eigenen Sammlung löschen. Bei den drei Filmen kommt die gewählte Fassung mit 15 oder 60 Sekunden mit. Beim einzelnen Abspielen kannst du die Länge erneut wählen. Die vom Browser gesteuerte Show nutzt weiter den kurzen Schnitt.

Bei einem empfangenen Text oder Formelmuster enthält „Mit KI ändern“ die ursprüngliche Vorlage. Beschreibe die Änderung, wähle „Prompt kopieren“ und füge ihn in einen Chat deiner Wahl ein. Kopiere die Antwort zurück und wähle „Als Variante speichern“. So bleibt das Original erhalten. Für integrierte Motive bekommt die KI einen Link auf den betreffenden Quellcode. In importierten GIFs steckt kein bearbeitbarer Programmcode.

## Tests

Mit Node.js 22 im Projektordner, ohne zusätzliche Pakete und ohne BLE-Zugriff.

```sh
node --test tests/test-*.cjs tests/test-mail.mjs
```

## Mitarbeit und Lizenz

Du kannst den Code forken und in deiner eigenen Installation verändern. Für gemeinsame Verbesserungen bitte einen Pull Request öffnen. Dieser Quellcode veröffentlicht keine Änderungen automatisch in laufenden Installationen.

[MIT-Lizenz](LICENSE). Die Hinweise für das GIF-Modul stehen in [gif.js](dist/gif.js), die Protokollgrundlage von Charles Lennon ist in [CoolLEDUX-LICENSE.txt](dist/CoolLEDUX-LICENSE.txt) dokumentiert. Das Projekt ist unabhängig vom Hersteller.
