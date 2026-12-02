#!/usr/bin/env python3
"""Baut index.html (App), figuren.html (Figuren-Vorschau) labor.html (Prosodie-Labor) und stimmen.html (Stimmproben) aus den Dateien in src/.
Aufruf im Repository-Ordner:  python3 tools/build.py"""
import json, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
src = root / "src"
HEAD = ('<!doctype html><html lang="de"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
        '<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-180.png">'
        '<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">'
        '<meta name="apple-mobile-web-app-title" content="Lesebegleiter"><meta name="theme-color" content="#2b67c6">'
        '<style>:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}'
        'body{margin:0;font-family:system-ui,sans-serif;font-size:14px}img{max-width:100%}'
        '[hidden]{display:none!important}</style></head><body>\n')
FOOT = '\n</body></html>\n'
read = lambda n: (src / n).read_text(encoding="utf-8")
figcss, figjs, linesjs, prosodyjs = read("figures.css"), read("figures.js"), read("lines.js"), read("prosody.js")

def inline(page: str) -> str:
    page = page.replace("/*__FIGCSS__*/", figcss).replace("/*__FIGJS__*/", figjs).replace("/*__LINESJS__*/", linesjs).replace("/*__PROSODYJS__*/", prosodyjs)
    if "__TEXTS__" in page:
        texts = json.loads(read("texts.json"))
        page = page.replace("__TEXTS__", json.dumps(texts, ensure_ascii=False).replace("</", "<\\/"))
    return page

import base64
def samples(embed: bool) -> str:
    meta_file = root / "audio" / "proben" / "voices.json"
    if not meta_file.exists():
        return "{}"
    meta = json.loads(meta_file.read_text(encoding="utf-8"))
    for k, v in meta.items():
        mp3 = root / "audio" / "proben" / f"{k}.mp3"
        v["src"] = ("data:audio/mpeg;base64," + base64.b64encode(mp3.read_bytes()).decode()) if embed else f"audio/proben/{k}.mp3"
    return json.dumps(meta, ensure_ascii=False)

def narr(embed: bool) -> str:
    f = root / "audio" / "proben" / "erzaehler.json"
    if not f.exists():
        return '{"text":"","voices":{}}'
    d = json.loads(f.read_text(encoding="utf-8"))
    for k, v in d["voices"].items():
        mp3 = root / "audio" / "proben" / f"{k}.mp3"
        v["src"] = ("data:audio/mpeg;base64," + base64.b64encode(mp3.read_bytes()).decode()) if embed else f"audio/proben/{k}.mp3"
        al = root / "audio" / "proben" / f"{k}.json"
        v["alignment"] = json.loads(al.read_text(encoding="utf-8")) if al.exists() else None
    return json.dumps(d, ensure_ascii=False)

pages = {"index.html": "app.html", "figuren.html": "figuren.html", "labor.html": "labor.html", "stimmen.html": "stimmen.html", "erzaehler.html": "erzaehler.html"}
(root / "build").mkdir(exist_ok=True)
for out, name in pages.items():
    body = inline(read(name))
    # Seite für GitHub Pages (Audio als Dateien) …
    (root / out).write_text(HEAD + body.replace("__SAMPLES__", samples(False)).replace("__NARR__", narr(False)) + FOOT, encoding="utf-8")
    # … und Artefakt-Fassung für die Vorschau in Claude (Audio eingebettet, ohne Dokumentgerüst)
    (root / "build" / name).write_text(body.replace("__SAMPLES__", samples(True)).replace("__NARR__", narr(True)), encoding="utf-8")
print("Gebaut:", ", ".join(pages))
