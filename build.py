#!/usr/bin/env python3
"""Mirror the published Framer site into ./docs for GitHub Pages.

- downloads every page listed in sitemap.xml (+ the 404 page)
- downloads all framerusercontent.com files (JS chunks, images, fonts, video)
  and rewrites their URLs to /_fu/...
- rewrites video.luka.md URLs to /video/...
- injects /_luka/luka.js (English language + form handling)
"""
import os, re, sys, json, shutil, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor

SRC = (sys.argv[1] if len(sys.argv) > 1 else os.environ.get("SRC", "https://luka.md")).rstrip("/")
OUT = "docs"
FU = "https://framerusercontent.com/"
UA = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 Chrome/124 Safari/537.36"}

def get(url, binary=False):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=60) as r:
        data = r.read()
        return (data if binary else data.decode("utf-8")), r.status

URL_RE = re.compile(r"https://framerusercontent\.com/[^\"'`\s\\)<>,]+")
REL_IMPORT_RE = re.compile(r"""["'`](\.{1,2}/[\w.\-/]+?\.m?js)["'`]""")

def fu_path(url):
    p = urllib.parse.urlparse(url).path
    return os.path.join(OUT, "_fu", p.lstrip("/"))

def rewrite(text):
    text = text.replace(FU, "/_fu/")
    text = re.sub(r"https?://video\.luka\.md/", "/video/", text)
    # home carousel: the bubbles jar video was replaced with the BYD car video
    text = text.replace("https://cdn.midjourney.com/video/1eb1a294-a817-45ab-ba4b-99a715b49847/1.mp4", "/video/byd.mp4")
    text = text.replace("/_fu/images/DhFEb3IvXG3A5fMMXAF23SMh7BE.png", "/video/byd.jpg")
    return text

# ---------- pages ----------
if os.path.exists(OUT):
    keep_video = os.path.join(OUT, "video")
    for name in os.listdir(OUT):
        if name in ("video", "CNAME"):
            continue
        p = os.path.join(OUT, name)
        shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)
os.makedirs(OUT, exist_ok=True)

sitemap, _ = get(SRC + "/sitemap.xml")
paths = sorted({urllib.parse.urlparse(u).path or "/" for u in re.findall(r"<loc>(.*?)</loc>", sitemap)} | {"/"})
print(f"{len(paths)} pages")

import time
V = str(int(time.time()))  # cache-busting: browsers fetch fresh scripts after every rebuild
INJECT = '<script src="/_luka/luka.js?v=' + V + '"></script><script src="/_luka/clients.js?v=' + V + '" defer></script>'
assets, chunks = set(), set()

def save_page(path, html):
    html = re.sub(r'<script[^>]*src="https://events\.framer\.com/[^"]*"[^>]*></script>', "", html)
    assets.update(u.split("?")[0].split("#")[0] for u in URL_RE.findall(html))
    html = rewrite(html)
    html = html.replace("</head>", INJECT + "</head>", 1)
    html = html.replace(SRC + "/", "/")
    dest = os.path.join(OUT, "index.html") if path == "/" else os.path.join(OUT, path.strip("/") + ".html")
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    with open(dest, "w", encoding="utf-8") as f:
        f.write(html)

def fetch_page(path):
    html, _ = get(SRC + path)
    save_page(path, html)
    return path

with ThreadPoolExecutor(8) as ex:
    for p in ex.map(fetch_page, paths):
        print("page", p)

try:
    req = urllib.request.Request(SRC + "/this-page-does-not-exist-404", headers=UA)
    urllib.request.urlopen(req, timeout=60)
except urllib.error.HTTPError as e:
    if e.code == 404:
        html = e.read().decode("utf-8")
        assets.update(u.split("?")[0] for u in URL_RE.findall(html))
        html = rewrite(html).replace("</head>", INJECT + "</head>", 1)
        open(os.path.join(OUT, "404.html"), "w", encoding="utf-8").write(html)
        print("page 404")

# ---------- assets (crawl JS recursively) ----------
done = set()

def fetch_asset(url):
    if url in done:
        return []
    done.add(url)
    if url.endswith("/") or "?" in url:
        return []
    dest = fu_path(url)
    try:
        data, _ = get(url, binary=True)
    except Exception as e:
        print("  FAIL", url, e)
        return []
    found = []
    if url.endswith((".mjs", ".js", ".css", ".json")):
        text = data.decode("utf-8", "replace")
        found += [u.split("?")[0].split("#")[0] for u in URL_RE.findall(text)]
        base = url.rsplit("/", 1)[0] + "/"
        for rel in REL_IMPORT_RE.findall(text):
            found.append(urllib.parse.urljoin(base, rel))
        data = rewrite(text).encode("utf-8")
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    with open(dest, "wb") as f:
        f.write(data)
    return found

queue = sorted(assets)
with ThreadPoolExecutor(12) as ex:
    while queue:
        batch = [u for u in dict.fromkeys(queue) if u not in done]
        queue = []
        for found in ex.map(fetch_asset, batch):
            queue += [u for u in found if u not in done]
print(f"{len(done)} assets")

# ---------- our own files ----------
shutil.copytree("src", os.path.join(OUT, "_luka"), dirs_exist_ok=True)
open(os.path.join(OUT, ".nojekyll"), "w").close()
cname = os.environ.get("CNAME", "")
if cname:
    open(os.path.join(OUT, "CNAME"), "w").write(cname + "\n")
print("done")
