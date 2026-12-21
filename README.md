# Lichtpult

Ein kleines DJ-Lichtpult für ein 64 × 16 Pixel großes CoolLEDUX-Panel. Es berechnet Animationen im Browser, verteilt einen Film auf bis zu neun GIF-Programme und schickt sie über Bluetooth an das Schild. Es braucht keinen eigenen Server für die Animationen, keine Kontodaten und keinen API-Schlüssel.

[App öffnen](https://malodic.finnjona.chatgpt.site/) · [Rundgang](https://malodic.finnjona.chatgpt.site/#start) · [Mit KI gestalten](https://malodic.finnjona.chatgpt.site/#ki) · [Eigene App mit GitHub und Gemini](WEITERENTWICKELN.md) · [KI-Anleitung](KI.md) · [Eigene Filme programmieren](FILME.md) · [Technik und Messwerte](TECHNIK.md)

## Das Geschenk starten

[Opening & Shows öffnen](https://malodic.finnjona.chatgpt.site/#opening). Der Programmwähler steht unter der LED-Vorschau. Wähle **Alle neun** und **Opening senden · 72 s**, um die komplette Geschenkfassung aufzuspielen. Nach der Bestätigung wiederholt das Schild die Folge ohne Handy. Nur die zuletzt gesendete Folge ist aktiv.

Bleibt das Schild nach dem Anschließen dunkel, tippe auf **Verbinden**, wähle dein CoolLEDUX und tippe auf **Anzeige einschalten**. Unter **Verbunden → Anzeige ausschalten** versetzt du das Display wieder in Standby. Das Programm bleibt gespeichert. Die Schalter erscheinen nur bei passender Geräterückmeldung.

| Programm | Dauer | Was auf dem Schild passiert |
| --- | ---: | --- |
| [Opening](https://malodic.finnjona.chatgpt.site/#opening) | 72 s | MALODIC, Sternenflug und Warp. Durch das O geht es auf die Wanderung. Nach dem Aufstieg zum Uhuru Peak folgen Volleyball, der DJ mit zwei Tellern, der Wurf und DANKE PAPA. |
| [Techno](https://malodic.finnjona.chatgpt.site/#techno) | 67,5 s bei 128 BPM | 36 Takte mit kurzen Motiven. Die Platte trifft bei 45 s auf den Drop, die Buchstaben leuchten auf und der Warp setzt ein. Kein Raumschiff. |
| [Hochzeit](https://malodic.finnjona.chatgpt.site/#hochzeit) | 32 s | Ringe, erster Tanz, zwei Schwäne und ein Feuerwerk in Gold und Rosé. |
| [Zu zweit](https://malodic.finnjona.chatgpt.site/#persoenlich) | 48 s | Wandern, Kilimandscharo, Volleyball, DJ und ein Gruß an Papa. |
| [Kino](https://malodic.finnjona.chatgpt.site/#lichtspiele) | 144 s | 18 Szenen auf neun Programmplätzen. |
| [Lichtschrift](https://malodic.finnjona.chatgpt.site/#lichtschrift) | 288 s | 36 Motive auf neun Programmplätzen. |

**Wurf + Drop** stellt in Opening und Techno die zwei passenden Kapitel zusammen. **Eigene Folge** spielt Kapitel in der Reihenfolge deiner Auswahl. Der Zeitregler pausiert die Vorschau. Die Anzeige am Gerät ändert sich erst beim Senden.

Techno bietet acht feste Tempi von 120 bis 140 BPM. Jedes Kapitel dauert vier Takte. Das Schild hört keine Musik mit. Stimme den Track selbst auf den Film ab. Ein Tempowechsel verändert die Bildzeiten und kann eine neue Übertragung aller Kapitel auslösen.

[Die sechs Filme aus dem Quellcode erzeugen](film42/README.md) · [Zeitmessung und Standby](TECHNIK.md#geschenkfilme-und-standby)

## Die frühere Premiere und Einzelmotive

- **Zum Ausprobieren** wähle unter **Motive** eine kurze Animation. Die Vorschau läuft ohne Schild. Beim ersten Senden wählst du dein CoolLEDUX in einem Browser mit Web Bluetooth aus, etwa Chrome am Mac oder Bluefy auf dem iPhone. Ein Upload ersetzt die laufende Anzeige.
- **Für den Auftritt** öffne [Premiere](https://malodic.finnjona.chatgpt.site/#premiere). Dieser frühere Film beginnt mit MALODIC in Gold. Über Warp und den roten Drop führt die Schleife zu Fanfare und Platin und wieder zurück zum Anfang. Der Link bereitet den getesteten Schnitt mit 120 BPM und 85 % Helligkeit vor. Erst **Film aufs Schild** überträgt ihn.
- **Für den Betrieb ohne Handy** warte auf die Bestätigung aller neun Plätze. Trenne dann Bluetooth, ziehe das Stromkabel kurz ab und stecke es wieder ein. Prüfe, ob die ganze Runde von 72 Sekunden wieder läuft. Am getesteten Panel hat das funktioniert.

### Das Motiv wechseln

1. **Motive → Einzelmotive → Aurum → Aufs Schild** ersetzt auch eine Folge mit neun Teilen. Am Testgerät brauchte der Wechsel 1,92 Sekunden. Du musst vorher keinen Platz freimachen.
2. **Verbunden → Anzeige leeren → Schwarzes Bild senden** schaltet die Anzeige auf Schwarz. Das löscht weder die Bibliothek noch den gesamten Speicher des Schilds.
3. Über **Premiere vorbereiten** in der Hilfe kommst du zurück zum Originaltempo und zur Helligkeit der früheren Premiere. Die Einstellungen der anderen Motive bleiben erhalten. Zum Übertragen tippe auf **Film aufs Schild**.

### Direkt zu einem Kapitel

Im [Schnellstart](https://malodic.finnjona.chatgpt.site/#schnellstart) wählst du eines von neun Kapiteln der Premiere. **Solo senden** spielt acht Sekunden in Schleife. **Film ab hier senden** beginnt die volle Runde mit dem gewählten Kapitel. **Premiere ab Anfang senden** bringt dich zum Original zurück. Antippen einer Kachel ändert nur die Vorschau.

Auf dem verbundenen Testgerät dauerte die Bestätigung eines gespeicherten Kapitels 21 bis 24 ms und die der umsortierten Premiere 263 bis 310 ms. Fehlende Teile werden nachgeladen. Eine neue vollständige Übertragung braucht rund 22 Sekunden. Die App zeigt die Zahl der Treffer an. [Messwerte und Grenzen](TECHNIK.md#schnellstart-und-speicher)

Mit **Premiere mit ruhigem Glanz · 72 s** spielst du die Premiere mit einem weicheren Übergang von Platin zurück zum goldenen Schriftzug. Die ersten acht Kapitel bleiben unverändert. Das Schild muss im besten Fall nur das neue Finale laden.

Unter **Kompakte Premiere** passen alle 1.440 Bilder in sieben Teile. Bei 72 Sekunden bleiben zwei Plätze frei. Bei 88 Sekunden folgen Aurum und Zugabe, bei 96 Sekunden sechs kurze Motive. Der ruhigere Glanz lässt sich für jede Länge wählen. Beim Wechsel zum Original kann das Schild alle neun Teile neu anfordern.

### Kilimandscharo und drei weitere Szenen

Im [Schnellstart unter Reise](https://malodic.finnjona.chatgpt.site/#gipfel) kannst du den Aufstieg mit Stirnlampen, den Sonnenaufgang und das Gipfelschild Bild für Bild ansehen. Zieh dazu den Regler unter der Vorschau. **Abspielen** setzt die Vorschau fort. Die drei weiteren Kacheln zeigen eine Nachtfahrt, einen springenden Buckelwal und einen Plattenspieler.

| Auswahl | Laufzeit | Programmplätze |
| --- | ---: | ---: |
| Kilimandscharo | 16 s | 2 |
| Nachtfahrt, Tiefblau oder Side A einzeln | 8 s | 1 |
| Alle vier | 40 s | 5 |
| Premiere und Kilimandscharo | 88 s | 9 |
| Premiere und alle vier | 112 s | 9 |

Die beiden Kombinationen beginnen mit der Premiere mit ruhigem Glanz. Die längste Fassung fasst ähnliche Farben zusammen und hält alle 2.240 Bilder bei 20 Bildern pro Sekunde. Nach erfolgreicher Übertragung kann das Schild die Liste selbstständig wiederholen. **Original-Premiere senden** stellt die regulären 72 Sekunden wieder her. Die neuen Programme wurden mit dem CoolLEDUX-Profil für 4.096-Byte-Blöcke erprobt. Die App prüft die gemeldete Kapazität vor der Übertragung.

### Wiedergabe mit dem Handy messen

Die [optionale Messkamera für Android und Mac](server/kamera/README.md) prüft den weißen Schimmer im Schriftzug, die Bildzeiten und die erkennbaren Szenen. Bei größerem Abstand kannst du vor dem Öffnen der Kamera Full HD anfragen. Der Bildausschnitt für die Messung bleibt bei 128 × 32 Pixeln. Das vollständige Kamerabild bleibt auf dem Handy. Die Messung funktioniert auch bei getrenntem Bluetooth.

Für mehrere Durchläufe öffne am Mac **Steuerung.command**. Nach Freigabe am Handy kannst du zwei Stunden lang Messungen von jeweils bis zu 90 Sekunden starten und pausieren. Alternativ startet das Studio auf Wunsch drei Messungen von je 45 Sekunden im Abstand von zehn Minuten. Während der Pause zeigt das Handy weiter die Vorschau und sendet keine Bilder.

### Ein laufendes Panorama

[Panorama in Rosé ansehen](https://malodic.finnjona.chatgpt.site/#panorama) oder **Motive → Text · Bild · Uhr → Bild** öffnen. Erst der Knopf unter der Vorschau sendet die Auswahl. Mit den Pfeilen kannst du auch einzelne Motive wie Vinyl, Alpenglühen oder Saturn auswählen.

| Auswahl | Was auf dem Schild passiert | Plätze |
| --- | --- | ---: |
| Panorama | Neun Bilder wandern als ein Band nach links. Das Schild regelt das Tempo. | 1 |
| Panorama als Film | Dieselbe Bildfolge mit vorgegebener Zeit pro Bild. Der Upload dauert länger. | 3 |
| Neun Programme | Die Motive wechseln einzeln. Bei farbigem Licht wandert der Glanz. | 9 |
| Einzelbild | Die Konturen bleiben stehen. In Weiß ist das ganze Bild unbewegt. | 1 |

Das Panorama war im [Vergleich mit der Filmfassung](TECHNIK.md#panorama-mit-neun-motiven-auf-einem-platz) am verbundenen Testgerät nach 80 bis 95 ms bestätigt. Für den Rückweg tippe nach dem Senden auf **Premiere aufs Schild**. Die App lädt das Original bei 85 % und 120 BPM. Das Schild entscheidet, welche Teile es noch gespeichert hat.

Unter **Verbunden → Gerätekennung → Kennung auslesen** zeigt ein kompatibles Panel seine Projektkennung. Die Anzeige läuft dabei weiter. Die Zahl daneben ist ein Rohwert, die genaue Firmwareversion bleibt offen.

### Schrift und Uhr in wenigen Schritten

Wähle **Motive → Text · Bild · Uhr**. Mit **Schrift** kannst du bis zu 180 Zeichen einschließlich ausgeschriebener Umlaute eingeben. Probiere Gold, Eisblau, Rosé oder Weiß. Längere Texte laufen automatisch nach links. Wähle das Tempo und tippe auf **Text aufs Schild**. Die Vorschau ist eine Annäherung. Das normale Gold der Premiere behält seine weicheren Lichtverläufe.

Mit **Uhr** übernimmt das Schild die Anzeige selbst. Stimmt die Zeit nicht, aktiviere **Schild auf meine Ortszeit stellen** und tippe auf **Uhr stellen und senden**. Das ändert die Uhr des Panels und kann Zeitpläne verschieben. Ohne Häkchen bleibt die Gerätezeit unverändert. Nach dem Ausstecken die Uhrzeit prüfen.

Beide Funktionen ersetzen die laufende Anzeige. Über **Premiere → Film aufs Schild** kannst du den Originalfilm erneut laden. Je nach Speicherzustand kann das länger dauern. Die [Messwerte und Geräteanforderungen](TECHNIK.md#schrift-und-uhr-direkt-im-schild) gelten für das getestete CoolLEDUX.

### Nur eine Szene ändern

Wähle ein Einzelmotiv oder deinen eigenen Schriftzug. Über **In Premiere einsetzen** ersetzt du einen frei wählbaren Acht-Sekunden-Abschnitt. Prüfe die Übergänge in der Vorschau und tippe auf **Film aufs Schild**. Jede Variante geht vom Original bei 120 BPM und 85 % aus. Die acht anderen Teile bleiben original. Frühere Einfügungen entfallen. Für einen eigenen Film mit wechselnden Titeln gibt es eine [Vorlage](examples/titelwechsel37.json).

Der Austausch von Abschnitt sechs gegen Aurum dauerte im Test 2,20 Sekunden. Das Panel hatte die anderen acht Teile erkannt. Es kann jederzeit mehr Daten anfordern, etwa nach einem Stromneustart. Die komplette Premiere dauerte auf dem getesteten Mac mit neuer Blockgröße 21,27 Sekunden. Direkt danach erkannte das Schild alle neun Teile in 0,63 Sekunden wieder.

**Verbunden → Schild direkt dimmen** ändert bei passendem Geräteprofil sofort die Helligkeit des gesamten Panels. Der Film und seine Farben bleiben gespeichert. 100 % hebt diese zusätzliche Dimmung auf. Mit dem Regler unter der Vorschau legst du weiterhin die Helligkeit der Bilddaten fest. Das kann beim nächsten Senden eine vollständige Übertragung auslösen.

**Optionaler Bildtest** unter **Verbunden → Kompaktere Bilddaten testen**. Das Testbild ersetzt die aktuelle Anzeige. Aktiviere die Komprimierung nur, wenn beide goldenen Klammern sichtbar bleiben und das türkise Quadrat keine Spur hinterlässt. Die Einstellung gilt für diese Verbindung. Über **Originaldaten verwenden** kannst du sie abschalten. Sende dein Motiv anschließend erneut. [Messwerte und Grenzen](TECHNIK.md#messung-am-coolledux-mit-neun-programmplätzen)

## Ein eigenes Motiv in drei Schritten

Öffne [Motiv hinzufügen](https://malodic.finnjona.chatgpt.site/#ki).

1. **Idee** – Beschreibe, was auf dem Schild passieren soll. Zum Beispiel „Ein goldener Lichtpunkt zieht einen Ring um zwei Initialen.“
2. **Stil** – Wähle Farben und Bewegung oder lass der KI freie Hand.
3. **Prompt** – Wähle **Prompt kopieren**, füge ihn in Gemini, ChatGPT oder Codex ein und schicke ihn ab. Kopiere den vollständigen Antwortblock zurück in **Antwort einfügen**. Prüfe die Vorschau und speichere dein Motiv.

Der Prompt enthält deine Wünsche und das passende Datenformat. Er funktioniert auch ohne Zugriff auf GitHub. Die App sendet selbst keine Anfragen an KI-Anbieter und führt aus der Antwort kein JavaScript aus. Nur du entscheidest, was du in den Chat kopierst. [Tipps und Fehlerhilfe](KI.md) · [Anleitung per Link](https://malodic.finnjona.chatgpt.site/ki.html) · [Beispiele für Text](examples/hochzeit.json) und [Bewegung](examples/pixel-orbit.json)

## Wenn du mehr als ein Motiv möchtest

- Ein [eigener Film](https://malodic.finnjona.chatgpt.site/#film) verbindet bis zu neun Szenen mit Übergängen zu einer Schleife. Lichtpult verteilt den Film auf neun Programmplätze. Beim Senden ersetzt er die bisherige Anzeige. Über den Link zur Premiere kannst du den bewährten Schnitt jederzeit erneut vorbereiten.
- Eine [Live-Abendshow](https://malodic.finnjona.chatgpt.site/#abendshow) wechselt die Motive über längere Zeit und kann die Uhrzeit einblenden. Lass dafür das Gerät wach und die App geöffnet und verbunden.

[Formate, Motivnummern und Beispiele](KI-SHOWS.md) · [Filme im eigenen Projekt programmieren](FILME.md)

## Eigene Installation

Im [Leitfaden für die eigene App](WEITERENTWICKELN.md) stehen die Schritte für GitHub Pages, Google AI Studio und die Übernahme eigener Motive. Die Startseite im Projektordner leitet auf `./dist/` weiter. Ein Link mit `#start`, `#ki`, `#film`, `#abendshow`, `#premiere` oder `#werkstatt` öffnet beim Laden direkt den jeweiligen Bereich.

Die App besteht aus den Dateien in `dist/`. Es gibt keinen Build-Schritt. Für lokale Tests nach dem Klonen im Projektordner starten.

```sh
python3 -m http.server 8837 --bind 127.0.0.1 --directory dist
```

Öffne anschließend [localhost](http://127.0.0.1:8837/). Für die Nutzung auf anderen Geräten veröffentliche den Inhalt von `dist/` auf einem eigenen HTTPS-Host. `dist/instance.js` kann eine eigene Bezeichnung und zusätzliche Motive mit stabilen IDs enthalten. Diese Datei ist für jeden mit Zugriff auf diese Installation lesbar. Die [Entwicklungsanleitung](CONTRIBUTING.md) beschreibt den Ablauf.

Eigene Motive und Shows liegen im lokalen Speicher des jeweiligen Browserprofils und Ursprungs. Es gibt keine automatische Synchronisierung. Wer denselben Browser am selben Ort öffnet, kann auch die dort gespeicherten Motive sehen. Das Löschen von Websitedaten kann die Sammlung entfernen. Für Text und Formeln gibt es „Kopieren“, um einen Entwurf bewusst zu übertragen. Sichere eigene Bilddateien zusätzlich. Vor dem Speichern gleicht Lichtpult die geöffneten Listen mit dem Speicher ab. Wenn ein zweiter Tab inzwischen etwas geändert hat, sichere deinen Entwurf und lade den alten Tab neu. Der Abgleich ist keine Sperre für exakt gleichzeitige Schreibzugriffe.

Für den Austausch einzelner Motive zwischen zwei eigenen Installationen kannst du ein [optionales Postfach einrichten](server/README.md). Es ist in der statischen Version deaktiviert. Empfänger sehen eine Vorschau und können das Motiv annehmen oder ablehnen. Übernommene Motive lassen sich wieder aus der eigenen Sammlung löschen.

Bei einem empfangenen Text oder Formelmuster enthält „Mit KI ändern“ die ursprüngliche Vorlage. Beschreibe die Änderung, wähle „Prompt kopieren“ und füge ihn in einen Chat deiner Wahl ein. Kopiere die Antwort zurück und wähle „Als Variante speichern“. So bleibt das Original erhalten. Für integrierte Motive bekommt die KI einen Link auf den betreffenden Quellcode. In importierten GIFs steckt kein bearbeitbarer Programmcode.

## Tests

Mit Node.js 22 im Projektordner, ohne zusätzliche Pakete und ohne BLE-Zugriff.

```sh
node --test tests/test-*.cjs tests/test-mail.mjs
```

## Mitarbeit und Lizenz

Du kannst den Code forken und in deiner eigenen Installation verändern. Für gemeinsame Verbesserungen bitte einen Pull Request öffnen. Dieser Quellcode veröffentlicht keine Änderungen automatisch in laufenden Installationen.

[MIT-Lizenz](LICENSE). Die Hinweise für das GIF-Modul stehen in [gif.js](dist/gif.js), die Protokollgrundlage von Charles Lennon ist in [CoolLEDUX-LICENSE.txt](dist/CoolLEDUX-LICENSE.txt) dokumentiert. Das Projekt ist unabhängig vom Hersteller.
