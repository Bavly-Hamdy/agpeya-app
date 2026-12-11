# -*- coding: utf-8 -*-
import re
import subprocess

def fetch(url):
    out = subprocess.run(['curl', '-sL', '--max-time', '30', url], capture_output=True)
    return out.stdout.decode('windows-1256', errors='replace') if out.stdout else ''

INDEXES = [
    'https://st-takla.org/Agpeya/index.html',
    'https://st-takla.org/Agpeya/',
    'https://st-takla.org/Agpeya/Agbeya_00_Index_.html',
    'https://st-takla.org/Agpeya/Agbeya_.html',
]
for u in INDEXES:
    html = fetch(u)
    print('%s -> chars %d' % (u, len(html)))
    if len(html) > 2000:
        links = sorted(set(re.findall(r'href="([^"]*(?:Agbeya|Agpeya)[^"]*\.html)"', html)))
        for l in links[:40]:
            print('   ', l)

print()
print('== probing numbered names:')
names = ['Midnight', 'Compline', 'Veil', 'Vespers', 'Sext', 'None', 'Terce', 'Prime']
for n in range(0, 10):
    for name in names:
        u = 'https://st-takla.org/Agpeya/Agbeya_%02d_%s_.html' % (n, name)
        out = subprocess.run(['curl', '-s', '-o', '/dev/null', '-w', '%{http_code}', '--max-time', '15', u], capture_output=True)
        code = out.stdout.decode()
        if code == '200':
            print('  200', u)
