#!/usr/bin/env python3
"""KI-Stimmen für den Lesebegleiter über ElevenLabs erzeugen.

Der API-Schlüssel steht nie im Repository. Er kommt entweder
  - aus der Umgebungsvariablen ELEVENLABS_API_KEY oder
  - als „Network secret“ der Cloud-Umgebung (wird dann automatisch mitgeschickt).

Aufrufe (im Repository-Ordner):
  python3 tools/tts.py check                 # Zugang und Kontingent prüfen
  python3 tools/tts.py voices                # deutschsprachig geeignete Stimmen auflisten
  python3 tools/tts.py samples               # Stimmproben je Figur nach audio/proben/
  python3 tools/tts.py lines [--dry]         # alle Figurensätze (src/lines.js) nach audio/figuren/<fig>/
                                             # nur neue oder geänderte Sätze werden erzeugt
  python3 tools/tts.py texts [--dry]         # Hörbeispiele aller Lesetexte (Erzählstimme) nach audio/texte/<text>/<teil>.mp3
                                             # dazu <teil>.json mit Start/Ende jedes Worts (für Figur und Worthilfe)
  python3 tools/tts.py calibrate             # genaue Kalibrierung in zwei Durchgängen (messen, dann gezielt anpassen):
                                             # Figuren -16 LUFS, Hörbeispiele -17 LUFS (nie lauter als die Figuren)
  python3 tools/tts.py normalize             # alle Audios auf einheitliche Lautheit (-16 LUFS) bringen;
                                             # Figurensätze zusätzlich ohne Stille am Anfang/Ende (Hörbeispiele nicht,
                                             # sonst stimmen die Wortzeiten nicht mehr)
"""
import json, os, re, sys, base64, hashlib, pathlib, subprocess, urllib.request, urllib.error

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

def lines(dry=False):
    voices = json.loads((ROOT / "tools" / "figure-voices.json").read_text(encoding="utf-8"))
    dump = subprocess.run(["node", "-e", "const {FIG_LINES,FIG}=require('./src/lines.js');"
                           "const o={};for(const f of Object.keys(FIG))o[f]=FIG_LINES(f);console.log(JSON.stringify(o))"],
                          cwd=ROOT, capture_output=True, text=True, check=True).stdout
    all_lines = json.loads(dump)
    man_file = ROOT / "audio" / "figuren" / "manifest.json"
    man = json.loads(man_file.read_text(encoding="utf-8")) if man_file.exists() else {}
    todo = []
    for fig, L in all_lines.items():
        vid = voices[fig]["voice_id"]
        for key, text in L.items():
            h = hashlib.sha1(f"{vid}|{MODEL}|{text}".encode()).hexdigest()[:12]
            if man.get(fig, {}).get(key) != h or not (ROOT / "audio" / "figuren" / fig / f"{key}.mp3").exists():
                todo.append((fig, key, text, vid, h))
    chars = sum(len(t[2]) for t in todo)
    print(f"{len(todo)} Sätze zu erzeugen, {chars} Zeichen")
    if dry:
        return
    for i, (fig, key, text, vid, h) in enumerate(todo, 1):
        out = ROOT / "audio" / "figuren" / fig / f"{key}.mp3"
        tts(vid, text, out, {"stability": 0.45, "similarity_boost": 0.8, "style": 0.35, "use_speaker_boost": True})
        out.with_suffix(".json").unlink(missing_ok=True)
        normalize_file(out, trim=True); calibrate_file(out, TARGET_LUFS)
        man.setdefault(fig, {})[key] = h
        man_file.write_text(json.dumps(man, indent=1, sort_keys=True), encoding="utf-8")   # nach jedem Satz sichern
        if i % 20 == 0 or i == len(todo):
            print(f"{i}/{len(todo)} fertig")

TARGET_LUFS = -16.0

def normalize_file(path, trim):
    """Lautheit angleichen (EBU R128, ffmpeg loudnorm); trim=True schneidet Stille am Anfang/Ende ab."""
    path = pathlib.Path(path)
    filt = "loudnorm=I=%s:TP=-2:LRA=11" % TARGET_LUFS
    if trim:
        filt = ("silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,"
                "areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse," + filt)
    tmp = path.with_suffix(".norm.mp3")
    try:
        subprocess.run(["ffmpeg", "-nostdin", "-loglevel", "error", "-y", "-i", str(path), "-af", filt,
                        "-ar", "44100", "-ac", "1", "-b:a", "64k", str(tmp)],
                       check=True, stdin=subprocess.DEVNULL, timeout=60)
        tmp.replace(path)
    finally:
        tmp.unlink(missing_ok=True)
    done = _done_list(); done[_rel(path)] = hashlib.sha1(path.read_bytes()).hexdigest()[:16]; _save_done(done)

NARR_LUFS = -17.0

