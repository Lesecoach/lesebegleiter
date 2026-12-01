#!/usr/bin/env python3
"""KI-Stimmen für den Lesebegleiter über ElevenLabs erzeugen.

Der API-Schlüssel steht nie im Repository. Er kommt entweder
  - aus der Umgebungsvariablen ELEVENLABS_API_KEY oder
  - als „Network secret“ der Cloud-Umgebung (wird dann automatisch mitgeschickt).

Aufrufe (im Repository-Ordner):
  python3 tools/tts.py check                 # Zugang und Kontingent prüfen
  python3 tools/tts.py voices                # deutschsprachig geeignete Stimmen auflisten
  python3 tools/tts.py samples               # Stimmproben je Figur nach audio/proben/
"""
import json, os, sys, base64, pathlib, urllib.request, urllib.error

API = "https://api.elevenlabs.io"
MODEL = "eleven_multilingual_v2"
ROOT = pathlib.Path(__file__).resolve().parent.parent
KEY = os.environ.get("ELEVENLABS_API_KEY", "")

def call(path, body=None, method=None):
    headers = {"Accept": "application/json"}
    if KEY:
        headers["xi-api-key"] = KEY
    data = None
    if body is not None:
        data = json.dumps(body).encode()
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(API + path, data=data, headers=headers, method=method or ("POST" if data else "GET"))
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            return json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        msg = e.read().decode(errors="replace")[:400]
        sys.exit(f"ElevenLabs antwortet mit HTTP {e.code}: {msg}")

def check():
    u = call("/v1/user/subscription")
    used, limit = u.get("character_count"), u.get("character_limit")
    print(f"Zugang ok · Tarif: {u.get('tier')} · verbraucht {used} von {limit} Zeichen")

def voices():
    v = call("/v2/voices?page_size=100")
    for x in v.get("voices", []):
        lab = x.get("labels") or {}
        print(f"{x['voice_id']}  {x['name']:<28} {lab.get('gender','')}/{lab.get('age','')}/{lab.get('accent','')}  {x.get('category','')}")

# Ein Probesatz je Figur, wie er in der App vorkommt.
SAMPLE = {
    "dog":     "Hallo! Ich bin Fino, dein Lesebegleiter! Wenn ich Männchen mache, sagst du dieses Wort etwas stärker.",
    "lion":    "Hallo! Ich bin Fiete, dein Lesebegleiter! Wenn ich mich kurz hinsetze, machst du eine kleine Pause.",
    "car":     "Hallo! Ich bin Ferri, dein Lesebegleiter! Wenn ich eine Rampe hochfahre, geht deine Stimme nach oben.",
    "dragon":  "Hallo! Ich bin Frido, dein Lesebegleiter! Wenn ich Feuer speie, sagst du dieses Wort etwas stärker.",
    "fairy":   "Hallo! Ich bin Feli, deine Lesebegleiterin! Wenn ich mit meinem Zauberstab zaubere, sagst du dieses Wort etwas stärker.",
    "unicorn": "Hallo! Ich bin Funkel, dein Lesebegleiter! Wenn ich den Regenbogen hinuntergaloppiere, geht deine Stimme nach unten.",
}

def tts(voice_id, text, out_mp3, settings=None):
    body = {"text": text, "model_id": MODEL, "language_code": "de",
            "voice_settings": settings or {"stability": 0.5, "similarity_boost": 0.75, "style": 0.3, "use_speaker_boost": True}}
    r = call(f"/v1/text-to-speech/{voice_id}/with-timestamps?output_format=mp3_44100_64", body)
    out_mp3.parent.mkdir(parents=True, exist_ok=True)
    out_mp3.write_bytes(base64.b64decode(r["audio_base64"]))
    (out_mp3.with_suffix(".json")).write_text(json.dumps(r.get("alignment") or {}, ensure_ascii=False), encoding="utf-8")
    return len(text)

def samples(plan_file):
    plan = json.loads(pathlib.Path(plan_file).read_text(encoding="utf-8"))  # {"dog": ["voice_id", ...], ...}
    used = 0
    for fig, ids in plan.items():
        for n, vid in enumerate(ids, 1):
            used += tts(vid, SAMPLE[fig], ROOT / "audio" / "proben" / f"{fig}-{n}.mp3")
            print(f"{fig}-{n}.mp3 erzeugt")
    print(f"{used} Zeichen verbraucht")

if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "check"
    if cmd == "check": check()
    elif cmd == "voices": voices()
    elif cmd == "samples": samples(sys.argv[2] if len(sys.argv) > 2 else str(ROOT / "tools" / "voice-plan.json"))
    else: sys.exit(__doc__)
