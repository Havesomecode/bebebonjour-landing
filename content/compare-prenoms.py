#!/usr/bin/env python3
"""Compare les pages prénoms deux à deux sur leur texte propre (histoire + idée d'annonce).
Usage : python3 content/compare-prenoms.py  (sortie 1 si deux pages dépassent le seuil)."""
import difflib, itertools, pathlib, sys

SEUIL = 0.6
textes = {}
for page in sorted((pathlib.Path(__file__).parent / 'prenoms').glob('*.md')):
    t = page.read_text()
    if "## D'où" in t and '## Une idée' in t:
        histoire = t.split("## D'où")[1].split('\n\n')[1]
        idee = t.split('## Une idée')[1].split('\n\n')[1]
        textes[page.name] = histoire + ' ' + idee
paires = sorted(((difflib.SequenceMatcher(None, a, b, autojunk=False).ratio(), x, y)
                 for (x, a), (y, b) in itertools.combinations(textes.items(), 2)), reverse=True)
for r, x, y in paires[:5]:
    print(f'{r:.2f} {x} {y}')
doublons = [p for p in paires if p[0] >= SEUIL]
print(f'{len(textes)} pages comparées, {len(doublons)} doublon(s)')
sys.exit(1 if doublons else 0)
