# -*- coding: utf-8 -*-
import json
import glob
import re

strip = re.compile('[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]')
counts = {'هلليلويا': 0, 'المجد لك يا محب البشر': 0, 'أخرى': 0, 'فاضية': 0}
others = []

for path in sorted(glob.glob('/home/sandbox/work/agpeya-app/src/core/agpeya/hours/*.json')):
    h = json.load(open(path))['hours'][0]
    for i, s in enumerate(h['sections']):
        t = (s.get('title') or {}).get('ar', '') or ''
        if not (t.startswith('المزمور') or t.startswith('من المزمور')):
            continue
        body = ' '.join(strip.sub('', (p.get('ar') or '')) for p in s['paragraphs'])
        words = body.split()
        if not words:
            counts['فاضية'] += 1
            continue
        tail = ' '.join(words[-6:])
        if 'هلليل' in tail or 'هللوي' in tail:
            counts['هلليلويا'] += 1
        elif 'المجد لك يا محب البشر' in tail:
            counts['المجد لك يا محب البشر'] += 1
        else:
            counts['أخرى'] += 1
            others.append('%s [%d] %s -> %s' % (h['id'], i, t[:40], tail[-40:]))

print(counts)
print()
for o in others:
    print(' ', o)
