# -*- coding: utf-8 -*-
import re
import subprocess

def fetch(url):
    out = subprocess.run(['curl', '-sL', '--max-time', '40', url], capture_output=True)
    return out.stdout.decode('windows-1256', errors='replace') if out.stdout else ''

html = fetch('https://st-takla.org/Agpeya/Agbeya_01_Prime_.html')
print('prime page chars:', len(html))
links = sorted(set(re.findall(r'href="([^"]*Agbeya[^"]*\.html)"', html)))
for l in links:
    print(' ', l)
