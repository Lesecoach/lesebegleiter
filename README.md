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
| `vendor/qr/`, `vendor/pdf/` | QR-Codes (qrcode-generator) und PDF-Erzeugung (jsPDF) für die Klassenverwaltung |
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

## Technische Anforderungen

- **Lautstärke:** Alle Sprachausgaben sind technisch kalibriert (EBU R128, `ffmpeg loudnorm` in zwei Durchgängen):
  Figurensätze und Erklärungen −16 LUFS, Hörbeispiele −17 LUFS, damit sie nie lauter sind als die Figur. Sehr kurze
  Sätze (unter 3 s), bei denen die Lautheitsmessung unzuverlässig ist, werden über den mittleren Pegel an die übrigen
  Figurensätze angeglichen (mit Begrenzer). Ergebnis: mittlerer Pegel der Figuren −17,3 dB (90 % zwischen −18,0 und
  −16,5 dB), der Hörbeispiele −17,9 dB. Neue Audios werden beim Erzeugen automatisch kalibriert
  (`python3 tools/tts.py calibrate` für alle vorhandenen). Figurensätze sind zusätzlich ohne Stille am Anfang und Ende geschnitten, damit zwischen
  Sätzen keine langen Pausen entstehen. Die Ersatzstimme des Geräts spielt mit reduzierter Lautstärke.
- **Figur und Lesen:** Die Figur liest im festgelegten Modelltempo (60/80/100 Wörter pro Minute) vor; Pausen,
  Betonungen und Stimmführung folgen der Textmarkierung. Gleichzeitig laufen immer: Aufnahme, Spracherkennung
  (Vosk, auf dem Gerät), Inhaltsprüfung (nur Wörter des Textes in Lesereihenfolge), Markierung der gelesenen Wörter,
  Prosodieanalyse, Rückmeldungen und Fortschrittsmessung.
- **Klassenverwaltung:** Klassen anlegen; Kinder einzeln („Name“: Vorname oder Pseudonym) oder per CSV-Import
  hinzufügen; Profile bearbeiten und entfernen; je Kind ein Schülerprofil mit Förderschwerpunkt, Textniveau,
  Modelltempo und weiteren Einstellungen.
- **QR-Codes:** Pro Schülerprofil ein eindeutiger QR-Code mit nur einem Zugriffsschlüssel (`…/#k=<schlüssel>`), ohne
  Namen oder Lerndaten. Neu erzeugen macht den alten Code ungültig. Download einzeln oder gesammelt als druckfertige
  PDF (A4, 12 pro Seite, mit Namen beschriftet). Nach dem Scannen startet die App ohne Anmeldung im Übungsbereich des
  Kindes mit seinen Einstellungen; Lehrkraft-Bereich, Klassenverwaltung und andere Profile sind per PIN gesperrt.
- **Speicherung:** Klassen, Schülerprofile, QR-Zuordnungen, Fördereinstellungen und Lernfortschritte werden
  dauerhaft im Browser des Geräts gespeichert und eindeutig dem Profil zugeordnet. Für weitere iPads werden die
  Klassendaten als Datei exportiert und dort importiert. **Wichtig:** Auf iPads haben Safari und eine auf den
  Home-Bildschirm gelegte App getrennte Speicher; ein gescannter QR-Code öffnet Safari. Die Klassendaten müssen daher
  in Safari eingerichtet (oder importiert) sein. Ein zentraler Server, der Daten geräteübergreifend synchronisiert,
  ist (noch) nicht Teil der App.

## Prosodieanalyse – technische Umsetzung

Ablauf je Leseversuch: **Countdown 3 · 2 · 1** (je 1 s, nicht überspringbar, Figur bleibt sichtbar) → Aufnahme →
Spracherkennung → Abgleich mit dem Text → Prosodieanalyse → kindgerechte Rückmeldung. Die Aufnahme bleibt auf dem Gerät
und wird nach der Auswertung verworfen; gespeichert werden nur Wörter und Zahlen.

