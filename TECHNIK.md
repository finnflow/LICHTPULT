# Lichtpult entwickeln für 64 × 16 LEDs

Der [Standard für neue Filme](FILME.md) verwendet eine durchgehende Zeitachse und bis zu neun Programmplätze. Ein gespeicherter Film kann allein am Strom laufen. Eine einzelne Uhr kann das Schild selbst anzeigen. Für die automatischen Wechsel der Abendshow bleibt die App verbunden.

Eine kurze Animation nutzt im Normalfall ein einziges Programm. Die [Original-Premiere](https://malodic.finnjona.chatgpt.site/#premiere) verwendet weiterhin `master30(32, .85, 120)`. Die [Reiseszenen](https://malodic.finnjona.chatgpt.site/#gipfel) und ein [eigener Film](https://malodic.finnjona.chatgpt.site/#film) können ebenfalls alle neun Plätze nutzen. [Einzelmotiv gestalten](https://malodic.finnjona.chatgpt.site/#ki) · [KI-Formate](KI-SHOWS.md)

## Geschenkfilme und Standby

Die sechs Programme im [Generator](film42/README.md) nutzen 46 Kapitel. Vier davon sind in zwei Filmen identisch. Die App speichert die Bilddaten dieser Kapitel jeweils einmal. Vor dem Senden prüft sie Maße, Bildanzahl, Verzögerungen und das 80.000-Byte-Limit je Programm. Beim getesteten CoolLEDUX meldete das Statusprofil neun Plätze und 4.096 Byte pro Block. Die Anzahl der Plätze beschreibt die aktive Folge. Welche früheren Programme noch abrufbar sind, erkennt die App an den einzelnen Antworten beim Senden.

Beim letzten Austausch des dritten Opening-Kapitels akzeptierte das Testgerät acht der neun Programme direkt. Die bestätigte Folge umfasste 536.477 Byte Programmdaten. Mit dem neuen Übergang und Protokollaufwand wurden 83.450 Byte in 344 Schreibvorgängen übertragen. Nach 2,655 Sekunden war die Folge bestätigt. Die Datenphase dauerte 2,312 Sekunden, entsprechend 36,1 kB/s. Dieser Wert gilt für den getesteten Mac und genau diesen Transfer.

Die Zeitbasis von Techno hat zwölf Bilder pro Viertelnote. Für Bildgrenze *i* ab Beginn der gewählten Folge ergibt sich die Zeit in Hundertstelsekunden als `round(500 × i / BPM)`. Die Differenz zweier Grenzen ist die GIF-Bildzeit. Das begrenzt den Rundungsfehler der Zeitachse auf 5 ms. Die tatsächliche Anzeigezeit hängt außerdem vom Gerät ab. Bei 128 BPM dauern 1.728 Bilder 67,5 Sekunden, der Drop beginnt mit Bild 1.152 ab Null. Der andere Film „Opening“ nutzt 1.800 Bilder mit je 40 ms und hat seinen Einschlag bei 56 s.

Bei zwei Kameramessungen pro Film lag die Wiederkehr der damaligen Opening-Fassung bei 72,00 bis 72,01 s und die der Techno-Fassung bei 67,49 s. Die Kamera lieferte etwa zwölf Bilder pro Sekunde. Die Messung kann einzelne ausgelassene Frames oder sehr kurze Ruckler übersehen. Danach änderten sich die Kapitel des Openings, der Übergang zur Wanderung und der Warp im Techno-Drop. Für diese letzten Änderungen liegt keine neue optische Messung vor.

### Anzeige schalten

Für das bestätigte 21-Byte-Profil mit neun Programmplätzen und 4.096 Byte pro Block zeigt die App den Schalter nur bei einem bekannten Statuswert an. Sie schreibt `05 00` für Standby oder `05 01` zum Einschalten. Das Testgerät hat beim Ausschalten keine verwertbare Einzelbestätigung geliefert. Nach erneutem Verbinden meldete es im Status `1F` an Index 1 den Wert 0. Die aktuelle App wartet nach dem Schreiben 120 ms und prüft diesen Status mit einer neuen Anfrage. Bei fehlender Bestätigung lässt sich der Zustand über erneutes Verbinden abfragen. Die App schaltet beim Verbinden kein Licht an. Die geänderte Abfragelogik ist mit simulierten Antworten getestet.

Ein schwarzes Bild über **Anzeige leeren** ersetzt hingegen die aktive Folge. Zum vorübergehenden Ausschalten eignet sich **Anzeige ausschalten**.

## Ein Motiv entwerfen

1. **Zeichne für 16 Zeilen.** Ein Bild hat 1.024 Pixel. Lege für jedes Bild ein neues `Uint8ClampedArray(3072)` an. Der Index der roten Komponente ist `3 * (64 * y + x)`, Grün und Blau folgen. Oben links ist `(0, 0)`. Halte den Hintergrund schwarz und lass um eine Silhouette oder Schrift einen dunklen Rand.
2. **Plane den Übergang am Ende zuerst.** Nutze `t = i / n` für die Bilder `i = 0 … n − 1`. Ein umlaufendes Objekt mit Winkel `2 * Math.PI * t` steht bei `t = 1` wieder am Start. Lass dieses doppelte Bild weg. Auch die Geschwindigkeit sollte am Schnitt gleich bleiben.
3. **Bewege feste Formen.** Zufallspunkte einmal beim Start erzeugen, dann entlang berechenbarer Bahnen bewegen. Neue Zufallswerte pro Bild erzeugen Flimmern und kosten Speicher. [Warp](dist/beats.js) führt mehrere Sterngruppen pro Schleife ganzzahlig oft durch das Sichtfeld. Je näher ein Stern kommt, desto länger wird seine Spur.
4. **Zeichne Licht in Abstufungen.** Bei schrägen Linien bestimmt der Abstand eines Pixels zur Linie dessen Helligkeit. Im Überlappungsbereich hält ein Maximum die Spuren oft besser getrennt als eine Summe. [Lichtknoten](dist/beats.js) zeichnet auf 128 × 32 Punkten mit Tiefentest und fasst dann 2 × 2 Punkte zusammen. [Schrift mit Effekten](dist/gemini-effects.js) schützt die Buchstaben mit einer Maske.
5. **Prüfe das dekodierte GIF.** [`previewFrames`](dist/set.js) liest genau die GIF-Daten, die in das Programm kommen. Die laufende Filmvorschau zeichnet direkt aus der Zeitachse. Für eine Prüfung der tatsächlichen Farbverluste dekodiere jedes Teilprogramm mit dieser Funktion. Helligkeit, Streuung und Wiedergabetempo am echten Schild können abweichen.

### Timing und Speicher

| Variante | Bilder | Dauer | Mittlere Bildzeit |
| --- | ---: | ---: | ---: |
| Kompakt, 8 Schläge bei 120 BPM | 80 | 4 s | 50 ms |
| Kompakt, 8 Schläge bei 150 BPM | 80 | 3,2 s | 40 ms |
| Kompakt, Warp · NCC-1701 bei 120 BPM | 80 | 6 s | 75 ms, variabel |
| Einzelmotiv, 16 Schläge bei 120 BPM | bis 96 | 8 s | ab 83,3 ms im Mittel |
| Einzelmotiv, 32 Schläge bei 120 BPM | bis 192, bei hoher Bilddichte 96 | 16 s | ab 83,3 ms im Mittel |
| Premiere, neun Programme bei 120 BPM und 85 % | 1.440 | 72 s | 50 ms |

[`compact34`](dist/compact34.js) verteilt die Bewegung eines einzelnen gezeichneten Motivs auf 80, 96 oder 192 Zeitpunkte, abhängig von der Länge. Bei einer gleichmäßig abgetasteten Bewegung werden unmittelbar identische Bilder zu einem längeren Bild zusammengefasst. Für die Farbreduktion vergleicht der Encoder die rekonstruierten Bilder mit den Originalen und kann das Farbbudget erhöhen. Bei einem zu großen oder farblich ungenauen langen Motiv kann er die Abtastung von 192 auf 96 Zeitpunkte reduzieren, ohne die Loopdauer zu ändern. Das GIF enthält weiterhin vollständige 64 × 16-Bilder. Ein gespeicherter Filmschnitt wird gesondert berechnet.

Die Schleifenzeit in Millisekunden ist `Schläge × 60000 / BPM`. Der Encoder rundet die Zeitpunkte auf volle GIF-Ticks von 10 ms und bildet die Differenz benachbarter Zeitpunkte. Bei 83,3 ms im Mittel wechseln so 80 und 90 ms. Das verhindert aufsummierte Rundungsfehler innerhalb einer Schleife. BPM ist ein Solltempo. Das Panel erhält weder ein Audiosignal noch eine gemeinsame Zeitbasis mit dem DJ-Pult.

**Lichtpult begrenzt jedes einzelne Programm einschließlich Verpackung auf 80.000 Byte.** Die [Verpackung](dist/native.js) mit dem [GIF-Inhalt](dist/codec21.js) belegt 36 Byte zusätzlich zum GIF. Damit bleiben höchstens 79.964 Byte für die GIF-Datei. Dies ist ein Softwarebudget. Die tatsächliche Kapazität und mögliche zusätzliche Bildgrenzen hängen vom Gerät ab. Mit der Kurzfassung beginnen.

- Der Renderer verarbeitet 8 Bit pro RGB-Kanal. [`movieGif`](dist/codec21.js) nutzt eine gemeinsame Palette mit bis zu 256 Einträgen inklusive Schwarz. Passen alle Farben und die Dateigröße ins Budget, bleibt jede Farbe im GIF exakt erhalten. Die physische Farbtiefe des Panels lässt sich daraus nicht ableiten.
- Bei Platzmangel bildet der Encoder Farbgruppen und verkleinert die Palette schrittweise. Schwarz bleibt separat. Der übliche Pfad über `encode26` sendet vollständige Bilder mit `crop: false`. Bei zu großen Motiven zuerst Rauschen und feine Verläufe reduzieren, dann die Bildzahl prüfen.
- [Importierte GIFs](dist/custom.js) werden auf die Matrix eingepasst. [`fitTimeline`](dist/native.js) fasst ähnliche Nachbarbilder auf höchstens 80 Bilder zusammen und überträgt deren Dauer auf das verbleibende Bild. Die 16 Stufen von [`uxLevel`](dist/ux.js) dienen hier dem Ähnlichkeitsvergleich. Sie beschränken die Palette des gesendeten GIFs nicht.

## Reproduzierbarer Test ohne Bluetooth

Im Projektordner mit Node.js und einer POSIX-Shell ausführen. Das Beispiel prüft den Warp-Effekt bei 85 % und 120 BPM bis hin zu den geplanten Bluetooth-Schreibvorgängen. Es öffnet keine Verbindung und schreibt keine Dateien.

```sh
cd dist
cat gif.js ux.js native.js codec21.js beats.js - <<'JS' | node
const assert = require('node:assert/strict')
const frames = Array.from({length: 80}, (_, i) =>
  warp26(i / 80).map(v => Math.round(v * 0.85)))
assert.deepEqual(warp26(0), warp26(1))
const out = movieGif(frames, frames.map(() => 50), 80000, {crop: false})
const g = new GifReader(out.gif)
assert.deepEqual([g.width, g.height, g.numFrames()], [64, 16, 80])
assert.equal(out.duration, 4000)
assert.equal(out.bytes.length, out.gif.length + 36)
const rgba = new Uint8ClampedArray(4096)
const poses = new Set()
for (let i = 0; i < g.numFrames(); i++) {
  g.decodeAndBlitFrameRGBA(i, rgba)
  poses.add(Buffer.from(rgba).toString('base64'))
}
console.log({unique: poses.size, gif: out.gif.length, program: out.bytes.length,
  colors: out.colors, lossy: out.lossy})
for (const width of [180, 244]) {
  const blocks = uxWrap(out.bytes, 1024, true, 0, width).slice(1)
  const writes = blocks.reduce((n, b) => n + Math.ceil(b.length / width), 0)
  console.log({width, blocks: blocks.length, writes})
}
JS
```

Diese Fassung von Warp ergibt 80 unterschiedliche Bilder, 94 Farben, 60.165 Byte GIF und 60.201 Byte Programm. Für beide Breiten entstehen 66 Datenblöcke. Der Test zählt 402 Schreibvorgänge bei 180 Byte und 328 bei 244 Byte, jeweils ohne Startpaket. Diese Zahlen sind ein Vergleichswert für die Kodierung. Änderungen am Motiv oder am Encoder können sie verändern.

## Vom Programm zum Schild

[Transport](dist/panel.js) und [Paketformat](dist/ux.js) sind getrennt. Für neue Motive genügt es, die Bildfolge zu ändern.

1. **Verbindung.** Der Browser braucht einen sicheren Kontext sowie Web Bluetooth. Als Ausgangspunkt eignen sich Chrome auf Mac oder Android und Bluefy auf dem iPhone. Der erste Klick öffnet die Geräteauswahl. Lichtpult abonniert Benachrichtigungen auf `FFF1` im Dienst `FFF0`, meldet sich mit `0D` an und fragt optional mit `1F` Geräteinformationen ab. Bei einer offenen Sitzung bleibt die Anmeldung bestehen.
2. **Vorbereitung.** `uxPrepare` berechnet die Prüfsumme über das vollständige Programm. Erst wenn das Schild Daten anfordert, komprimiert `packUX` das Programm mit LZSS. Die Kompression berücksichtigt die Maskierung reservierter Bytes. Bei einem bereits dichten GIF kann sie trotzdem mehr Daten erzeugen. Das Programmbudget wird vorher geprüft. Bei einer Wiederholung verwendet Lichtpult die komprimierten Daten erneut.
3. **Blockgröße.** Die App verwendet im gebündelten Betrieb standardmäßig Blöcke mit bis zu 1.024 Byte. Am Mac sind es beim unten beschriebenen Geräteprofil bis zu 4.096 Byte. Jeder Block wird nach Prüfsumme und Maskierung auf Schreibvorgänge verteilt. Ein benanntes CoolLEDUX kann auch ohne Geräteauskunft mit 180 Byte pro Schreibvorgang starten. Das erkannte Mac-Profil beginnt mit 244 Byte.
4. **Anpassung.** Für 1.024 und 4.096 Byte prüft die App bei minimaler Blockzahl, welcher feste Zuschnitt die wenigsten Schreibvorgänge erfordert. Nur im 1.024-Byte-Profil gilt zusätzlich folgende Anpassung. Nach einer erfolgreichen Übertragung mit mindestens fünf Blöcken und 15 nicht abschließenden Schreibvorgängen schätzt sie deren Zeitaufwand im Verhältnis zum Warten auf die Blockbestätigungen. Bei ausreichender Zeitauflösung kann das nächste Motiv in derselben Verbindung bis zu 14 % mehr Blöcke nutzen, wenn dadurch rechnerisch mindestens 2 % Zeit gespart werden. Die App verwendet pro Übertragung eine feste Blockgröße, der letzte Block darf kürzer sein. Der Inhalt bleibt unverändert.
5. **Bestätigung.** Auch beim GATT-Schreiben ohne Antwort wartet Lichtpult auf die Bestätigung jedes vollständigen Blocks über Benachrichtigungen. Eine doppelte Erfolgsmeldung für einen früheren Block wird ignoriert. Für den aktuellen Block ist seine eigene Bestätigung erforderlich. Es ist immer höchstens ein Block offen. Bei einer Folge wartet das bestätigte Mac-Profil nach mindestens acht gebündelten Blöcken mit 244 Byte Schreibbreite 50 ms bis zum nächsten Programm. Bei kürzeren Programmen, im Wiederholungsversuch und auf anderen Profilen bleiben es 250 ms nach neuen Daten. Das begrenzt das Risiko, dass eine späte doppelte Bestätigung eines Einblockprogramms zum ersten Block des nächsten Programms passt. Bei bestätigten Speichertreffern innerhalb einer Liste entfällt die Zusatzpause auf dem getesteten 4.096-Byte-Mac-Profil im ersten Versuch. Sonst bleiben es 50 ms, auch am Listenende. Vor dem nächsten eigenständigen Auftrag zählen die zwei Sekunden Übernahmezeit ab der letzten Bestätigung neuer Bilddaten. Ein späterer Speichertreffer startet diese Frist nicht erneut.
6. **Erholung.** Bei Funkabbruch löst die App offene Schreibvorgänge lokal auf. Nach 45 Sekunden ohne Antwort prüft sie vor dem nächsten Senden eine bisher auskunftsfähige Verbindung mit `1F`. Ein vorübergehender Schreibfehler bei bestehender Verbindung führt zunächst zu einer neuen Verbindung mit kleineren Fragmenten von 180 bzw. 128 Byte. Erst bei zwei aufeinanderfolgenden Fehlern in der Datenphase folgt ein dritter Versuch mit Einzelpaketen. Eine erfolgreiche Reduktion von 244 auf 180 Byte merkt sich Lichtpult für künftige Verbindungen maximal einen Tag je Gerät. Berechtigungsfehler und negative Bestätigungen führen zum Abbruch. Die Abendshow trennt die Zeit bis zur Wiederverbindung von der Laufzeit des Motivs. Sie wählt im Hintergrund nie ein anderes Gerät aus.

| Antwort in Hex | Bedeutung in dieser Implementierung |
| --- | --- |
| `02 00` oder `02 03` | Daten ab Block null senden. |
| `02 01` | Als bereits gespeichert behandelt. Keine Datenblöcke senden. Sichtprüfung am Panel vornehmen. |
| `03 00 00 20 00` | Erfolgreiche Antwort für Slot 0 und Block 32, also den 33. Block. Der Empfänger prüft die Nummer gegen das ausstehende Paket. |

### Mehrere Programme und der schnelle zweite Upload

Der 21 Byte lange Gerätestatus enthält bei diesem Profil in Byte 8 (ab null) die gemeldete Höchstzahl der Programme. Eine fehlende oder unplausible Auskunft sperrt den Mehrfachversand. Lichtpult begrenzt eine Folge auf neun Plätze und prüft vor dem ersten Start das Größenbudget jedes Programms. Die Zahl der Plätze ist keine Angabe in Byte.

**Vorberechnung im Browser.** Bei der originalen Premiere kann [`preload34`](dist/preload34.js) die neun GIF-Programme in freien Rechenzeiten vorbereiten. Der Browser behält die berechneten Teile im Arbeitsspeicher der Seite und kann sie beim Senden weiterverwenden. Fehlt diese Browserfunktion oder startet der Upload früher, berechnet Lichtpult noch fehlende Teile beim Senden. Das spart Rechenzeit vor der Übertragung, ändert aber weder die Programmdaten noch die Anzahl der vom Panel angeforderten Blöcke. Der Bericht zur Bluetooth-Übertragung enthält die vorherige Filmvorbereitung nicht.

**Wiedererkennung im Schild.** Der Start enthält nach Befehl, Prüfsumme und Programmlänge den nullbasierten Platz, die Zahl der Programme und eine Wiederholung. Die Datenblöcke beginnen für jedes Programm wieder bei null. Nur wenn das Panel mit `02 01` antwortet, entfallen für dieses Programm die Bilddaten. Es gibt keine lokale Liste, die einen Treffer vorhersagt. Bei geänderten Bildern, Farben, Helligkeiten oder Zeitangaben kann das Panel neue Daten verlangen. Die App füllt die gewählten Plätze und sendet keinen Löschbefehl. Ein Abbruch kann eine unvollständige Folge hinterlassen. Zur Wiederherstellung die vollständige Folge erneut senden.

[Der Filmschnitt](dist/cuts30.js) berechnet die Bewegungen und Übergänge für jede Szene vor dem Versand. Die letzte Szene geht in die erste über. Jedes Bild ist ein vollständiges RGB-Raster. Die Vorschau berechnet nur die aktuell sichtbaren Bilder. Die tatsächliche Bildrate und eine mögliche Umschaltpause hängen zusätzlich von der Firmware ab. Die Uhr und die zeitabhängigen Phasen der verbundenen Show brauchen fortlaufend neue Daten.

### Schrift und Uhr direkt im Schild

Unter **Motive → Text · Bild · Uhr** erzeugt [direct38.js](dist/direct38.js) ein eigenständiges Programm für das getestete 64 × 16-Panel. Die Firmware bewegt die Schrift und führt die Uhr. Der normale Film, der GIF-Editor und die automatische Show behalten ihre eigenen Zeitachsen. Die Direktanzeige ersetzt die laufende Anzeige. Beim Wechsel zurück kann das Schild einzelne Programme oder die ganze Premiere neu anfordern.

- **Schrift** überträgt für jede Spalte eine 16-Bit-Maske mit dem obersten Pixel im höchstwertigen Bit. Eine kompakte Buchstabenbreite und das Datenformat `01` erlauben bis zu 180 Zeichen nach der Umwandlung von Umlauten. Bis zu 64 Spalten stehen still. Breitere Texte laufen nach links. Das MALODIC-Logo nutzt eine eigene Maske aus acht Abtastungen des Goldmotivs.
- **Licht** ergänzt vor der Maske ein [Farbsegment vom Typ 05](https://github.com/liskl/coolledux-controller/blob/main/docs/specs/protocol-ble.md#text-auto-color-content-type-0x05) mit 40 RGB444-Farben. Bei Weiß entfällt dieses Segment. Für das getestete Logo passen auch die maskierten Farbdaten in einen einzigen 244-Byte-Schreibvorgang. Der Programmstart kommt jeweils hinzu.
- **Tempo** verwendet die drei Textwerte 175, 215 und 235 sowie die zugehörigen Farbwerte 172, 209 und 230. Bei einer ersten Sichtprüfung mit Wert 5 waren die Bewegung der goldenen Farbe und die Laufrichtung erkennbar, aber der Text war zu langsam. Alle neuen Stufen wurden vom Gerät bestätigt. Wie viele Pixel pro Sekunde das Schild tatsächlich darstellt, ist offen. Die Vorschau schätzt das Tempo. Die feinen Helligkeitsverläufe der Premiere bleiben im GIF.
- **Uhr** sendet einmal das [Format 07 mit Ziffern und Doppelpunkt](https://github.com/zackmcmurrin-dev/coolledux-linux-uploader#native-live-clock). Eine einzelne Uhr benötigte am Testgerät 68 ms und 211 Byte im Datenblock. Sichtbar waren die Ziffern und der blinkende Doppelpunkt. Die Gerätezeit kann falsch sein. Die Option **Schild auf meine Ortszeit stellen** erlaubt ausdrücklich einen separaten Zeitabgleich per `09`. Erst die Antwort `09 00` erlaubt den Programmstart, auch bei gespeicherter Uhr. Die Zeit wird nach einer eventuellen Schreibpause ermittelt. Dieser Abgleich wurde im Simulator geprüft. Eine visuelle Bestätigung der korrekten Ortszeit oder eine Gangprüfung nach Stromverlust steht aus.
- **Geräteprüfung** verlangt für diese beiden Funktionen eine 21-Byte-Antwort auf `1F` mit neun Programmplätzen und 4.096 Byte pro Block. Auch nach einer längeren Pause wird der aktuelle Status vor einem weiteren Upload berücksichtigt. Der Standarddienst für Bluetooth-Geräteinformationen lieferte an diesem Exemplar keine Modell- oder Firmwareversion. Die separate [Geräteabfrage](#gerätekennung-auslesen) lieferte eine Projektkennung. Die Profilprüfung allein identifiziert keine Platinenrevision.

#### Messreihe am Mac mit Chrome

Auf dem bereits verbundenen Schild wurden abwechselnd drei neue GIF-Schriftzüge mit 80 Bildern und drei neue direkte Schriftzüge geladen. Jeweils MALODIC in Gold mit unterschiedlichen Geschwindigkeiten. Die Darstellungen sind gestalterisch verwandt und pixelweise verschieden. Jeder Start antwortete mit `02 00`. Pro Programm gab es einen Versuch, keine Wiederverwendung und keine Restwartezeit. Angegeben ist die Zeit bis zur Bestätigung. Sie erfasst weder die Bluetooth-Auswahl noch die Zeit bis zum ersten sichtbaren Pixel. Bei unmittelbar aufeinanderfolgenden Uploads kann die Schutzpause nach dem letzten Datenblock bis zu zwei Sekunden hinzufügen.

| Schrift und Tempowert | Datenblöcke in Byte | Schreibvorgänge für Daten | Ab Sendebeginn | Mit Berechnung |
| --- | ---: | ---: | ---: | ---: |
| GIF 95 | 25.560 | 109 | 878 ms | 890 ms |
| Direkt 175 | 241 | 1 | 76 ms | 78 ms |
| GIF 110 | 25.614 | 109 | 860 ms | 873 ms |
| Direkt 215 | 241 | 1 | 77 ms | 79 ms |
| GIF 125 | 25.504 | 108 | 879 ms | 889 ms |
| Direkt 235 | 241 | 1 | 77 ms | 78 ms |

Die Mediane ergeben den Faktor 11,4 für die Übertragungszeit und 106 für die Größe der Datenblöcke einschließlich Rahmen. Die Blockzählung schließt die Startnachricht und Antworten aus. Zwei weitere Laufschriften wurden in 78 und 64 ms bestätigt. Die Variante mit 180 Zeichen wurde lokal kodiert und geprüft, ihre vollständige Wiedergabe am Schild ist offen.

Beim damaligen Zurückspielen des vollständigen Originals wurden 719.611 Byte in 175 Blöcken und 3.069 Schreibvorgängen bestätigt. Das dauerte 22,045 s. Der erneute Aufruf aller neun Programme dauerte 0,629 s mit neun Antworten `02 01` und ohne neue Bilddaten. Eine weitere Vollübertragung dauerte 21,691 s. Das ergibt rund 33 kB/s. Bei diesem Durchsatz wären für fünf Sekunden nur etwa 165 kB verfügbar. Der Faktor für die Schrift lässt sich auf einen frei gezeichneten Film mit 1.440 Einzelbildern nicht übertragen.

### Panorama mit neun Motiven auf einem Platz

[Panorama öffnen](https://malodic.finnjona.chatgpt.site/#panorama) startet eine lokale Vorschau in Rosé mit mittlerem Tempo. [art39.js](dist/art39.js) setzt neun 64 × 16 große Zeichnungen zu 576 Spalten zusammen. Jede Spalte enthält 16 Bits. Acht Spalten bilden jeweils eine Glyphe ohne Abstand. Das Schild verschiebt die Bildmaske mit dem Textmodus 2 und animiert die Farben separat. Ein Programm reicht für das gesamte Band.

**Messung am verbundenen CoolLEDUX in Chrome am Mac.** Für jeden Farbverlauf wurde zuerst die GIF-Fassung gesendet, danach das direkte Panorama. Alle zwölf Programmstarts der sechs Übertragungen ergaben `02 00`. Keine gespeicherten Treffer und keine Wiederholungen. Die Zeiten umfassen den Transportauftrag bis zur letzten Bestätigung inklusive der kurzen Pausen zwischen den drei GIF-Programmen. Geräteauswahl, Bilderzeugung, Verbindungsaufbau und Beginn der sichtbaren Wiedergabe liegen außerhalb dieses Vergleichs.

| Farbe | GIF, drei Plätze | Panorama, ein Platz | Datenbytes GIF | Datenbytes Panorama | Datenschreibvorgänge |
| --- | ---: | ---: | ---: | ---: | ---: |
| Gold | 5.538 ms | 84 ms | 160.593 | 1.387 | 689 → 6 |
| Eisblau | 5.260 ms | 80 ms | 157.148 | 1.380 | 675 → 6 |
| Rosé | 5.461 ms | 95 ms | 160.601 | 1.386 | 689 → 6 |

Die Mediane liegen bei 5.461 und 84 ms, also bei einem Faktor von rund 65. In Summe gingen 478.342 und 4.153 Byte in den Datenpaketen über die Verbindung. Das entspricht einem Faktor von rund 115. Die Zählung enthält die Paketrahmen und die Maskierung von Steuerzeichen. Programmstarts, Antworten und Bluetooth-Protokollaufwand sind getrennt zu betrachten. Mit den zusätzlich geplanten Startpaketen bleiben rund 114 als Faktor. Bei unmittelbar folgenden Sendevorgängen kann das Schild noch bis zu zwei Sekunden zum Speichern brauchen.

**Vergleichsgrundlage.** Die Filmfassung nimmt bei mittlerem Tempo jede Spaltenposition der Vorschau einmal auf. Die 576 Bilder sind in drei GIFs zu je 192 Bildern aufgeteilt. Die Zeiten wechseln zwischen 50 und 40 ms, zusammen 25,92 s. Der [Vergleichstest](tests/test-art39.cjs) liest alle Bilder zurück, vergleicht jeden Farbkanal mit der Vorlage und prüft die Maske unabhängig vom Encoder. Die Vorschau schätzt die beiden internen Geschwindigkeiten für Bewegung und Farbe. Die Sichtprüfung am Gerät bestätigte die Bewegung der Konturen nach links in Rosé ohne sichtbare Pixelfehler. Bildrate und zeitliche Übereinstimmung beider Darstellungen wurden am Gerät nicht gemessen. Dieser Vorteil gilt für verschiebbare Grafiken. Bei einem Film mit frei wechselnden Einzelbildern wie der Premiere braucht das Schild weiterhin die Einzelbilder.

**Einzelbild und Neunerfolge.** Vinyl in Eisblau wurde mit 271 Datenbytes nach 73 ms bestätigt. Die goldene Folge aus neun getrennten Programmen brauchte 2.552 Datenbytes und 2,635 s. Rund zwei Sekunden entfielen auf die Schutzpausen. Beim Wiederaufruf wurden alle neun Programme nach 0,646 s erkannt. Die Bilder bleiben einzeln stehen, das Licht wandert. Die Vorschau wechselt alle vier Sekunden. Vereinzelt wurde ein kurzer Hänger oder Bildfehler beobachtet. Wer durchgehende Bewegung möchte, wählt Panorama.

**Rückweg zum Film.** Direkt nach der Neunerfolge musste die Premiere vollständig neu geladen werden. Die Übertragung brauchte 26,757 s. Nach dem Wechsel zur einzelnen Panoramafassung erkannte dasselbe Gerät alle neun zuvor geladenen Filmteile in 0,676 s wieder. Beim Test über die fertige Taste wurden neun Treffer und 0,6 s ab Klick angezeigt. Andere Speicherzustände können einen kompletten Upload auslösen. Der Browser fragt jeden Teil beim Schild ab. Er nimmt keine gespeicherten Treffer vorweg.

### Gerätekennung auslesen

Unter **Verbunden → Gerätekennung → Kennung auslesen** sendet [panel.js](dist/panel.js) auf ausdrückliche Anforderung die im [SDK als Versionsabfrage bezeichnete Nachricht](https://github.com/NunoMiguelVeloso/coolledux-controller/blob/main/references/sdktools/SendDataUtils.java#L4221-L4225) mit dem einzelnen Nutzbyte `FD`. Voraussetzung ist dasselbe vollständige `1F`-Profil wie bei der Direktanzeige. Ein Firmware-Update findet nicht statt.

Die beobachtete Antwort begann mit `FD 01 00 1E 1D`, gefolgt von 29 ASCII-Zeichen. Die App prüft die Länge, beschränkt die erlaubten Zeichen und zeigt den Text nur für die bestehende Verbindung. Die zwei Bytes `00 1E` ergeben dezimal 30. Das Protokoll dokumentiert ihre Bedeutung nicht hinreichend. Auch eine Interpretation als Längenfeld ist möglich. Der Wert beeinflusst keine Übertragungseinstellung. Die App schreibt die Kennung weder in den Übertragungsbericht noch in den lokalen Speicher. [Tests für die Geräteabfrage](tests/test-dimmer37.cjs)

### Messung am CoolLEDUX mit neun Programmplätzen

**Fünf Sekunden sind keine garantierte Obergrenze.** Ein erster Upload belastet die Verbindung mit allen noch fehlenden Bilddaten. Bei einer Wiederholung kann ein einzelner bestätigter Programmstart eine komplette Datenphase ersetzen. Zum Vergleichen sind deshalb neben der Gesamtdauer auch die Zahl der bereits gespeicherten Plätze und die Datenphase wichtig.

### Schnellstart und Speicher

Das Testgerät meldet in der Antwort auf `1F` neun Programmplätze. Damit ist die Länge einer aktiven Liste begrenzt. Die einzelnen Programme können auch in anderen Listen, als Einzelmotiv oder nach einem Bluetooth-Neuaufbau wiedererkannt werden. Das Programm wird mit seinem Startpaket angefragt. Erst die Antwort des Schilds entscheidet, ob die Bilddaten folgen. So kann der [Schnellstart](https://malodic.finnjona.chatgpt.site/#schnellstart) die bereits vorliegenden Teile der Premiere umsortieren. Die App setzt keinen gespeicherten Zustand voraus.

**Wie viel passt hinein?** Während einer Messung blieben nach dem Laden von drei Zusatzprogrammen mit insgesamt 121.346 Byte alle neun Teile der Premiere mit 668.512 Byte abrufbar. Das entspricht zwölf unterschiedlichen Programmen mit zusammen 789.858 Byte vor Transportkompression. Die vierte Zugabe löste beim Rückweg eine vollständige Neuanforderung aus. Bei einem zweiten Versuch mit drei sehr kleinen Motiven fehlten zunächst zwei Teile der Premiere. Direkt nach deren Neuladen waren wieder alle zwölf abrufbar. Nach drei weiteren kleinen Motiven folgten neun Neuanforderungen. Die erste Nachladung kann weitere Programme verdrängen. Weder die physische Speichergröße noch eine stabile Grenze von zwölf Programmen oder die Beständigkeit der Zusatzprogramme nach Stromverlust lassen sich daraus ableiten.

**Messungen mit dem Testgerät am Mac in Chrome**

Die Zeiten der Aufträge beginnen bei bestehender Verbindung und vorbereitetem Programm. Sie enden mit der Bestätigung des Geräts. Die sichtbare Reaktion der LEDs kann später folgen.

| Auftrag | Messwerte | Nachgeladene Bilddaten |
| --- | --- | --- |
| Kapitel 6 einzeln | 21 und 24 ms | keine |
| Neun Kapitel ab 6, 8 und 1 | 310, 279 und 263 ms | keine |
| Alle neun Treffer, ohne Zusatzpause innerhalb der Liste | 278, 264, 279 und 263 ms | keine |
| Alle neun Treffer, mit 15 ms Zusatzpause | 443, 383, 379, 393 und 388 ms | keine |
| Alle neun Treffer, mit 50 ms Zusatzpause | 623 bis 658 ms | keine |
| Je ein neuer Teil an Position 2, 6 und 9 | 1.785, 1.792 und 1.639 ms | jeweils rund 43,4 kB |
| Neun neue Originalteile, bisheriger Blockzuschnitt | 21,704, 22,299, 21,954 und 21,594 s | jeweils 719.611 B |

Beim letzten Vergleich entfielen 21,015, 21,598, 21,268 und 20,923 Sekunden auf die Datenphase. Das ergibt bis zu 34,4 kB/s einschließlich der Protokollbytes der Datenpakete. Die vier Läufe brauchten je 175 Bestätigungen und 3.069 Schreibvorgänge ohne Wiederholung. Der [neue Blockzuschnitt](tests/test-blockplan40.cjs) kommt für dieselben komprimierten Daten auf 3.002 Schreibvorgänge bei weiterhin 175 Bestätigungen. Diese Einsparung ist ein Paketvergleich. Bei je drei neuen kurzen Programmen mit ca. 43,4 kB lag der Median der Datenphase mit 244 Byte bei 1.408 ms, mit 495 Byte bei 1.388 ms und mit 244 Byte und optimiertem Zuschnitt bei 1.344 ms. Die App bleibt bei 244 Byte. Weniger Schreibvorgänge garantieren keine entsprechende Zeitersparnis.

**Verbindung.** Der erste Aufbau ab Gerätewahl dauerte in einem Versuch 1.129 ms. Beim erneuten Verbinden desselben ausgewählten Geräts lagen zwei Messungen mit 220 ms Anlaufpause bei 917 und 1.094 ms. Mit 30 ms Anlaufpause waren es 733, 733 und 823 ms. Die App kürzt die Pause nur nach bestätigtem schnellen Profil derselben Auswahl. Beim ersten Aufbau sowie nach einem Fehler gilt die längere Pause. Unter **Verbunden** stehen die Aufbauzeit und der Bericht zur letzten Übertragung getrennt. Bei reinen Treffern gibt es keine Datenrate für Bilddaten.

**Sieben Teile und zwei Zugaben.** Die optionale [Neuverpackung](dist/reserve40.js) ordnet die Farbtabellen und Teilgrenzen neu. Nach dem Dekodieren stimmen alle 1.440 Bilder und die jeweiligen 50 ms mit dem Original überein. Sie benötigt 516.963 statt 668.512 Byte für den 72-Sekunden-Film. Die längeren Einzelprogramme und Transparenz sind ein Kompatibilitätstest. Im Versuch mit zwei goldenen Testvarianten bestätigte das Schild die gesamte Liste mit 595.094 Programmbytes in 19,382 Sekunden. Anschließend wurden die sieben Filmteile in 246 ms und die beiden Zusatzclips in 74 ms wiedererkannt. Die 88-Sekunden-Auswahl der App verwendet Aurum und Zugabe. Die 19,382 Sekunden gelten für die gemessene Versuchsliste. **Premiere ab Anfang senden** stellt die regulären neun Teile wieder her.

### Mehrere Filme auf demselben Schild

Für die Siebenerfassung wurden in zwei vollständigen Durchläufen je 542.239 Datenbytes in 131 Blöcken und 2.286 Schreibvorgängen bestätigt. Sie dauerten 16,410 und 17,761 Sekunden. Beim vollständigen Neuladen des Originals waren es in einem weiteren Lauf 719.607 Datenbytes in 175 Blöcken und 3.002 Schreibvorgängen in 25,190 Sekunden. Damit spart die Siebenerfassung rund 25 % des Datenvolumens. Das tatsächliche Tempo schwankt.

Die 88-Sekunden-Fassung mit Aurum und Zugabe und die 96-Sekunden-Fassung mit ruhigem Glanz teilen sich sechs Programme. Nach dem ersten Laden beider Fassungen bestätigte das Schild den Rückwechsel in 338 ms und den nächsten Wechsel in 272 ms. Beide Listen hatten jeweils neun Treffer. Es wurden keine Bilddaten erneut angefordert. Das sind zwölf unterschiedliche wiederverwendbare Programme mit zusammen 820.384 Programmbytes. Die Beobachtung gilt für diese Sitzung und sagt nichts über die physische Flashgröße oder den Bestand nach Stromverlust aus.

Die [Reisefassung](dist/reise41.js) mit 112 Sekunden teilt 14 Kapitel mit 2.240 Bildern auf neun Programme auf. Die Schnitte ergeben 288, 182, 190, 172, 320, 288, 320, 192 und 288 Bilder. Das erste Bild jedes Teils ist vollständig. Für diese Fassung werden ähnliche Farben zusammengelegt. Das Programm prüft jedes dekodierte Bild gegen die verkleinerte Palette, die Bildzeit von 50 ms und die Grenze von 80.000 Byte pro Programm. Das Gesamtpaket enthält 687.490 Programmbytes. Im Test mit einem bereits bekannten Teil dauerte das Senden der Liste 19,395 Sekunden. Acht neue Teile erforderten 662.878 Datenbytes. Die Bestätigung misst den Abschluss des Funkvorgangs. Die [Kameraauswertung](server/kamera/analyse/README.md) prüft separat die sichtbaren Motive.

### Ruhiger Glanz und Messkamera

Die Zusatzfassung verändert nur den neunten Abschnitt der Premiere. Eine einheitliche Bewegung des Reflexes über die Rückseiten der kippenden Buchstaben vermeidet den schnellen Wechsel zwischen zwei weit auseinanderliegenden Glanzstellen. Das Ersatzkapitel enthält 160 Bilder zu je 50 ms und belegt 72.668 Programmbytes. Beim Test mit dem Finale an erster Stelle forderte das Schild nur diesen Abschnitt an. Die neun Bestätigungen der Programmauswahl und die Übertragung von 75.295 Byte in 18 Blöcken dauerten zusammen 2,720 s. Die Rückkehr zur normalen Reihenfolge des Originals gelang mit neun Treffern in 336 ms.

Die [Messkamera](server/kamera/README.md) nutzt eine feste geometrische Ausrichtung pro Aufnahme. Bei größerer Übereinstimmung mit der Referenz wertet der Empfänger die ausgerichteten Bilder aus. Die Referenz bleibt die ursprüngliche Premiere. Änderungen im neuen Finale können die Zuordnungsquote beeinflussen. Messwerte der Kamera beschreiben die sichtbare Wiedergabe. Aus einzelnen Helligkeitsänderungen lässt sich keine Paketlaufzeit ableiten.

### Größere Blöcke und Teilwechsel

Die [Community-Dokumentation zum Geräteprofil](https://raw.githubusercontent.com/liskl/coolledux-controller/main/docs/specs/protocol-ble.md) beschreibt eine 21 Byte lange Antwort auf `1F`. Die letzten beiden Bytes geben die Blockgröße in Big-Endian an. Das hier getestete Schild meldete `10 00`, also 4.096 Byte. Das ist die Obergrenze für die komprimierten Nutzdaten pro Protokollblock. Die App zerlegt weiterhin jeden maskierten Block in Schreibvorgänge zu höchstens 244 Byte und wartet auf eine positive Blockantwort. Ein paralleler Versand mehrerer Blöcke ist in der App deaktiviert.

Die größere Blockgröße ist an das getestete Profil gebunden. Erforderlich sind der Mac-Pfad, Schreiben ohne GATT-Antwort, neun gemeldete Programme, 244 Byte Schreibbreite und die exakt passende Geräteauskunft. Bei Problemen in der Datenphase verwendet dieselbe Geräteauswahl anschließend maximal 1.024 Byte. Nach einem eindeutigen Fehler vom Gerät ist ein neuer manueller Auftrag erforderlich. Bei einem Verbindungsabbruch kann Lichtpult selbst neu ansetzen. iOS, Android und unbekannte Profile behalten vorerst die kleinere Blockgröße. [Transporttests](tests/test-block37.cjs)

| Auftrag am Mac mit Chrome | Wiedererkannt | Maskierte Daten | Blöcke | Schreibvorgänge | Übertragungszeit |
| --- | ---: | ---: | ---: | ---: | ---: |
| Premiere, voller Testlauf | 0/9 | 719.611 B | 175 | 3.069 | 21,40 s |
| Aurum mit Übergängen in Teil 6 | 8/9 | 50.264 B | 12 | 215 | 2,17 s |
| Kompakte Premiere | 0/9 | 500.509 B | 122 | 2.139 | 15,68 s |
| Original wiederhergestellt | 0/9 | 719.611 B | 175 | 3.069 | 21,27 s |
| Original erneut angefordert | 9/9 | 0 B | 0 | 0 | 0,63 s |

Bei diesen Läufen war das Gerät verbunden und die Original-Premiere im Browser berechnet. Einschließlich der zusätzlichen lokalen Berechnung dauerte das Einsetzen 2,20 s und die kompakte Fassung 15,86 s. Die Zahl der Schreibvorgänge bei 500 statt 244 Byte sank bei kleinen Vergleichsmotiven von 184 auf 92. Dabei lag die Datenzeit bei 1,39–1,41 s gegenüber 1,28–1,36 s mit 244 Byte. Die größere Schreibbreite brachte hier keinen Zeitgewinn. Bei 1.024-Byte-Blöcken lag die Datenzeit der Vergleichsmotive bei 2,30–2,32 s. Die Versuche variierten je zwei Bilddauern um je 10 ms in entgegengesetzte Richtungen, um echte Datenanforderungen zu erzeugen.

Der schnellste volle Originallauf entspricht rund 33,8 kB/s. Für fünf Sekunden wären 143,9 kB/s, für die kompakte Variante 100,1 kB/s erforderlich. Die bessere Blockgröße hat die Zahl der nötigen Bestätigungen gegenüber dem früheren Originalversuch um rund 74 % verringert. Wie viel Reserve die Funkhardware hat, ist unbekannt. Die [Durchsatzrechnung von Silicon Labs](https://docs.silabs.com/bluetooth/11.0.2/bluetooth-fundamentals-system-performance/throughput) beschreibt unter anderem den Einfluss von Verbindungsintervall, Paketgröße und Bestätigungen.

Die Premiere nutzt alle neun gemeldeten Programmplätze und 668.512 der 720.000 Byte, die Lichtpult als eigenes Budget zulässt. Das entspricht 92,8 % des App-Budgets. Die physische Flash-Größe ist unbekannt. Die App erzeugt 1.440 Bilder für 72 Sekunden, also 20 Bilder je Sekunde. Eine optische Messung der tatsächlichen Wiedergabefrequenz steht aus.

[Einsetzen](dist/insert37.js) baut nur ein achtsekündiges Programm neu auf. Zwei Übergänge belegen je 400 ms. Die erste und letzte dekodierte Pose stimmen mit dem Originalabschnitt überein. Das Motiv wird auf 7,2 s eingepasst. Lange Laufschriften können dadurch schneller laufen. Die App sendet alle neun Startbefehle und vertraut für jeden einzelnen Teil nur der aktuellen Bestätigung des Geräts. [Tests für Übergänge](tests/test-insert37.cjs)

Bei unterstütztem Geräteprofil sendet der direkte Dimmer `04` plus Helligkeit und liest nach 100 ms mit `1F` den Wert in Byte 2 zurück. Beim Test wurden 204 und anschließend der Ausgangswert 255 nach 136 und 120 ms zurückgelesen. Die Bedienung beeinflusst auch andere Motive. [Tests für die Gerätehelligkeit](tests/test-dimmer37.cjs)

### Frühere Messungen mit 1.024-Byte-Blöcken

In Chrome am Mac bestätigte ein 64 × 16-Panel die 72-sekündige Premiere mit 668.512 Byte vor Transportkompression. Ein Durchlauf mit neun neuen Teilen dauerte 39,20 Sekunden ab Verbindungsbereitschaft. Das Panel bestätigte 686 Blöcke nach 3.409 Schreibvorgängen für Bilddaten. Ein anderer, kürzerer Schnitt von 66 Sekunden brauchte beim Laden von acht Teilen 28,31 Sekunden. Bei einem früheren Versuch mit neun Treffern blieben 2,28 Sekunden für Startpakete, Antworten und Abstände. Diese ältere Messung verwendete 250 ms Abstand zwischen Treffern. Spätere Messungen verwendeten 50 ms. Die aktuelle Regel steht unter [Schnellstart und Speicher](#schnellstart-und-speicher).

Nach dem Trennen der Bluetooth-Verbindung und einem Stromneustart spielte das getestete Panel die komplette Premiere bis zum neuen Finale mit Fanfare und Platin ab. Auch der Vorgängerschnitt mit 1.360 Bildern lief nach dem Neustart vollständig durch. Die Zeiten aus den GIFs beschreiben das gewünschte Tempo. Sie sind keine Messung der sichtbaren Bildrate und keine Kapazitätsgarantie für andere Controller.

### Frühere Vergleichsläufe mit Chrome am Mac (1.024 Byte)

Die Tabelle zeigt einzelne Läufe auf einem eingeschalteten CoolLEDUX. Gemessen wurde ab Beginn des Transportauftrags bei vorbereiteten Programmen. Die Nutzdaten zählen die maskierten Datenblöcke ohne die Startbefehle und ohne den Protokollaufwand des Funkstapels. Ein Treffer spart die Bilddaten eines Programms.

| Auftrag | Treffer | Daten in Byte | Blöcke | Schreibvorgänge für Daten | Dauer |
| --- | ---: | ---: | ---: | ---: | ---: |
| Premiere nach Stromneustart, bisheriger Abstand | 0/9 | 728.367 | 686 | 3.409 | 42,10 s |
| Gleiche Premiere direkt danach | 9/9 | 0 | 0 | 0 | 0,73 s |
| Gleiche Premiere nach erneuter Bluetooth-Verbindung | 9/9 | 0 | 0 | 0 | 0,65 s |
| Aurum direkt anstelle der Premiere | 0/1 | 35.524 | 34 | 167 | 1,92 s |
| Kompakte Premiere, 50 ms Abstand | 0/9 | 506.417 | 481 | 2.380 | 29,47 s |
| Original wiederhergestellt, 50 ms Abstand | 0/9 | 728.367 | 686 | 3.409 | 35,10 s |
| Abschließende Wiederholung des Originals | 9/9 | 0 | 0 | 0 | 0,63 s |

**Einordnung.** Die acht verkürzten Pausen sparen rechnerisch 1,6 Sekunden. Funkbedingungen und Antwortzeiten variierten zusätzlich. 728.367 Byte in fünf Sekunden würden bereits rund 146 kB/s erfordern. Der schnellste vollständige Originallauf in dieser Reihe erreichte rund 21 kB/s. Bei der kompakten Variante wären rund 101 kB/s erforderlich gewesen. Das sind Messwerte für diesen früheren Aufbau. Eine universelle Bluetooth-Grenze lässt sich daraus nicht ableiten.

**Speicher und Wechsel.** Neun gemeldete Plätze beschreiben die maximale Länge einer Programmfolge. Der Status liefert keinen Zähler für freien Speicher. Der Wechsel zu Aurum wurde ohne Löschbefehl bestätigt. „Anzeige leeren“ sendet ein schwarzes Einzelbild. Ein separater Befehl für das vollständige Leeren des Programmspeichers ist für dieses Modell hier nicht verifiziert. Wiedererkennung am Programmstart und Wiedergabe nach Stromverlust sind getrennt zu prüfen. Die Premiere verwendet beim Auswählen wieder 85 % und 120 BPM. Für die Referenzfassung erzeugten V8 und JavaScriptCore dieselben 668.512 Programmbytes. [Test der Farbberechnung](tests/test-determinism36.cjs)

**Bestätigungen.** Zwei gleichzeitig offene Blöcke führten beim vierten Block zu `03 00 00 03 04`. Die genaue Ursache des Status `04` ist offen. Der nächste einzeln bestätigte Transfer gelang. Die App verwendet deshalb nur einen offenen Block. Der optionale zweite Parameter von `createPanel26` dient lokalen Versuchen und wird von der Oberfläche nie gesetzt. Bei drei frischen Varianten pro Breite lag der Median für rund 44 kB bei 2,55 s mit 244 Byte und 2,41 s mit 500 Byte. Das rechtfertigt keine geräteübergreifende Erhöhung der Schreibbreite. [Fehlerfälle im BLE-Modell](tests/test-flow36.cjs)

**Kompakte Bilddaten.** [Der optionale Encoder](dist/transparent36.js) setzt nur tatsächlich unveränderte Pixel transparent. Der erste Frame jedes Programms ist vollständig. Die App prüft jedes dekodierte Pixel und die Anzeigedauer und behält bei weniger als 2 % GIF-Ersparnis die bisherige Kennung. Alle 1.440 Bilder der Premiere wurden auch mit FFmpeg verglichen. Das Panel bestätigte die Daten. Ob seine Firmware die Transparenz optisch korrekt darstellt, muss am Gerät geprüft werden. Der Modus setzt einen erfolgreich gesendeten Bildtest und die Bestätigung des Betrachters voraus. Beim Trennen wird er zurückgesetzt. Er ändert weder die Vorlagen noch die laufende Abendshow. [Vergleichstest](tests/test-transparent36.cjs)

### Geschwindigkeit richtig messen

Bei einem weiteren Test mit derselben Premiere und Chrome am Mac bestätigte das Panel **neun neue Teile in 51,1 Sekunden** und unmittelbar danach **neun gespeicherte Teile in 0,9 Sekunden**. Das sind die Übertragungszeiten der bisherigen Version ohne Geräteauswahl und lokale Berechnung. Diese beiden Werte zeigen den Unterschied zwischen Neuladen und Wiederaufruf. Die kleinere Datenmenge der Einzelmotive ist kein Nachweis einer bestimmten Übertragungszeit.

Ein früherer A/B-Test am selben Schild mit 40 Bildern und 180 Byte Schreibbreite ergab diese Werte aus der Datenphase einer bestehenden Verbindung.

| Übertragung | Bestätigte Blöcke | Schreibvorgänge | Datenzeit |
| --- | ---: | ---: | ---: |
| Einzelpakete | 73 | 73 | 3.343 ms |
| Gebündelt | 12 | 67 | 1.771 ms |

Die Datenzeit sank in diesem Versuch um rund 47 %. Besonders stark sank die Zahl der nötigen Bestätigungen. Das geplante Paketvolumen änderte sich ebenfalls von 12.599 auf 11.622 Byte. Der Versuch isoliert daher den Effekt der Bestätigungen nicht vollständig. Die Zeiten sind keine Zusage für andere Motive, Browser oder Geräte.

Nach manuellem Senden zeigt der Status die Zeit ab Klick bis zur Bestätigung einschließlich einer etwaigen Geräteauswahl und Filmvorbereitung. Unter „Verbunden“ oder „Schild“ → „Letzte Übertragung“ steht die separat gemessene Zeit des Transportauftrags nach der Geräteauswahl. Sie kann den Verbindungsaufbau enthalten, wenn er erst in diesem Auftrag stattfindet. Wartezeit und Datenphase des letzten Versuchs sind separat ausgewiesen. Bei einer Unterbrechung zeigt der Bericht auch den zuletzt versuchten Schritt und die Zeit bis zum Abbruch. Der kopierbare Bericht enthält keine Gerätekennung und keinen Motivinhalt. Das browserunabhängige Testprogramm `node tests/test-upload.cjs` simuliert 7,5 ms je Schreibvorgang und 27 ms je Blockbestätigung. Diese Modellwerte dienen dem Vergleich der Übertragungswege.

Für einen eigenen Vergleich zwei visuell unterscheidbare Varianten abwechselnd senden. Pro Variante dieselben Programmdaten in beiden Verfahren verwenden. Verbindungsaufbau, Wartezeit, Datenphase und sichtbaren Start getrennt protokollieren. Cache-Treffer und Wiederholungsversuche separat ausweisen. Ein schneller `02 01`-Treffer liefert keinen Messwert für den Datendurchsatz.

## Fehler eingrenzen

- **Erster Upload klappt, zweiter scheitert.** Andere Apps und Tabs mit Zugriff auf das Schild schließen. Bei offener Verbindung keine erneute Anmeldung erzwingen. [`createPanel26`](dist/panel.js) kann bei geeigneten Fehlern die Verbindung erneuern und auf kleinere Pakete wechseln.
- **Übertragung bestätigt, Bild unklar.** Testweise ein deutlich anderes kurzes Motiv senden. Die Bestätigung belegt den Protokollschritt. Das angezeigte Bild und das Verhalten nach Stromverlust separat am Schild prüfen.
- **Show bleibt stehen.** Die [Showsteuerung](dist/show26.js) benötigt den Browser im Vordergrund und das Gerät wach. Die Uhrzeit ist ein kurz eingeblendetes Motiv mit einer Momentaufnahme. Beim regulären Stopp während der Uhr versucht die App das letzte Motiv wiederherzustellen. Ein erzwungenes Schließen kann die Uhrzeit stehen lassen.
