# Einen Film für mehrere Programmplätze gestalten

Für ein kurzes Einzelmotiv öffne [Motiv hinzufügen](https://malodic.finnjona.chatgpt.site/#ki). Für einen eigenen [Film](https://malodic.finnjona.chatgpt.site/#film) legst du in den Schritten **Idee**, **Stil** und **Prompt** eine Schleife mit bis zu neun Szenen an. Eine [Live-Abendshow](https://malodic.finnjona.chatgpt.site/#abendshow) kann stattdessen bei laufender Verbindung Motive wechseln und die Uhrzeit einblenden. [Formate, Motivnummern und Beispiele](KI-SHOWS.md)

Die [Premiere](https://malodic.finnjona.chatgpt.site/#premiere) ist der einzige mitgelieferte Film. Die getestete Fassung verwendet `master30(32, .85, 120)`. Sie läuft bei 120 BPM und 85 % Helligkeit über neun Programmplätze. Die 1.440 Bilder ergeben 72 Sekunden pro Runde. Für die vollständige erste Übertragung solltest du [mehr als fünf Sekunden einplanen](TECHNIK.md#messung-am-coolledux-mit-neun-programmplätzen).

Zeichne den Film auf **einer durchgehenden Zeitachse**. [Lichtpult](dist/cinema30.js) teilt ihn für das Schild in bis zu neun eigenständige GIF-Programme. Damit kann eine Bewegung auf einem Platz beginnen und auf dem nächsten weiterlaufen. Die ganze Folge lässt sich nach dem Speichern ohne offene App abspielen, sofern das Panel die Folge beim Neustart wieder lädt.

Für ein persönliches Motiv ohne Programmierung nutze den [KI-Editor](KI.md). Eine eigene Abfolge aus vorhandenen Motiven kannst du in der Abendshow zusammenstellen. Der folgende Weg ist für einen eigenen Film im [Fork des Projekts](CONTRIBUTING.md) gedacht.

## Die Zeitachse planen

Bei 120 BPM dauern 64 Schläge 32 Sekunden. Mit 20 Bildern pro Sekunde ergeben sich 640 Abtastpunkte. Neun Plätze tragen dann jeweils rund 71 Bilder. Für einen kürzeren Film kannst du weniger Plätze wählen. Mehr Plätze helfen vor allem, wenn die Bilder detailreich sind oder der Film länger werden soll.

| Einstellung | Bedeutung |
| --- | --- |
| `draw(t)` | Liefert ein neues RGB-Bild mit 64 × 16 Pixeln. `t` läuft über den ganzen Film von 0 bis knapp unter 1. |
| `beats`, `bpm` | Länge in Schlägen und Tempo. Die Sollzeit in Sekunden ist `beats * 60 / bpm`. Standardtempo ist 120 BPM. |
| `slots` | 1 bis 9 Programme. Der Compiler verwendet ohne Angabe 9. Prüfe vor dem Senden, wie viele das verbundene Schild unterstützt. |
| `fps` | Gewünschte Abtastrate. Mit 20 beginnen und die dekodierte Vorschau prüfen. |
| `power` | Helligkeitsfaktor von 0 bis 1. Standard ist 0,85. Den Faktor wendet der Compiler einmal an. |
| `name`, `pick` | Titel und optional die stabile Motiv-ID des Katalogs. |

Plane wichtige Bewegungen in Schlägen mit `b = beats * t`. Ein Plattenteller dreht sich zum Beispiel bis Schlag 24, eine Lichtkante führt zwischen Schlag 22 und 26 in den nächsten Abschnitt. Beide Bilder bewegen sich während des Übergangs weiter. Halte die erste und letzte Pose der Schleife in Position, Bewegungsrichtung und Helligkeit passend. Am Anfang jedes Programmplatzes läuft die Zeit einfach weiter.

## Ein Motiv über den ganzen Speicher

Für eine durchgehende Einstellung genügt ein Motiv mit `continuous: true`, `beats: 64` und einer einzelnen Funktion `draw(t)`. So sind [Goldschnitt](dist/foil30.js) und [Seidenlicht](dist/silk30.js) im [Katalog](dist/set.js) registriert. Im Editor für einen [eigenen Film](https://malodic.finnjona.chatgpt.site/#film) kannst du eines der beiden Motive als einzige Szene mit 64 Schlägen anlegen. Direkt unter „Motive“ erhältst du die kompakte Fassung. Im Film ergeben sich bei 120 BPM neun Teile über 32 Sekunden. Die neun Teile folgen dem gleichen Takt von 40 ms pro Bild. Ein Teil enthält 88, die übrigen acht je 89 Bilder. Der letzte Schritt der Schleife führt ohne doppeltes Endbild zum ersten zurück.

Die physischen 64 × 16 LEDs bleiben gleich. Für Goldschnitt werden mehrere Punkte pro LED abgetastet. Seidenlicht rendert eine räumliche Oberfläche mit Tiefenpuffer auf einem dreimal so feinen Raster in beiden Richtungen. Aus neun Abtastpunkten entsteht jeweils eine LED-Farbe. Der zusätzliche Speicher hilft, die fein abgestuften Bewegungen länger zu erhalten.

## Beispiel im eigenen Projekt

Speichere den folgenden Code im Fork als `dist/prisma30.js`. Die beiden Lichtkanten bewegen sich vor einem dunklen Hintergrund. Die Funktion zeichnet immer dasselbe Bild für denselben Zeitpunkt, auch wenn sie in anderer Reihenfolge aufgerufen wird.

```js
const prisma30 = {
  name: 'Prisma',
  beats: 64,
  poster: 0.18,
  source: 'prisma30',
  draw(t) {
    const rgb = new Uint8ClampedArray(3072)
    const phase = 2 * Math.PI * t
    const centre = 31.5 + 21 * Math.sin(phase)
    const tilt = 0.8 * Math.cos(2 * phase)
    let i = 0
    while (i < 1024) {
      const x = i % 64
      const y = Math.floor(i / 64)
      const u = x - centre + (y - 7.5) * tilt
      const a = Math.exp(-0.15 * (u - 3) ** 2)
      const b = Math.exp(-0.42 * (u + 3) ** 2)
      rgb[3 * i]     = 255 * a + 28 * b
      rgb[3 * i + 1] = 192 * a + 155 * b
      rgb[3 * i + 2] = 86 * a + 255 * b
      i++
    }
    return rgb
  }
}
```

Der erste Pixel oben links beginnt bei Index 0. Für jeden Punkt folgen Rot, Grün und Blau ab `3 * (64 * y + x)`. Jedes Bild enthält alle 1.024 Pixel. Der nächste Teil braucht den Bildspeicher des vorherigen Teils nicht.

## Den Film ohne Bluetooth testen

Führe das Beispiel mit Node.js 22 im Projektordner aus. Es zeigt für jeden Platz die geplante Bildzahl, Länge, Palette und Programmgröße. Es nimmt keine Verbindung zum Panel auf.

```sh
cat dist/gif.js dist/native.js dist/codec21.js dist/cinema30.js dist/prisma30.js - <<'JS' | node
const assert = require('node:assert/strict')
const clips = compileCinema30({...prisma30, slots: 9, bpm: 120, fps: 20})
assert.equal(clips.length, 9)
assert.equal(clips.reduce((ms, c) => ms + c.data.duration, 0), 32000)
assert.deepEqual(prisma30.draw(0), prisma30.draw(1))
console.table(clips.map(({data, d}, i) => {
  const gif = new GifReader(data.gif)
  assert.equal(gif.numFrames(), d.length)
  assert(d.length <= 240 && d.every(ms => ms >= 10 && ms % 10 === 0))
  assert(data.bytes.length <= 80000 && !data.delta)
  return {Platz: i + 1, Bilder: d.length, ms: data.duration,
    Farben: data.colors, Byte: data.bytes.length}
}))
JS
```

Für die automatisierten Tests genügen `node --test tests/test-cinema30.cjs tests/test-sequence.cjs`. Der erste Test prüft Bilder und Timing mit dem echten Encoder und GIF-Leser. Der zweite simuliert die Übertragung einschließlich gespeicherter Programme und Verbindungsabbrüche.

## Einen Film in den Katalog übernehmen

1. Lade das Skript in [index.html](dist/index.html) vor `set.js`. Ergänze `prisma30` am Ende des Arrays `motifs` in [set.js](dist/set.js). Der Index ist die neue ID. Bestehende IDs bleiben für gespeicherte Shows erhalten.
2. Füge die neue ID in [app.js](dist/app.js) einer passenden Gruppe hinzu. Die Funktion `selectedClip34` bestimmt, welche Fassung der Eintrag öffnet. Ein normales Motiv nutzt `compact34`. Wenn dein neuer Eintrag einen ganzen Film öffnen soll, ergänze dort eine Abfrage für seine ID und gib `preview30(master30(id, power, bpm))` zurück.
3. Definiere die Kapitel für den langen Schnitt in [cuts30.js](dist/cuts30.js). Jedes Paar enthält eine Motiv-ID oder ein Objekt mit `draw(t)` und die Dauer in Schlägen. Die letzte Szene geht wieder in die erste über.

Für eine Folge aus Prisma, Aurum und der Schallplatte kannst du nach der Definition von `features30` diese Zeile ergänzen.

```js
features30.set(motifs.indexOf(prisma30), [[prisma30, 32], [0, 16], [4, 16]])
```

Dieser Schnitt dauert 64 Schläge. `master30` nutzt für die kuratierten Filme neun Plätze und setzt selbst die Zielbildrate. Der Compiler berücksichtigt die tatsächlich übergebenen Werte. Beim [MALODIC-Film](dist/opus30.js) liegen aufwendige Überblendungen direkt in der Zeichenfunktion. So können Licht und Kamerabewegung unabhängig von den Platzgrenzen durchlaufen.

## Bildqualität und Speicher

- Der Compiler teilt die Dauer gleichmäßig auf. Er rundet die gemeinsamen Zeitgrenzen auf GIF-Schritte von 10 ms. Die Gesamtlänge bleibt über alle Teile auf einen solchen Schritt genau.
- Pro Programm plant der Compiler höchstens **240 Vollbilder und 80.000 Byte** ein. Die 36 Byte der Programmverpackung sind darin enthalten. Das sind Grenzen der Software. Die gemeldete Zahl der Programmplätze gibt keine Auskunft über freie Byte.
- Identische Nachbarbilder innerhalb eines Teils werden bei gleicher Gesamtdauer zusammengefasst. Ein ruhiges Standbild profitiert von längerer Anzeigezeit. Bei schneller Bewegung helfen zusätzliche unterschiedliche Bilder.
- Der [Encoder](dist/codec21.js) wählt je Teil eine gemeinsame Palette mit bis zu 256 Einträgen. Bei starken Farbverlusten prüft der Compiler eine Fassung mit weniger Bildern. Reduziere bei sichtbaren Farbstufen zuerst das Rauschen und prüfe Schatten und Schrift an den Übergängen.
- `compileCinema30(options)` liefert alle Clips. Der Generator `cinemaParts30(options)` liefert sie einzeln, damit die Oberfläche dazwischen reagieren kann. Bereite alle Teile vor, bevor du den ersten überträgst. Prüfe die dekodierten Bilder mit `previewFrames(clip)` und auch den Übergang vom letzten zum ersten Bild.

**Die Bildrate im GIF ist ein Sollwert.** Der Decoder im Panel und die Zeit für den Programmwechsel beeinflussen den sichtbaren Ablauf. Ein gespeicherter Film folgt späteren Tempoänderungen des DJ-Pults nicht automatisch.

## Am Schild prüfen

1. Prüfe das Zielgerät und die gemeldete Zahl der Plätze. Eine neue Folge ersetzt die laufende Anzeige. Für ein einzelnes Programm gibt es `panel.send(clip)`, für zwei bis neun Programme `panel.sendSequence(clips)`.
2. Warte auf die Bestätigung aller Plätze. Bei `02 00` fordert das Schild Bilddaten ab Block null an. Der [Transport](dist/panel.js) wartet für jeden Block auf die passende Bestätigung. Bei `02 01` erkennt das Schild das Programm als gespeichert und die App überspringt dessen Bilddaten. Ein anderer Helligkeitswert oder ein anderes Tempo kann eine neue Übertragung erfordern.
3. Trenne Bluetooth, ziehe das Stromkabel kurz ab und stecke es wieder ein. Beobachte mindestens einen kompletten Durchlauf einschließlich des Rücksprungs zum Anfang. Achte auf fehlende Szenen, Pausen und die Lesbarkeit aus einiger Entfernung.
4. Bei einem Abbruch die vollständige Folge erneut senden. Vergleiche unter „Letzte Übertragung“ die Bestätigungen je Platz. Weitere Messwerte stehen in der [Technikübersicht](TECHNIK.md).

## Vorlage für Gemini oder ChatGPT

> Ich entwickle in meinem eigenen Fork von Lichtpult. Lies FILME.md, dist/cinema30.js und dist/opus30.js. Entwirf für [meine Idee] einen Film mit 64 Schlägen bei 120 BPM. Liefere ein eigenständiges JavaScript-Modul mit Name, beats, poster, source und draw(t). Zeichne bei jedem Aufruf ein vollständiges Uint8ClampedArray mit 3.072 RGB-Werten für 64 × 16 Pixel. Nutze eine durchgehende Zeitachse, ruhige Übergänge und einen nahtlosen Rücksprung zum Anfang. Verwende keine Uhr, externen Dienste, Zufallswerte pro Bild oder Bluetooth-Aufrufe. Gib mir dazu einen lokalen Test mit compileCinema30 für neun Plätze, der Zeit, Bildzahl, Vollbilder und Programmgröße je Teil prüft. Lass bestehende Motiv-IDs unverändert.

Prüfe fremden Code vor dem Ausführen und übernimm nur vertrauenswürdige Änderungen in den Fork. Das Motivfeld der App erwartet das [JSON-Format](KI.md). JavaScript gehört in die geprüfte Projektkopie.
