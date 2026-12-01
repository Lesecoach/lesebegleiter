#!/usr/bin/env python3
"""Baut index.html und fino.html aus den Dateien in src/.
Aufruf im Repository-Ordner:  python3 tools/build.py"""
import json, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
src = root / "src"
HEAD = ('<!doctype html><html lang="de"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
        '<style>:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}'
        'body{margin:0;font-family:system-ui,sans-serif;font-size:14px}img{max-width:100%}'
        '[hidden]{display:none!important}</style></head><body>\n')
FOOT = '\n</body></html>\n'
texts = json.loads((src / "texts.json").read_text(encoding="utf-8"))
images = json.loads((src / "images.json").read_text(encoding="utf-8"))
app = (src / "app.html").read_text(encoding="utf-8")
app = app.replace("__TEXTS__", json.dumps(texts, ensure_ascii=False).replace("</", "<\\/"))
app = app.replace("__IMGS__", json.dumps(images))
(root / "index.html").write_text(HEAD + app + FOOT, encoding="utf-8")
(root / "fino.html").write_text(HEAD + (src / "fino.html").read_text(encoding="utf-8") + FOOT, encoding="utf-8")
print("index.html und fino.html gebaut.")
