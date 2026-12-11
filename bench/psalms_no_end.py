# -*- coding: utf-8 -*-
import json
import glob

TASH = '[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]'
import re
strip = re.compile(TASH)

for path in sorted(glob.glob('/home/sandbox/work/agpeya-app/src/core/agpeya/hours/*.json')):
    h = json.load(open(path))['hours'][0]
    for i, s in enumerate(h['sections']):
        t = (s.get('title') or {}).get('ar', '') or ''
        if not (t.startswith('المزمور') or t.startswith('من المزمور')):
            continue
        body = '\n'.join((p.get('ar') or '') for p in s['paragraphs'])
        words = strip.sub('', body).split()
        tail = ' '.join(words[-2:]) if words else ''
        if 'هلليل' not in tail and 'هللوي' not in tail:
            print('%-9s [%2d] %-45s | آخر كلمتين: %s' % (h['id'], i, t[:45], tail))