def calibrate_file(path, target):
    """Zwei Durchgänge: Lautheit messen, dann mit festem Pegel (linear) auf den Zielwert bringen."""
    path = pathlib.Path(path)
    meas = subprocess.run(["ffmpeg", "-nostdin", "-hide_banner", "-i", str(path), "-af",
                           f"loudnorm=I={target}:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
                          capture_output=True, text=True, stdin=subprocess.DEVNULL, timeout=60).stderr
    m = json.loads(meas[meas.rindex("{"):meas.rindex("}")+1])
    filt = (f"loudnorm=I={target}:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
            f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    tmp = path.with_suffix(".norm.mp3")
    try:
        subprocess.run(["ffmpeg", "-nostdin", "-loglevel", "error", "-y", "-i", str(path), "-af", filt,
                        "-ar", "44100", "-ac", "1", "-b:a", "64k", str(tmp)], check=True, stdin=subprocess.DEVNULL, timeout=60)
        tmp.replace(path)
    finally:
        tmp.unlink(missing_ok=True)

def _measure(path):
    out = subprocess.run(["ffmpeg", "-nostdin", "-hide_banner", "-i", str(path), "-af", "volumedetect", "-f", "null", "-"],
                         capture_output=True, text=True, stdin=subprocess.DEVNULL, timeout=60).stderr
    mv = float(re.search(r"mean_volume:\s+(-?[\d.]+)", out).group(1))
    d = re.search(r"Duration: (\d+):(\d+):([\d.]+)", out)
    return mv, int(d.group(1))*3600 + int(d.group(2))*60 + float(d.group(3))

def match_short_clips(paths):
    """Sätze unter 3 s: loudnorm misst dort unzuverlässig. Sie werden über den mittleren Pegel an die
    längeren Figurensätze angeglichen (mit Begrenzer gegen Übersteuern)."""
    info = {p: _measure(p) for p in paths}
    longs = sorted(mv for mv, dur in info.values() if dur >= 3.2)
    if not longs: return 0
    ref = longs[len(longs)//2]; n = 0
    for p, (mv, dur) in info.items():
        if dur >= 3.2 or abs(ref - mv) < 0.8: continue
        tmp = p.with_suffix(".norm.mp3")
        try:
            subprocess.run(["ffmpeg", "-nostdin", "-loglevel", "error", "-y", "-i", str(p), "-af",
                            f"volume={ref-mv:.2f}dB,alimiter=limit=0.85:level=false", "-ar", "44100", "-ac", "1", "-b:a", "64k", str(tmp)],
                           check=True, stdin=subprocess.DEVNULL, timeout=60)
            tmp.replace(p); n += 1
        finally:
            tmp.unlink(missing_ok=True)
    return n

def calibrate_all():
    figs = sorted((ROOT / "audio" / "figuren").glob("*/*.mp3")) + sorted((ROOT / "audio" / "proben").glob("*.mp3"))
    texts = sorted((ROOT / "audio" / "texte").glob("*/*.mp3"))
    done = _done_list()
    for i, f in enumerate(figs + texts, 1):
        try: calibrate_file(f, TARGET_LUFS if f in figs else NARR_LUFS)
        except Exception as e: print(f"übersprungen: {_rel(f)} ({e})", flush=True); continue
        done[_rel(f)] = hashlib.sha1(f.read_bytes()).hexdigest()[:16]
        if i % 100 == 0: print(f"{i}/{len(figs)+len(texts)}", flush=True)
    n = match_short_clips([f for f in figs if f.parent.parent.name == "figuren"])
    for f in figs: done[_rel(f)] = hashlib.sha1(f.read_bytes()).hexdigest()[:16]
    _save_done(done)
    print(f"fertig: Figuren {TARGET_LUFS} LUFS ({n} kurze Sätze über den Mittelpegel angeglichen), Hörbeispiele {NARR_LUFS} LUFS", flush=True)

DONE_FILE = ROOT / "audio" / "normalized.json"
def _rel(path): return str(pathlib.Path(path).resolve().relative_to(ROOT))
def _done_list():
    try: return json.loads(DONE_FILE.read_text(encoding="utf-8")).get("files", {})
    except Exception: return {}
def _save_done(done): DONE_FILE.write_text(json.dumps({"lufs": TARGET_LUFS, "files": done}, indent=0, sort_keys=True), encoding="utf-8")

def normalize_all():
    """Alle Audios kalibrieren; bereits kalibrierte (unveränderte) Dateien werden übersprungen."""
    figs = sorted((ROOT / "audio" / "figuren").glob("*/*.mp3")) + sorted((ROOT / "audio" / "proben").glob("*.mp3"))
    texts = sorted((ROOT / "audio" / "texte").glob("*/*.mp3"))
    done = _done_list(); todo = []
    for f in figs + texts:
        if done.get(_rel(f)) != hashlib.sha1(f.read_bytes()).hexdigest()[:16]:
            todo.append((f, f in figs))
    print(f"{len(todo)} von {len(figs)+len(texts)} Dateien zu kalibrieren", flush=True)
    for i, (f, trim) in enumerate(todo, 1):
        try: normalize_file(f, trim=trim)
        except Exception as e: print(f"übersprungen: {_rel(f)} ({e})", flush=True)
        if i % 50 == 0 or i == len(todo): print(f"{i}/{len(todo)}", flush=True)
    print(f"fertig: alle Audios auf {TARGET_LUFS} LUFS", flush=True)

NARRATOR = {"voice_id": "hSzY2zmYNQPukJaIll7k", "name": "Carlotta"}

def slug(title):
    s = title.lower()
    for a, b in (("ä","ae"),("ö","oe"),("ü","ue"),("ß","ss")):
        s = s.replace(a, b)
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")

def parse_words(src):
    """Wörter wie parsePara() in der App: Markierungen weg, | und || gehören zum Wort davor."""
    words = []
    for tk in src.split():
        m = re.match(r"^(\|\|?)([^\w]*)$", tk)
        if m:
            if words and m.group(2):
                words[-1] += m.group(2).replace("**", "")
            continue
        t = re.sub(r"\*\*|[↗↘⇧⇩|]", "", tk)
        if t:
            words.append(t)
    return words

def to_tts(src):
    s = re.sub(r"\*\*|[↗↘⇧⇩]", "", src)
    s = re.sub(r"\s*\|\|?\s*", " ", s)
    return re.sub(r"\s+", " ", s).strip()

def word_times(words, al):
    chars = al.get("characters") or []
    st, en = al.get("character_start_times_seconds") or [], al.get("character_end_times_seconds") or []
    s = "".join(chars); pos = 0; out = []
    for w in words:
        i = s.find(w, pos)
        if i < 0:
            core = re.sub(r"[^\w]", "", w)
            i = s.find(core, pos) if core else -1
            w = core
        if i < 0:
            out.append(None); continue
        j = i + len(w) - 1
        out.append([round(st[i], 3), round(en[j], 3)])
        pos = j + 1
    return out

def texts(dry=False):
    data = json.loads((ROOT / "src" / "texts.json").read_text(encoding="utf-8"))
    man_file = ROOT / "audio" / "texte" / "manifest.json"
    man = json.loads(man_file.read_text(encoding="utf-8")) if man_file.exists() else {}
    vid = NARRATOR["voice_id"]; todo = []
    for t in data:
        sl = slug(t["title"])
        for pi, src in enumerate(t["paras"]):
            txt = to_tts(src)
            h = hashlib.sha1(f"{vid}|{MODEL}|{txt}".encode()).hexdigest()[:12]
            if man.get(sl, {}).get(str(pi)) != h or not (ROOT / "audio" / "texte" / sl / f"{pi}.mp3").exists():
                todo.append((sl, pi, src, txt, h))
    print(f"{len(todo)} Teile zu erzeugen, {sum(len(x[3]) for x in todo)} Zeichen")
    if dry:
        return
    for k, (sl, pi, src, txt, h) in enumerate(todo, 1):
        out = ROOT / "audio" / "texte" / sl / f"{pi}.mp3"
        tts(vid, txt, out, {"stability": 0.6, "similarity_boost": 0.8, "style": 0.25, "use_speaker_boost": True})
        calibrate_file(out, NARR_LUFS)
        al = json.loads(out.with_suffix(".json").read_text(encoding="utf-8"))
        words = parse_words(src)
        times = word_times(words, al)
        miss = sum(1 for x in times if x is None)
        out.with_suffix(".json").write_text(json.dumps({"words": words, "t": times}, ensure_ascii=False), encoding="utf-8")
        man.setdefault(sl, {})[str(pi)] = h
        man_file.write_text(json.dumps(man, indent=1, sort_keys=True), encoding="utf-8")
        print(f"{k}/{len(todo)} {sl} Teil {pi+1}" + (f" ({miss} Wörter ohne Zeit)" if miss else ""))

if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "check"
    if cmd == "check": check()
    elif cmd == "voices": voices()
    elif cmd == "samples": samples(sys.argv[2] if len(sys.argv) > 2 else str(ROOT / "tools" / "voice-plan.json"))
    elif cmd == "lines": lines("--dry" in sys.argv)
    elif cmd == "texts": texts("--dry" in sys.argv)
    elif cmd == "normalize": normalize_all()
    elif cmd == "calibrate": calibrate_all()
    elif cmd == "shortclips":
        figs = sorted((ROOT / "audio" / "figuren").glob("*/*.mp3")); n = match_short_clips(figs)
        done = _done_list()
        for f in figs: done[_rel(f)] = hashlib.sha1(f.read_bytes()).hexdigest()[:16]
        _save_done(done); print(f"{n} kurze Sätze angeglichen")
    else: sys.exit(__doc__)
