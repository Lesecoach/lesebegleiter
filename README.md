# Lesebegleiter

Web-App zur Förderung des sinngestaltenden (prosodischen) Vorlesens in Klasse 4.
Ein Kind wählt eine Figur (Löwe, Hund, Rennauto, Drache, Fee, Einhorn), die über den Text läuft und
Phrasierung, Pausen, Betonung, Stimmführung und Lesetempo sichtbar macht.

- App: https://lesecoach.github.io/lesebegleiter/
- Stilprobe Hund Fino (SVG mit beweglichen Körperteilen): https://lesecoach.github.io/lesebegleiter/fino.html

## Aufbau

| Datei | Inhalt |
|---|---|
| `src/app.html` | App (HTML, CSS, JavaScript) mit Platzhaltern für Texte und Bilder |
| `src/texts.json` | Lesetexte mit Prosodie-Markierungen (`|`, `||`, `↗`, `↘`, `↗↘`, `⇧`, `⇩`, `**fett**`) je Niveaustufe |
| `src/images.json` | Figurenbilder (WebP, eingebettet) |
| `src/fino.html` | Stilprobe Fino aus Einzelteilen |
| `tools/build.py` | Baut `index.html` und `fino.html` |

Nach Änderungen in `src/`:

```bash
python3 tools/build.py
```

## Stand

- Figur gibt das Tempo vor; Lernstand wird pro Gerät im Browser gespeichert.
- Überprüfung (80 %-Schwelle) per Checkliste der Lehrkraft.
- Geplant: Figuren als SVG mit beweglichen Körperteilen, automatische Prosodie-Auswertung
  (Mikrofon, Wortzeiten, Pausen, Tonhöhe, Lautstärke) direkt auf dem iPad.
