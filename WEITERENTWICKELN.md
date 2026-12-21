# Dein eigenes Lichtpult

## Ein neues Motiv, auch auf dem iPhone

Öffne [Motiv hinzufügen](https://malodic.finnjona.chatgpt.site/#ki). Beschreibe in **Idee** das Motiv und wähle im zweiten Schritt den **Stil**. Im dritten Schritt nimmt **Prompt kopieren** deine Wünsche und die [Formatregeln](KI.md) mit. Sende den Text in Gemini, ChatGPT oder Codex ab. Kopiere den Antwortblock zurück in **Antwort einfügen**, prüfe die Vorschau und wähle **Motiv speichern**. Erst das Senden ändert die Anzeige am Schild. Du kannst jederzeit das KI-Modell wechseln. GitHub und API-Schlüssel brauchst du dafür nicht.

Für eine eigene Schleife mit mehreren Szenen wähle [Film](https://malodic.finnjona.chatgpt.site/#film). Für eine automatisch wechselnde Auswahl bei offener App wähle [Live-Abendshow](https://malodic.finnjona.chatgpt.site/#abendshow). [Formate und Beispiele](KI-SHOWS.md)

## Die App selbst verändern, am besten am Mac

Falls du die App selbst weiterentwickeln willst, öffne **? → App weiterentwickeln**. Dort kannst du auch einen [ersten Auftrag kopieren](https://malodic.finnjona.chatgpt.site/#werkstatt).

Der [GitHub-Import im normalen Gemini-Chat](https://support.google.com/gemini/answer/16176929?hl=de) liest eine Momentaufnahme. Für Änderungen direkt am Code kannst du [Google AI Studio Build](https://aistudio.google.com/apps) verwenden. Du brauchst ein GitHub-Konto und ein [Google-Konto ab 18](https://aistudio.google.com/docs/troubleshoot-ai-studio#age-requirements).

1. [Kopie auf GitHub anlegen](https://github.com/finnflow/LICHTPULT/fork) mit **Create fork**. [Deine Kopie ist öffentlich](https://docs.github.com/en/pull-requests/reference/forks). Lass private Entwürfe, Gästelisten und Zugangsdaten draußen.
2. In [AI Studio Build](https://aistudio.google.com/docs/aistudio-build-mode) wähle **+ → Import from GitHub**. Gib nur deine Kopie frei. Prüfe unter **Settings → GitHub**, dass dort `DEIN-KONTO/LICHTPULT` steht. Hole vor weiteren Änderungen mit **Pull** den aktuellen Stand.
3. Kopiere diesen ersten Auftrag in den Chat.

   ```text
   Lies CONTRIBUTING.md und ändere nur dist/instance.js.
   Ergänze ein Motiv „Mondsee“ mit silbernem Licht auf tiefblauem Wasser,
   64 Schläge, nahtlos, ohne Blitzen. Behalte vorhandene Motive und IDs.
   Zeige mir die Änderung und wie ich sie prüfe. Noch nichts veröffentlichen.
   ```

4. Prüfe die geänderten Dateien und die ganze Schleife in der Vorschau oder [lokal](README.md#eigene-installation). Übertrage die Änderung mit **Push** und kontrolliere sie auf GitHub unter `main`. Die Geschenk-App bleibt unabhängig.

Wenn „Import from GitHub“ für dein Konto fehlt, kannst du die Kopie in GitHub Desktop klonen und mit einem programmierfähigen Assistenten öffnen. Alternativ importiere die Kopie in den normalen Gemini-Chat und bitte um die vollständige bearbeitete Datei. Prüfe die Unterschiede vor dem Übernehmen. Bei einem neuen Stand importiere die Dateien erneut.

## Optional eine eigene Adresse einrichten

In deiner Kopie wähle [Settings → Pages](https://docs.github.com/de/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) und **Deploy from a branch → main → /(root) → Save**. **Visit site** führt nach der Veröffentlichung automatisch zu `./dist/`. GitHub veröffentlicht jetzt jede Änderung an `main` auf deiner Seite. Das Postfach ist dort deaktiviert.

**Motive mitnehmen.** Jede Adresse hat eine eigene Sammlung pro Browser. Wähle in der bisherigen App ein eigenes Text- oder Formelmotiv und tippe **Kopieren**. Öffne in der neuen App **Motiv hinzufügen** und füge es im dritten Schritt ins Antwortfeld ein. Prüfe die Vorschau und speichere. Bilder und GIFs brauchst du als Originaldateien.

**Zurück zum letzten Stand.** Öffne deine Kopie in [GitHub Desktop](https://docs.github.com/en/desktop/managing-commits/reverting-a-commit-in-github-desktop) und hole den aktuellen Stand. Unter **History** klicke mit der rechten Maustaste auf die fehlerhafte Änderung. Wähle **Revert Changes in Commit → Push origin**. Nach der erneuten Veröffentlichung lade die Seite neu. Bereits ans Schild gesendete Motive bleiben dort, bis du ein anderes sendest.
