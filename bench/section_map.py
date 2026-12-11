import json
import sys
import os

path = sys.argv[1]
d = json.load(open(path))
h = d['hours'][0]
print('hour', h.get('id'), (h.get('name') or {}).get('ar'), 'sections', len(h.get('sections', [])))
for i, s in enumerate(h['sections']):
    t = (s.get('title') or {}).get('ar', '')
    paras = s.get('paragraphs') or []
    words = 0
    for p in paras:
        ar = p.get('ar') if isinstance(p, dict) else (p if isinstance(p, str) else '')
        words += len((ar or '').split())
    print('%2d | %-55s | paras %2d | words %4d' % (i, t[:55], len(paras), words))
