# Lichtpult mit KI gestalten

Öffne [Motiv hinzufügen](https://malodic.finnjona.chatgpt.site/#ki). Beschreibe im ersten Schritt die **Idee** und lege im zweiten den **Stil** fest. Im dritten Schritt enthält der **Prompt** deine Auswahl und alle Regeln für das gewünschte Format. Wähle **Prompt kopieren**, sende den Text in Gemini, ChatGPT oder Codex ab und kopiere den gesamten Antwortblock zurück in **Antwort einfügen**. Du kannst auch direkt einen der folgenden JSON-Blöcke ausprobieren.

| Dein Ziel | Auswahl | Ergebnis |
| --- | --- | --- |
| Ein Gruß oder ein bewegtes Bild | Motiv | [Text oder Pixelformel](KI.md) in deiner Sammlung |
| Eine Schleife mit eigenen Szenen und Übergängen | [Film](https://malodic.finnjona.chatgpt.site/#film) | Ein Motiv über neun Programmplätze, das nach der Übertragung ohne Handy läuft |
| Ein längerer Abend mit wechselnden Motiven und optionaler Uhrzeit | [Abendshow](https://malodic.finnjona.chatgpt.site/#abendshow) | Eine bearbeitbare Reihenfolge, die das verbundene Gerät steuert |

Mit **Prompt ansehen** prüfst du, welche Angaben du weitergibst. Die Vorschau verändert das Schild nicht. Speichere deinen Entwurf im gewünschten Browser. Erst das Senden ersetzt die Anzeige.

Zum Ausprobieren öffne [Film](https://malodic.finnjona.chatgpt.site/#film) und füge den Code aus „Lichtreise“ im nächsten Abschnitt oder aus [Lichtwechsel](examples/film32.json) ein. Bei 120 BPM ergeben 96 Schläge eine Schleife von 48 Sekunden. **Speicher prüfen** berechnet die Programme im Browser und zeigt die tatsächlich codierten Bilder und die Datenmenge. Erst **Film aufs Schild** prüft die verfügbaren Plätze und startet die Übertragung. Die Bildrate am Schild kann abweichen.

Der einzige mitgelieferte Film ist die [Premiere](https://malodic.finnjona.chatgpt.site/#premiere). Der Link stellt 120 BPM und 85 % Helligkeit ein. Um die Premiere nach einem eigenen Film wieder auf dem Schild zu sehen, sende sie erneut.

Der Prompt liefert dem gewählten Chat die Vorgaben zusammen mit der aktuellen Formatspezifikation. Er funktioniert auch ohne GitHub-Zugriff. Prüfe Zeit, Szenen und Farben vor dem Senden. Für neue Renderverfahren und Änderungen am Gerätetreiber nutze eine [eigene Projektkopie](WEITERENTWICKELN.md). Mit **Weitere Möglichkeiten → Idee als App-Erweiterung** erhältst du einen Entwicklungsauftrag mit den gewünschten Parametern. Die KI kann über die Importfelder weder Programmcode ausführen noch die Bluetooth-Verbindung steuern.

## Vorgaben für die KI

Gib genau ein gültiges JSON-Objekt in einem kopierbaren JSON-Codeblock aus. Nutze das gewählte Format, nur die angegebenen Felder und Zahlen ohne Anführungszeichen. Prüfe Motiv-IDs, Dauer und erlaubte Werte. Vermeide schnelles Blitzen. Liefere keine Kommentare, Erklärungen, Bilder, Skripte oder Bluetooth-Befehle.

## Einzelne Titel schnell austauschen

[Beispiel mit neun gleich langen Szenen](examples/titelwechsel37.json). Für eine neue Variante nur den Text in Szene fünf ändern. Mit neun gleich langen Szenen à acht oder 16 Schlägen beginnt jede Szene auf ihrem eigenen Programmplatz. Verwende am Ausgang der vorherigen Szene `"transition": "cut"`, damit die Änderung nicht in deren Überblendung auftaucht. Lass Tempo, Dauer und Helligkeit unverändert. Eine echte Überblendung kann auch das vorherige Programm verändern. Beim ersten Laden nach einer Änderung der Abschnittsgrenzen können mehr als die bearbeiteten Teile fällig werden.

Ein möglicher Auftrag für Gemini oder ChatGPT lautet „Verwende das beigefügte JSON. Ändere nur das Feld text in Szene fünf zu LENA & LUCA. Gib das vollständige JSON zurück.“ Die App prüft beim Senden, welche Programme das Panel noch kennt.

## Film für neun Programmplätze

**„Lichtreise“** beginnt mit goldenen Buchstaben. Ein eisblauer Ring zieht über das Display und öffnet den Blick auf das schimmernde Band. Am Ende erscheint der Name des DJs. Die Schleife dauert bei 120 BPM genau 48 Sekunden.

```json
{
  "format": "lichtpult-show-1",
  "name": "Lichtreise",
  "bpm": 120,
  "transition": "fade",
  "scenes": [
    {"motif": 36, "beats": 16},
    {
      "format": "lichtpult-1",
      "name": "Eisring",
      "beats": 32,
      "palette": ["#000000", "#131659", "#188DCD", "#7AECFF", "#FFFFFF"],
      "vars": {
        "p": "tau*t",
        "d": "hypot(x-2.65*sin(p),y-0.16*sin(2*p))-0.54-0.05*cos(3*p)"
      },
      "light": "0.66*exp(-85*d^2)+0.34*exp(-12*d^2)",
      "transition": "iris"
    },
    {"motif": 37, "beats": 32},
    {"text": "MALODIC", "colors": ["#FFF4D8", "#FFAA42"], "effect": "shine", "beats": 16}
  ]
}
```

- `format` ist `"lichtpult-show-1"`. Der Titel in `name` hat 1–32 Zeichen. `bpm` ist eine optionale Tempovorgabe als ganze Zahl von 96 bis 150. Die Dauer in Sekunden ist die Summe der Schläge mal 60 geteilt durch die BPM.
- `scenes` enthält **1 bis 9 Szenen** in Abspielreihenfolge. Jede Szene braucht `beats` mit einem der Werte `8, 16, 32, 48, 64, 96, 128, 144`. Insgesamt sind **höchstens 144 Schläge** erlaubt. Du kannst Motive wiederholen. Der gesamte JSON-Entwurf darf höchstens 24.000 Zeichen lang sein.
- `transition` ist optional. Wähle `fade` für weiches Überblenden (Standard), `wipe` für eine Lichtkante, `iris` für eine Irisblende oder `cut` für einen direkten Schnitt. Ein Wert in einer Szene überschreibt den Standard für ihren Übergang zur nächsten Szene. Blenden liegen innerhalb der letzten zwei Schläge. Die letzte Szene führt zurück zum Anfang.

**Pro Szene genau eine der folgenden Formen verwenden.**

| Art | Felder zusätzlich zu `beats` und dem optionalen `transition` |
| --- | --- |
| Katalog | `motif` ist eine ganze Zahl aus der Liste unten. |
| Schriftzug | `text` mit 1–40 Zeichen gemäß [Textregeln](KI.md), `colors` mit genau zwei hellen Farben im Format `#RRGGBB` und `effect` mit `shine`, `stars`, `wave` oder `laser`. Optional ist `speed` als ganze Zahl von 60 bis 150 (Standard 100). Die Szene erhält ihre Dauer über `beats`. |
| Eigene Animation | `format` ist `"lichtpult-1"`. Nutze `name`, `palette`, optional `vars` und `light` gemäß [Formelregeln](KI.md). Die Zeit `t` läuft in jeder Szene von 0 bis knapp unter 1. Gestalte die Bewegung periodisch mit `tau*t`. |

**Eine einzige lange Einstellung** kann alle neun Plätze nutzen. Lichtpult teilt die Zeitachse automatisch auf. Die Anzahl der Szenen ist unabhängig von der Anzahl der Programmplätze. Verschachtelte Filme und eigene Felder für die Speicheraufteilung sind unzulässig.

```json
{"format":"lichtpult-show-1","name":"Seide in Zeitlupe","bpm":120,"scenes":[{"motif":37,"beats":96}]}
```

Unter **Schnitt bearbeiten** kannst du die Szenen umstellen, kürzen und Übergänge ändern. Tippe auf die BPM-Zahl der Vorschau, um das Tempo anzupassen. Wähle **Speicher prüfen** und dann **Film speichern**. Zum Übertragen tippe unter **Motive** auf **Film aufs Schild**. Warte auf die Bestätigungen und teste eine ganze Runde nach dem erneuten Anschließen. [So verteilt Lichtpult die Bilder auf den Speicher.](FILME.md)

## Abendshow mit verbundenem Gerät

**„Hochzeitsnacht“** verbindet Empfang, Ringe, ersten Tanz und Tanzfläche. Etwa alle zwei Minuten wechselt das Motiv. Ungefähr alle 15 Minuten erscheint die Uhrzeit.

```json
{
  "format": "lichtpult-live-1",
  "name": "Hochzeitsnacht",
  "picks": [0, 14, 31, 37, 22, 18, 17, 35],
  "seconds": 120,
  "clock": 15
}
```

- Verwende genau die fünf gezeigten Felder. Wähle in `name` einen eigenen Titel mit 1–32 Zeichen.
- `picks` enthält **2 bis 38 verschiedene** ganze Zahlen aus der Liste unten. Die Show wiederholt die Reihenfolge. Eigene lokale Motive kannst du nach dem Import im Editor ergänzen.
- `seconds` ist die gewünschte Zeit pro Motiv in Sekunden. Erlaubt sind `15, 30, 60, 120, 180, 300`. Lichtpult lässt ganze Schleifen auslaufen, daher kann der Wechselzeitpunkt abweichen.
- `clock` ist das Uhrintervall in Minuten. Erlaubt sind `0, 5, 10, 15, 30`. Die `0` schaltet die Uhr aus.

Die Antwort öffnet die Show-Konfiguration. Prüfe die Reihenfolge, wähle **Show speichern** und später **Show starten**. Halte Lichtpult geöffnet und das verbundene Gerät wach.

## Öffentliche Motiv-IDs

In `motif` und `picks` stehen die Zahlen. Die Namen helfen bei der Auswahl.

| ID | Motiv | ID | Motiv |
| ---: | --- | ---: | --- |
| 0 | Aurum | 19 | Fluchtpunkt |
| 1 | Transit | 20 | Warp |
| 2 | Gezeiten | 21 | Warp · NCC-1701 |
| 3 | Gewölbe | 22 | Spiegelkugel |
| 4 | Acetat | 23 | Groove Crew |
| 5 | Nachbeben | 24 | Subwoofer |
| 6 | Hartmetall | 25 | Panther |
| 7 | Laserfächer | 26 | Adventsexpress |
| 8 | Ultraviolett | 27 | Sternenschlitten |
| 9 | Iris | 28 | Wunschbaum |
| 10 | Plasmaflügel | 29 | Winterfuchs |
| 11 | Singularität | 30 | Kaminfeuer |
| 12 | Kathedrale | 31 | Erster Tanz |
| 13 | Flüssigsilber | 32 | Premiere |
| 14 | Trauringe | 33 | Zugabe |
| 15 | Rosenherz | 34 | Fanfare |
| 16 | Auf euch | 35 | Platin |
| 17 | Lichtknoten | 36 | Goldschnitt |
| 18 | Doppelvinyl | 37 | Seidenlicht |

Der Editor prüft die JSON-Daten und berechnet die Bilder lokal. Für neue Funktionen oder Änderungen an der 3D-Berechnung arbeite in einer [eigenen Projektkopie](WEITERENTWICKELN.md).
