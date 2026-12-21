# Lichtpult mit Gemini, ChatGPT oder einer anderen KI

Im KI-Editor entscheidest du zwischen **Motiv**, **Film** und **Abendshow**. Der [Film](https://malodic.finnjona.chatgpt.site/#film) verbindet bis zu neun Szenen zu einer Schleife für neun Programmplätze. Die [Abendshow](https://malodic.finnjona.chatgpt.site/#abendshow) lässt sich mit dem verbundenen Gerät und optionaler Uhrzeit abspielen. [Formate, Motivnummern und Beispiele](KI-SHOWS.md) · [Polarnacht im Editor ausprobieren](https://malodic.finnjona.chatgpt.site/#polarnacht)

Öffne **Motive → Motiv hinzufügen → Mit KI gestalten** in deinem Lichtpult. [Hier geht es zum Editor](https://malodic.finnjona.chatgpt.site/#ki). Zum Kennenlernen kannst du das Nordlicht direkt ausprobieren. Beschreibe deine Idee, zum Beispiel „Ein Nordlicht über einem See, das sich über 64 Schläge aufbaut.“ Wähle **Prompt kopieren**. Der Prompt enthält deine Idee und das aktuelle Format. Du kannst ihn in jeden Chat einfügen, auch wenn dieser keine Links öffnen kann.

Kopiere den gesamten Antwortblock ins Lichtpult. Prüfe die Vorschau und wähle **Motiv speichern**. Bei einer Fehlermeldung tippe **Korrekturanfrage kopieren** und sende die Anfrage im selben Chat. Ersetze anschließend die alte Antwort vollständig. Die App sendet selbst keine Anfragen an KI-Anbieter.

Um auf einem vorhandenen Motiv aufzubauen, wähle es vor dem Öffnen des Editors aus. Nutze unter „Mit KI gestalten“ den Vorschlag „als Vorlage verwenden“. Eine Text- oder Formelvorlage wird mitkopiert. Bei integrierten Animationen erhält die KI eine Beschreibung und einen Verweis auf den Quellcode für eine eigene Interpretation. Die gespeicherte Variante lässt dein Original bestehen.

Wenn dein KI-Tool eigene Anweisungen unterstützt, kannst du [REGELN.txt](REGELN.txt) hinterlegen. Bei Änderungen des Formats aktualisiere die Regeln oder kopiere einen neuen Prompt. Für Tools mit Webzugriff kannst du den [KI-Link](https://malodic.finnjona.chatgpt.site/ki.html) mit deiner Idee senden. Für Änderungen an der Anwendung gibt es die [Anleitung für eine eigene Projektkopie](WEITERENTWICKELN.md).

## Längere Filme

Für einen Film mit 144 Schlägen bei 120 BPM dauert die Runde 72 Sekunden. Bitte die KI um mehrere Phasen entlang der Zeit t. Für ein einzelnes Objekt kann sie auch dasselbe Objekt über die gesamte Zeit ausleuchten und bewegen. Die App zerlegt den Entwurf beim Senden selbst. Wer im eigenen Fork programmieren möchte, findet in [FILME.md](FILME.md) ein vollständiges Beispiel.

## Vorgaben für die KI

Für ein Motiv reichen diese Regeln aus. Bei der Weiterentwicklung der App hilfst du mit einem konkreten Änderungsvorschlag für eine eigene Kopie des Projekts. Beschreibe die betroffenen Dateien und passende Tests. Das Motivfeld der App nimmt ausschließlich Motive an. Codeänderungen werden in einem eigenen Fork entwickelt und geprüft. Ein Link vergibt keine Schreibrechte.

Du gestaltest LED-Motive für Lichtpult. Liefere genau EIN gültiges JSON-Objekt in einem kopierbaren JSON-Codeblock, ohne Erklärung oder Skript. Verwende genau eines der beiden Formate, Felder nie mischen. Lichtpult berechnet 64 × 16 RGB-Pixel und teilt den Film selbst in bis zu neun Programme. Die Zeit t läuft einmal durch den gesamten Film.

A. Bei Namen, Schriftzügen oder Grüßen verwende dieses Format. Das Beispiel zeigt nur die Struktur.

{"text":"MALODIC","colors":["#FFE7BC","#FF9050"],"effect":"shine","speed":100}

text: 1–40 Zeichen. Wunschnamen in Großbuchstaben, bei Paaren mit ♥. Erlaubt sind A-Z, 0-9, Leerzeichen und & . - + ! ? / ♥ : . Umlaute als AE, OE, UE, ß als SS. Ab 11 Zeichen läuft der Text durch. Keine anderen Emojis.

colors: genau zwei helle Hexfarben als #RRGGBB, Schrift und Akzent. Je Farbe muss ein RGB-Kanal mindestens 120 erreichen.

effect: genau einer der Werte "shine" (Lichtreflex), "stars" (funkelnde Sterne), "wave" (weiche Welle) oder "laser" (Laserfächer). speed: ganze Zahl von 60 (ruhig) bis 150 (schnell), 100 ist normal.

B. Bei Anfragen ohne Schrift verwende für frei programmierte Animationen dieses Format. Erfinde ein eigenes Motiv passend zum Wunsch.

{"format":"lichtpult-1","name":"Echo","beats":8,"palette":["#000000","#143DA6","#20DBFF","#FFFFFF"],"vars":{"p":"tau*t","d":"hypot(x-1.6*sin(p),y)"},"light":"exp(-74*(d-0.61-0.16*cos(2*p))^2)"}

name ist nur der Titel (1–32 Zeichen). beats ist 8, 16, 32, 48, 64, 96, 128 oder 144. Für längere Filme nutze 64 bis 144 Schläge und gestalte mehrere Phasen mit fließenden Übergängen. palette ist eine Liste von 2 bis 8 #RRGGBB-Farben. Starte mit Schwarz. light ist eine Formel als Zeichenkette, die pro Pixel einen Wert von 0 bis 1 für den Verlauf durch die Palette ergibt.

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
