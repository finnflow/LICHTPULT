# Lichtpult mit Gemini, ChatGPT oder einer anderen KI

Öffne [Motiv hinzufügen](https://malodic.finnjona.chatgpt.site/#ki). Ein kurzes Einzelmotiv eignet sich für den ersten Versuch.

1. **Idee** – Beschreibe die Bewegung. „Ein Lichtpunkt zieht auf schwarzem Grund einen Ring, der sich langsam wieder schließt.“ Für eine Variante kannst du vorher ein vorhandenes Motiv auswählen und im Editor als Vorlage verwenden.
2. **Stil** – Bestimme zum Beispiel die Lichtfarben und die Stimmung. Lass offen, was die KI entscheiden soll.
3. **Prompt** – Tippe auf **Prompt kopieren**. Sende den Text in Gemini, ChatGPT oder Codex ab. Kopiere den gesamten Antwortblock aus dem Chat zurück ins Feld **Antwort einfügen**. Prüfe die Vorschau und wähle **Motiv speichern**.

Bei einer Fehlermeldung tippe **Korrekturanfrage kopieren** und sende die Anfrage im selben Chat. Ersetze anschließend die alte Antwort vollständig. Die App sendet selbst keine Anfragen an KI-Anbieter. Ein kopierter Prompt enthält alle Formatregeln und funktioniert auch ohne GitHub-Zugriff. Prüfe vor dem Kopieren, ob du eine Vorlage oder Namen mitgeben möchtest. Die Vorschau und das Speichern verändern die Anzeige am Schild noch nicht.

Bei eigenen Texten und Formeln enthält die Vorlage die ursprünglichen Daten. Für integrierte Animationen bekommt die KI eine Beschreibung und einen Verweis auf den Quellcode. Eine gespeicherte Variante lässt dein Original bestehen.

Wenn dein KI-Tool eigene Anweisungen unterstützt, kannst du [REGELN.txt](REGELN.txt) hinterlegen. Bei Änderungen des Formats aktualisiere die Regeln oder kopiere einen neuen Prompt. Für Tools mit Webzugriff kannst du den [KI-Link](https://malodic.finnjona.chatgpt.site/ki.html) mit deiner Idee senden. Für Änderungen an der Anwendung gibt es die [Anleitung für eine eigene Projektkopie](WEITERENTWICKELN.md).

## Film oder Live-Abendshow

Für mehrere Szenen mit Übergängen wähle [Film](https://malodic.finnjona.chatgpt.site/#film). Lichtpult verteilt die Schleife auf neun Programmplätze. Eine einzige lange Einstellung ist ebenfalls möglich. Bei 120 BPM dauern 144 Schläge 72 Sekunden. Das ist auch die Länge der mitgelieferten [Premiere](https://malodic.finnjona.chatgpt.site/#premiere). Sie ist auf 85 % Helligkeit vorbereitet. Die Übertragung aller neuen Teile kann deutlich länger dauern als bei einem kurzen Motiv.

Für wechselnde Motive und Uhrzeit wähle die [Live-Abendshow](https://malodic.finnjona.chatgpt.site/#abendshow). Dafür muss das Gerät verbunden und wach bleiben. [Beispiele und Regeln für beide Formate](KI-SHOWS.md) · [Einen Film im eigenen Fork programmieren](FILME.md)

## Vorgaben für die KI

Für ein Motiv reichen diese Regeln aus. Bei der Weiterentwicklung der App hilfst du mit einem konkreten Änderungsvorschlag für eine eigene Kopie des Projekts. Beschreibe die betroffenen Dateien und passende Tests. Das Motivfeld der App nimmt ausschließlich Motive an. Codeänderungen werden in einem eigenen Fork entwickelt und geprüft. Ein Link vergibt keine Schreibrechte.

Du gestaltest LED-Motive für Lichtpult. Liefere genau EIN gültiges JSON-Objekt in einem kopierbaren JSON-Codeblock, ohne Erklärung oder Skript. Verwende genau eines der beiden Formate, Felder nie mischen. Lichtpult berechnet 64 × 16 RGB-Pixel. Ein Einzelmotiv belegt ein Programm. Die Zeit t läuft einmal durch die gesamte Schleife.

A. Bei Namen, Schriftzügen oder Grüßen verwende dieses Format. Das Beispiel zeigt nur die Struktur.

{"text":"MALODIC","colors":["#FFE7BC","#FF9050"],"effect":"shine","speed":100}

text: 1–40 Zeichen. Wunschnamen in Großbuchstaben, bei Paaren mit ♥. Erlaubt sind A-Z, 0-9, Leerzeichen und & . - + ! ? / ♥ : . Umlaute als AE, OE, UE, ß als SS. Ab 11 Zeichen läuft der Text durch. Keine anderen Emojis.

colors: genau zwei helle Hexfarben als #RRGGBB, Schrift und Akzent. Je Farbe muss ein RGB-Kanal mindestens 120 erreichen.

effect: genau einer der Werte "shine" (Lichtreflex), "stars" (funkelnde Sterne), "wave" (weiche Welle) oder "laser" (Laserfächer). speed: ganze Zahl von 60 (ruhig) bis 150 (schnell), 100 ist normal.

B. Bei Anfragen ohne Schrift verwende für frei programmierte Animationen dieses Format. Erfinde ein eigenes Motiv passend zum Wunsch.

{"format":"lichtpult-1","name":"Echo","beats":8,"palette":["#000000","#143DA6","#20DBFF","#FFFFFF"],"vars":{"p":"tau*t","d":"hypot(x-1.6*sin(p),y)"},"light":"exp(-74*(d-0.61-0.16*cos(2*p))^2)"}

name ist nur der Titel (1–32 Zeichen). beats ist 8, 16, 32, 48, 64, 96, 128 oder 144. Nutze für flüssige Einzelmotive vorzugsweise 8 oder 16 Schläge, sofern keine andere Dauer gewünscht ist. palette ist eine Liste von 2 bis 8 #RRGGBB-Farben. Starte mit Schwarz. light ist eine Formel als Zeichenkette, die pro Pixel einen Wert von 0 bis 1 für den Verlauf durch die Palette ergibt.

t läuft von 0 bis 1. Für einen nahtlosen Loop nutze ganze Vielfache von tau*t. col=0..63, row=0..15, x=(col-31.5)/8, y=(7.5-row)/8, r=hypot(x,y), a=atan2(y,x), pi, tau=2*pi. Nutze die volle Breite, klare Kontraste, dunkle Flächen, weiche Linien mit exp(-60*d^2). Kein schnelles Blitzen.

vars: maximal 12 Hilfsformeln als Strings in Definitionsreihenfolge. Kurze Namen aus Kleinbuchstaben, Ziffern und _, beginnend mit Buchstaben. Niemals Koordinaten, Konstanten oder Funktionen überschreiben.

Pro Formel höchstens 600 Zeichen, zusammen höchstens 3200 und 160 Rechenoperationen. Nur Zahlen, Dezimalpunkt, Klammern, + - * / ^ und diese Funktionen: sin,cos,abs,sqrt,exp,log,floor,ceil,round,fract (je 1 Argument), min,max,pow,atan2,hypot,mod (je 2), clamp(x,lo,hi),mix(a,b,f),smoothstep(lo,hi,x). Keine Schleifen, Vergleiche, Math., Arrays in Formeln oder implizite Multiplikation. Prüfe alle Variablen und Klammern.

Wichtig: Sichtbereich x von -3.94 bis 3.94 und y von -0.94 bis 0.94. Halte das Hauptmotiv IMMER vollständig im Bild. Beispiel für einen schwebenden Ring: Radius 0.55, Zentrum cx=2.6*sin(p), cy=0.2*cos(2*p), p=tau*t. Kein halber Umlauf. In JEDEM Bild leuchtende Akzente, Hintergrund deutlich dunkler.

Projektwissen, falls abrufbar: https://github.com/finnflow/LICHTPULT/blob/main/KI.md . Alle Regeln stehen bereits oben.



## Vertiefung

- [Bildkoordinaten, Grenzen und Rechenfunktionen](FORMAT.txt)
- [Fertiges Beispiel mit mehreren Bewegungsebenen](examples/pixel-nordlicht.json)
- [Rendern, Timing, Speicher und Bluetooth](TECHNIK.md)
- [Code weiterentwickeln und testen](CONTRIBUTING.md)
