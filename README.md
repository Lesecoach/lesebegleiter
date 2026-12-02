# Lesebegleiter

Web-App zur Förderung des sinngestaltenden (prosodischen) Vorlesens in Klasse 4.
Ein Kind wählt eine Figur (Löwe, Hund, Rennauto, Drache, Fee, Einhorn), die über den Text läuft und
Phrasierung, Pausen, Betonung, Stimmführung und Lesetempo sichtbar macht.

- App: https://lesecoach.github.io/lesebegleiter/
- Figuren-Vorschau (alle sechs Figuren mit ihren Bewegungen): https://lesecoach.github.io/lesebegleiter/figuren.html
- Prosodie-Labor (Aufnahme und automatische Auswertung): https://lesecoach.github.io/lesebegleiter/labor.html

## Aufbau

| Datei | Inhalt |
|---|---|
| `src/app.html` | App (HTML, CSS, JavaScript) mit Platzhaltern für Texte und Bilder |
| `src/texts.json` | Lesetexte mit Prosodie-Markierungen (`|`, `||`, `↗`, `↘`, `↗↘`, `⇧`, `⇩`, `**fett**`) je Niveaustufe |
| `src/figures.js` | Die sechs Figuren als SVG aus Einzelteilen (Beine mit Kniegelenk, Flügel, Räder …) |
| `src/figures.css` | Gelenke und Bewegungen: Laufen, Betonung, steigende/fallende Stimme, Pause |
| `src/figuren.html` | Vorschauseite aller Figuren |
| `src/prosody.js` | Analyse-Kern (`ProsodyCore`), gemeinsam für App und Labor |
| `src/labor.html` | Prosodie-Labor: Aufnahme, Zeitleiste, Kalibrierung der Grenzwerte |
| `vendor/vosk/`, `models/` | Spracherkennung Vosk (im Browser) mit deutschem Modell, siehe `vendor/vosk/README.md` |
| `manifest.webmanifest`, `icon-*.png` | Web-App für den Home-Bildschirm des iPads |
| `src/lines.js` | Alle Sätze der Figuren (eine Quelle für Anzeige und Vertonung) |
| `audio/texte/<text>/` | Hörbeispiele (Erzählstimme Carlotta) mit Wortzeiten |
| `audio/figuren/<figur>/` | Vertonte Figurensätze (ElevenLabs), `manifest.json` merkt sich, was schon erzeugt ist |
| `tools/tts.py`, `tools/figure-voices.json` | Vertonung über ElevenLabs; Stimme je Figur |
| `tools/build.py` | Baut `index.html` und `figuren.html` (und `build/` für die Vorschau in Claude) |

Nach Änderungen in `src/`:

```bash
python3 tools/build.py
```

## Auf dem iPad einrichten

1. Safari öffnen und https://lesecoach.github.io/lesebegleiter/ aufrufen.
2. Teilen-Symbol → **Zum Home-Bildschirm** → Hinzufügen. Die App startet dann im Vollbild.
3. Für das Labor beim ersten Aufnehmen das Mikrofon erlauben
   (falls abgelehnt: Einstellungen → Safari → Mikrofon → Erlauben).
4. Tipp für die Lesezeit: **Geführter Zugriff** (Einstellungen → Bedienungshilfen) hält das Kind in der App.

## Prosodie-Auswertung (Labor)

Alles läuft im Browser, ohne Upload. Schritte: Aufnahme → Lautstärke und Tonhöhe (YIN) alle 10 ms →
Stille und Silbenkerne → Abgleich mit den Textsilben (ungefähre Wortzeiten) → Prüfung jeder Markierung:

