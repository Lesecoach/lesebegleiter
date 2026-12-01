#!/usr/bin/env python3
"""Baut index.html (App), figuren.html (Figuren-Vorschau) und labor.html (Prosodie-Labor) aus den Dateien in src/.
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
figcss, figjs = read("figures.css"), read("figures.js")

def inline(page: str) -> str:
    page = page.replace("/*__FIGCSS__*/", figcss).replace("/*__FIGJS__*/", figjs)
    if "__TEXTS__" in page:
        texts = json.loads(read("texts.json"))
        page = page.replace("__TEXTS__", json.dumps(texts, ensure_ascii=False).replace("</", "<\\/"))
    return page

pages = {"index.html": "app.html", "figuren.html": "figuren.html", "labor.html": "labor.html"}
for out, name in pages.items():
    body = inline(read(name))
    (root / out).write_text(HEAD + body + FOOT, encoding="utf-8")
    # Artefakt-Fassung (ohne eigenes Dokumentgerüst) für die Vorschau in Claude
    (root / "build").mkdir(exist_ok=True)
    (root / "build" / name).write_text(body, encoding="utf-8")
print("Gebaut:", ", ".join(pages))
