# Lesebegleiter

Web-App zur Förderung des sinngestaltenden (prosodischen) Vorlesens in Klasse 4.
Ein Kind wählt eine Figur (Löwe, Hund, Rennauto, Drache, Fee, Einhorn), die über den Text läuft und
Phrasierung, Pausen, Betonung, Stimmführung und Lesetempo sichtbar macht.

- App: https://lesecoach.github.io/lesebegleiter/
- Figuren-Vorschau (alle sechs Figuren mit ihren Bewegungen): https://lesecoach.github.io/lesebegleiter/figuren.html

## Aufbau

| Datei | Inhalt |
|---|---|
| `src/app.html` | App (HTML, CSS, JavaScript) mit Platzhaltern für Texte und Bilder |
| `src/texts.json` | Lesetexte mit Prosodie-Markierungen (`|`, `||`, `↗`, `↘`, `↗↘`, `⇧`, `⇩`, `**fett**`) je Niveaustufe |
| `src/figures.js` | Die sechs Figuren als SVG aus Einzelteilen (Beine mit Kniegelenk, Flügel, Räder …) |
| `src/figures.css` | Gelenke und Bewegungen: Laufen, Betonung, steigende/fallende Stimme, Pause |
| `src/figuren.html` | Vorschauseite aller Figuren |
| `tools/build.py` | Baut `index.html` und `figuren.html` (und `build/` für die Vorschau in Claude) |

Nach Änderungen in `src/`:

```bash
python3 tools/build.py
```

## Stand

- Figur gibt das Tempo vor; Lernstand wird pro Gerät im Browser gespeichert.
- Überprüfung (80 %-Schwelle) per Checkliste der Lehrkraft.
- Figuren als SVG mit einzeln beweglichen Körperteilen.
- Geplant: automatische Prosodie-Auswertung
  (Mikrofon, Wortzeiten, Pausen, Tonhöhe, Lautstärke) direkt auf dem iPad.
