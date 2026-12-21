# Lichtpult weiterentwickeln

Der [Einstieg mit GitHub und KI](WEITERENTWICKELN.md) führt vom eigenen Fork über den ersten Test bis zur eigenen App-Adresse.

## Ein neues Motiv

Für eine persönliche Animation genügt der [Editor](https://malodic.finnjona.chatgpt.site/#ki). Gib der KI die [Regeln](KI.md) und dein bisheriges Motiv als JSON. Du erhältst eine neue Variante, die du erst in der Vorschau prüfen kannst. Speichern verändert nur diese lokale Sammlung.

Ein Motiv für alle Nutzer deiner eigenen Installation kannst du in deren `dist/instance.js` hinterlegen. Ein Beispiel für eine Installation mit einem Zusatzmotiv ist

```js
'use strict'
const instance26 = {
  label: 'Studio',
  art: [{
    id: 'm-studio-echo',
    data: {
      format: 'lichtpult-1', name: 'Echo', beats: 8,
      palette: ['#000000', '#162672', '#44DDFF', '#FFFFFF'],
      vars: {p: 'tau*t', d: 'hypot(x-1.6*sin(p),y)'},
      light: 'exp(-74*(d-0.61-0.16*cos(2*p))^2)'
    }
  }]
}
```

Verwende dauerhaft eindeutige IDs mit dem Präfix `m-`, Kleinbuchstaben, Ziffern und Bindestrichen. Speichere persönliche Daten nur in einer entsprechend geschützten Installation. Ein öffentlicher Fork ist öffentlich lesbar.

## Eine Änderung am Programm

1. Erstelle einen Fork und einen Arbeitszweig. Beschreibe der KI den gewünschten Effekt und gib ihr die betreffenden Quelldateien. Wenn sie keinen Repository-Zugriff hat, bitte um einen Patch mit Tests.
2. Prüfe die Änderung lokal. Die Formelsprache liegt in [pixel.js](dist/pixel.js), der [Filmstandard](FILME.md) in [cinema30.js](dist/cinema30.js), die Filmauswahl in [cuts30.js](dist/cuts30.js), der GIF-Encoder in [codec21.js](dist/codec21.js). Die Zugriffsgrenzen für Formeln müssen erhalten bleiben. Eine neue Animation braucht normalerweise keine Änderung an Bluetooth.
3. Teste die beiden Ansichten auf einem kleinen Display und am Desktop. Prüfe Startmotiv, Vorschau, mindestens zwei Motive in einer Show, erneutes Laden und bei Bedarf dein eigenes Gerät. Führe die Tests in der [README](README.md) aus.
4. Veröffentliche deine Installation über deinen eigenen Host oder schlage die Änderung als Pull Request vor. Beschreibe die sichtbare Wirkung und trenne simulierte Ergebnisse von Messungen am Panel. Bestehende numerische Motiv-IDs müssen stabil bleiben, weil gespeicherte Shows auf sie verweisen.

Bitte keine echten Kontodaten, privaten Entwürfe, Gerätekennungen, Schlüssel, Browserdaten oder Zugangslinks einchecken. Nutze erfundene Beispiele. Die Live-Installationen übernehmen keine Änderungen aus Forks oder Pull Requests von selbst.
