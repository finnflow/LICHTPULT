# Optionales Postfach

Das Postfach verbindet eine private Sende-App mit einem Empfangsgerät. In der öffentlichen Version unter `dist/` ist es ausgeschaltet. Für eine eigene Installation brauchst du zwei getrennte HTTPS-Ursprünge, jeweils mit einer Web-App und einer Route für `/post/*`.

1. **Schütze die gesamte Sende-App einschließlich `/post/*` durch eine vorgeschaltete Anmeldung, die nur dem Eigentümer Zugriff gibt.** Der [Relay-Code](relay.mjs) prüft selbst keine Benutzerkonten.
2. Kopiere `dist/` für beide Installationen nach `app/`. Ergänze in der jeweiligen `app/instance.js` das Feld `post` neben `label` und `art`. Verwende `post: 'sender'` zum Senden und `post: 'receiver'` zum Empfangen.
3. Hinterlege auf beiden Servern denselben zufälligen Schlüssel mit mindestens 40 Zeichen als `env.LICHTPULT_POST`. Er bleibt ausschließlich in der serverseitigen Geheimnisverwaltung.
4. Setze auf dem Empfangsserver `env.LICHTPULT_ORIGIN` auf den exakten HTTPS-Ursprung der privaten Sende-App, etwa `https://studio.example.org`, ohne Pfad oder abschließenden Schrägstrich. Binde dort einen privaten Bucket als `env.BUCKET` ein. Er muss `get`, `put` und bedingtes Schreiben über `onlyIf` mit ETags unterstützen.
5. Importiere `mail` aus `server/relay.mjs` im jeweiligen Request-Handler. Leite Anfragen an `/post/*` vor der Auslieferung der statischen Dateien an den passenden Aufruf weiter.

```js
// Sende-App nach erfolgreicher Eigentümerprüfung. Feste Zieladresse ohne abschließenden Schrägstrich.
return mail(request, env, true, 'https://example.org')
```

```js
// Empfangs-App
return mail(request, env, false)
```

Ersetze die Beispieldomain durch den HTTPS-Ursprung der Empfangs-App. Liefere nur die Dateien aus `app/` als statische Inhalte aus.

Die Sende-App fordert per JSON-POST mit `X-Lichtpult: 1` eine Signatur vom eigenen Server an. Der Browser schickt dann `stamp`, `nonce`, `signature` und den unveränderten JSON-Text als `body` gemeinsam per `text/plain`-POST an die zurückgegebene URL. Der Empfangsserver prüft Ursprung und Signatur und gibt die Antwort per CORS für die Sende-App frei. Falls du eine Content Security Policy verwendest, erlaube der Sende-App in `connect-src` auch den Empfangsursprung. Die Signatur gilt höchstens 60 Sekunden.

Öffne das Postfach der Sende-App und gib den Einmalcode innerhalb von zehn Minuten auf dem Empfangsgerät ein. Du kannst einen ungenutzten Code in der Sende-App zurückziehen. Das Postfach fasst 16 Motive. Nach 30 Tagen werden sie beim Abruf aussortiert. Wenn du die Kopplung auf einer der beiden Seiten trennst, wird das Postfach geleert.

Mit `node --test tests/test-mail.mjs` im Projektordner prüfst du beide Seiten lokal mit simuliertem Speicher und Netzwerk.