| Teilkompetenz | Prüfung |
|---|---|
| Pausensetzung | Stille ≥ 0,18 s bei `||` |
| Phrasierung | keine Lücke ≥ 0,30 s innerhalb einer Sinneinheit (Stockungen ≥ 1 s getrennt erfasst) |
| Betonung | lauter (≥ 2 dB), höher (≥ 1,5 Halbtöne) oder länger (×1,25) als die Nachbarwörter |
| Stimmführung | Tonhöhenänderung am Wortende ≥ 2 Halbtöne in Pfeilrichtung |
| Lesetempo | 2,0–5,5 Silben pro Sekunde Sprechzeit je Satz |

Alle Grenzwerte sind im Labor einstellbar. Für die Kalibrierung Aufnahmen mit der Einschätzung
der Lehrkraft vergleichen („Lehrkraft: angemessen“) und die Messwerte als JSON speichern.

## KI-Stimmen (ElevenLabs)

| Figur | Stimme |
|---|---|
| Fino | Barnaby Bunny |
| Fiete | Ben Smile |
| Ferri | Chris Beck |
| Frido | Waldfried |
| Feli | Milly Maple |
| Funkel | Bibi Blume |

Die Sätze stehen in `src/lines.js`. Nach einer Änderung dort neu vertonen (nur geänderte Sätze kosten Zeichen):

```bash
python3 tools/tts.py lines --dry
python3 tools/tts.py lines
```

**Hörbeispiele:** Alle Lesetexte sind von der Erzählstimme **Carlotta** vertont, jeder Teil einzeln
(`audio/texte/<text>/<teil>.mp3`) mit Start und Ende jedes Worts (`<teil>.json`). Die Figur läuft beim
Hörbeispiel Wort für Wort mit, und „Hilfe bei einem Wort“ spielt das Wort aus dieser Aufnahme ab.
Neu vertonen nach Textänderungen: `python3 tools/tts.py texts` (nur geänderte Teile).

Der API-Schlüssel liegt nie im Repository, sondern als Netzwerk-Secret (`xi-api-key` für `api.elevenlabs.io`) in der Cloud-Umgebung. Fehlt eine Audiodatei, spricht die App den Satz mit der Ersatzstimme des Geräts.

## Stand

- Figur gibt das Tempo vor; Lernstand wird pro Gerät im Browser gespeichert.
- Überprüfung (80 %-Schwelle) per Checkliste der Lehrkraft.
- Figuren als SVG mit einzeln beweglichen Körperteilen.
- **Kompetenzstufen:** Stufe 1 = Phrasierung + Pausensetzung, Stufe 2 = Betonung + Stimmführung (kumulativ).
  Lesetempo ist eine optionale Sternchenaufgabe. Die 80-%-Schwelle gilt summiert über alle Kompetenzen der Stufe
  (ohne Lesetempo). Die Niveaustufe bestimmt nur die Texte.
- **Figur folgt den gelesenen Wörtern:** Spracherkennung (Vosk) direkt auf dem Gerät, beschränkt auf die Wörter des
  Textabschnitts. Die Figur geht nur weiter, wenn die Wörter in Lesereihenfolge erkannt werden; Geräusche oder fremde
  Sätze bewegen sie nicht. Sie bleibt etwa ein Wort voraus und zeigt Stimmführung und Betonung kurz vorher.
- **Feedback aus der Auswertung:** Auswertung mit den erkannten Wortzeiten; nicht gelesene Wörter werden nicht gewertet.
  Die Figur spricht über die aktuelle Kompetenzstufe, liest den Beispielsatz vor (Erzählstimme) und zeigt dabei nur die
  Bewegungen dieser Stufe; die Erklärung wird gesprochen und mit Bewegung gezeigt.
- **Zeig es mir** im Textbereich jederzeit; alle Aktionen sind unterbrechbar.
- **Überprüfung:** automatisch vorausgefüllt, Freischaltung erst nach Bestätigung durch die Lehrkraft.
- **Lehrkraft-Bereich mit PIN** (pro Gerät), optional Vorab-Hörbeispiel vor jedem neuen Teil.
- Ohne Mikrofon-Freigabe oder ohne Worterkennung gibt die Figur das Tempo vor (ohne automatische Auswertung).