| Spezifikation | Umsetzung in der App | Grenze |
|---|---|---|
| 1 Audioerfassung | Mikrofon über Web Audio, Geräte-Abtastrate (iPad 48 kHz), intern auf 16 kHz für die Analyse; Rauschunterdrückung des Geräts, Hochpassfilter 70 Hz; Raumgeräusch wird im Countdown gemessen und als Rauschschwelle genutzt; langsame Pegelanpassung für die Worterkennung (die Browser-Pegelregelung bleibt aus, weil sie die gemessene Betonung glätten würde); Start/Stopp synchron zum Leseversuch | keine Datei-Speicherung (WAV/MP3) aus Datenschutzgründen; im Prosodie-Labor kann eine Aufnahme als WAV gespeichert werden |
| 2 Spracherkennung | Vosk (Kaldi) mit deutschem Modell, offline im Browser; Grammatik auf die Wörter des Textabschnitts beschränkt („Kalibrierung auf den Text“), „[unk]“ für Unverständliches | Modell nicht speziell auf Kinderstimmen trainiert; Whisper/wav2vec 2.0 sind für Echtzeit auf dem iPad zu groß; die Web Speech API schickt die Stimme an Apple-Server |
| 3 Abgleich | Wortgenaues Alignment mit Zeitstempeln (dynamische Programmierung über Wörter, Levenshtein mit Vertauschung); Wortfehlerrate (WER) und Lesegenauigkeit; Auslassung, Ersetzung, Vertauschung, Wiederholung, Selbstkorrektur, Einschub | ein nicht erkanntes Wort zählt nur dann als gelesen, wenn in der Lücke tatsächlich gesprochen wurde |
| 4 Aussprache | phonetische Ähnlichkeit (Kölner Phonetik + Levenshtein) zwischen erwartetem und erkanntem Wort; Erkennungssicherheit je Wort; Tonhöhe (YIN), Lautstärke und Dauer für Betonung und Stimmführung; Wörter mit Erlesefehlern werden **nicht** als Prosodie-Fehler gewertet | |
| 5 Pausen | Sprechpausen aus Signalpegel und Wortgrenzen, Abgleich mit den markierten Pausen (‖) und Sinneinheiten; störende Unterbrechungen (Stockungen ≥ 1 s) getrennt erfasst | |
| 6 Ausgabe | Punktzahl und Sterne gesamt und je Teilkompetenz der aktuellen Stufe, Hervorhebung im Text (grün gut, orange noch üben, blau gepunktet Wort üben), schwierige Wörter zum Antippen und Anhören; Figur zeigt die Bewegung zur Stelle | |
| 7 Technik | HTML/CSS/JavaScript ohne Server; Ergebnisse und Lernfortschritt im Gerät gespeichert | |
| 8 Herausforderungen | Rauschen: Countdown-Messung, Hochpass, Rauschunterdrückung, Kopfhörer-Mikrofon empfohlen; Aussprache/Dialekt: Toleranz über phonetische Ähnlichkeit (Schwelle 0,6) und Sicherheitsschwelle (0,6); unsichere Messungen werden nicht gewertet; Latenz: Streaming-Erkennung während des Lesens | Grenzwerte sind vorläufig und sollten mit echten Kinderaufnahmen kalibriert werden (Prosodie-Labor) |

Die Bewertung der Überprüfung erfolgt **ausschließlich automatisch**: Alle Teilkompetenzen der aktuellen Stufe zusammen
≥ 80 % schaltet (Variante A) die nächste Stufe frei. Die Lehrkraft sieht Ergebnisse, Lesegenauigkeit und Lernfortschritt
im Lehrkraft-Bereich ein, bewertet aber nicht selbst.

## Stand

- Figur gibt das Tempo vor; Lernstand wird pro Gerät im Browser gespeichert.
- Überprüfung (80 %-Schwelle) wird ausschließlich automatisch bewertet; die Lehrkraft sieht Ergebnisse und Lernfortschritt ein.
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
