# Vosk im Browser

- `vosk.js`: [vosk-browser](https://github.com/ccoreilly/vosk-browser) 0.0.8 (Apache-2.0), unverändert aus dem npm-Paket.
- Modell: `models/vosk-model-small-de-0.15.tar.gz` – deutsches Modell von [alphacephei.com/vosk/models](https://alphacephei.com/vosk/models)
  (Apache-2.0, siehe `models/vosk-model-small-de-0.15.COPYING`), als .tar.gz neu gepackt.

Die Spracherkennung läuft vollständig im Browser; Audio verlässt das Gerät nicht.
Die App gibt Vosk nur die Wörter des aktuellen Textabschnitts als Grammatik vor.
