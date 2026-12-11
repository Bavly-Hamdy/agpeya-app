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
    t = re.sub(r'(?s)<[^>]+>', ' ', html)
    t = t.replace('&nbsp;', ' ').replace('&rlm;', '').replace('&lrm;', '')
    t = re.sub(r'[ \t\u00a0]+', ' ', t)
    return re.sub(r'\n\s*\n+', '\n', t)

def w(s):
    return len(re.findall(r'[\u0621-\u064a]+', s))

mid = plain(fetch('https://st-takla.org/Agpeya/Agbeya_Midnight_.html'))

start = mid.find('قدوس الله', 40000)
end = mid.find('أبانا الذي في السموات', start)
block = mid[start:end]
print('الثلاث تقديسات في المصدر — كلمات بدون جملة الجسر:', w(block))
bridge_end = mid.find('أبانا الذي في السموات', start)
bridge = mid[bridge_end:bridge_end + 60]
print('جملة الجسر:', bridge.strip().replace('\n', ' '))
print('كلمات مع الجسر:', w(block) + w(bridge))

big = mid.find('التحليل الكبير')
if big >= 0:
    tail = mid[big:]
    print()
    print('التحليل الكبير — كلمات من عنوانه لآخر الصفحة:', w(tail))
    print('أول 200 حرف:', tail[:200].replace('\n', ' '))
