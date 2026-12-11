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
i = mid.find('تحليل الكهنة بعد صلاة نصف الليل')
print('موضع العنوان:', i)
if i >= 0:
    start = mid.rfind('التحليل الكبير', 0, i)
    tail = mid[start:]
    print('كلمات التحليل الكبير من عنوانه لآخر الصفحة:', w(tail))
    print('فقرات (أسطر) في القسم:', len([l for l in tail.split('\n') if w(l) > 3]))
    print()
    print('أول 900 حرف:')
    print(tail[:900])
