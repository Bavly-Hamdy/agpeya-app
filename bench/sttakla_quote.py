# -*- coding: utf-8 -*-
import re
import subprocess

def fetch(url):
    out = subprocess.run(['curl', '-sL', '--max-time', '60', url], capture_output=True)
    return out.stdout.decode('windows-1256', errors='replace') if out.stdout else ''

def plain(html):
    html = re.sub(r'(?is)<(script|style).*?</\1>', ' ', html)
    html = re.sub(r'(?i)<br\s*/?>', '\n', html)
    html = re.sub(r'(?i)</p>', '\n', html)
    text = re.sub(r'(?s)<[^>]+>', ' ', html)
    text = text.replace('&nbsp;', ' ').replace('&rlm;', '').replace('&lrm;', '')
    text = re.sub(r'[ \t\u00a0]+', ' ', text)
    return re.sub(r'\n\s*\n+', '\n', text)

def words(s):
    return len(re.findall(r'[\u0621-\u064a]+', s))

mid = plain(fetch('https://st-takla.org/Agpeya/Agbeya_Midnight_.html'))
comp = plain(fetch('https://st-takla.org/Agpeya/Agbeya_12_Compline_.html'))

print('===== MIDNIGHT: الثلاث تقديسات (الموضع الثاني، 50649) =====')
chunk = mid[50600:52600]
print(chunk[:1400])
print('... words in this window:', words(chunk))

print()
print('===== MIDNIGHT: ختام الساعة (التحليل) =====')
tail = mid[52900:]
print(tail[:2200])
print('... words from 52900 to end:', words(tail))

print()
print('===== COMPLINE: السلام لك =====')
chunk = comp[23300:25600]
print(chunk[:1600])
print('... words in this window:', words(chunk))
