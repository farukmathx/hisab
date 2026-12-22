#!/usr/bin/env python3
"""Builds the website: python3 build.py <app folder> <output folder> <supabase url> <publishable key>"""
import sys, os, shutil, json, hashlib
src, out, url, key = sys.argv[1:5]; here = os.path.dirname(os.path.abspath(__file__)); os.makedirs(out, exist_ok=True)
for f in os.listdir(src):
    if f.endswith('.js'): shutil.copy(os.path.join(src, f), out)
for f in ('auth.js', 'icon-192.png', 'icon-512.png', 'icon-mask.png', 'badge.png'): shutil.copy(os.path.join(here, f), out)
open(f'{out}/config.js', 'w').write('/* Public address and publishable key. Access is limited by the database rules, not by this key. */\nwindow.HISAB_CONFIG=' + json.dumps({'url': url, 'key': key}) + ';\n')
h = open(f'{src}/index.html', encoding='utf8').read()
h = h.replace('<link rel="stylesheet" href="https://fonts', '<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png"><meta name="theme-color" content="#0c1120"><meta name="robots" content="noindex"><link rel="stylesheet" href="https://fonts', 1)
h = h.replace('<script src="app.js">', '<script src="config.js"></script><script src="auth.js"></script><script src="app.js">'); open(f'{out}/index.html', 'w', encoding='utf8').write(h)
json.dump({'name': 'HISAB', 'short_name': 'HISAB', 'id': './', 'start_url': './', 'scope': './', 'display': 'standalone', 'background_color': '#0c1120', 'theme_color': '#0c1120', 'lang': 'bn', 'icons': [{'src': 'icon-192.png', 'sizes': '192x192', 'type': 'image/png'}, {'src': 'icon-512.png', 'sizes': '512x512', 'type': 'image/png'}, {'src': 'icon-mask.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}]}, open(f'{out}/manifest.webmanifest', 'w'))
v = hashlib.sha1(b''.join(open(f'{out}/{f}', 'rb').read() for f in sorted(os.listdir(out)) if f != 'sw.js')).hexdigest()[:10]
open(f'{out}/sw.js', 'w', encoding='utf8').write(open(f'{here}/sw.js', encoding='utf8').read().replace('__VERSION__', v)); open(f'{out}/.nojekyll', 'w').close(); print('built', v)
