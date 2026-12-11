# -*- coding: utf-8 -*-
"""يسحب صفحات الأجبية من St-Takla (windows-1256) ويطبع أقسام الختام للمقارنة."""
import re
import subprocess
import sys

CANDIDATES = [
    ('midnight', [
        'https://st-takla.org/Agpeya/Agbeya_02_Midnight_.html',
        'https://st-takla.org/Agpeya/Agbeya_03_Midnight_.html',
        'https://st-takla.org/Agpeya/Agbeya_02_Midnight_Prayer_.html',
    ]),
    ('compline', [
        'https://st-takla.org/Agpeya/Agbeya_07_Compline_.html',
        'https://st-takla.org/Agpeya/Agbeya_08_Compline_.html',
        'https://st-takla.org/Agpeya/Agbeya_06_Compline_.html',
    ]),
]

def fetch(url):
    out = subprocess.run(['curl', '-sL', '--max-time', '40', url], capture_output=True)
    raw = out.stdout
    if not raw or b'<html' not in raw.lower():
        return None
    return raw.decode('windows-1256', errors='replace')

def plain(html):
    html = re.sub(r'(?is)<(script|style).*?</\1>', ' ', html)
    text = re.sub(r'(?s)<[^>]+>', ' ', html)
    text = text.replace('&nbsp;', ' ').replace('&rlm;', '').replace('&lrm;', '')
    text = re.sub(r'[ \t\u00a0]+', ' ', text)
    return re.sub(r'\n{2,}', '\n', text)

for hour, urls in CANDIDATES:
    print('########', hour)
    for u in urls:
        html = fetch(u)
        if html is None:
            print('  -- not found:', u)
            continue
        text = plain(html)
        print('  == %s | chars %d' % (u, len(text)))
        for needle in ('التحليل', 'السلام لك', 'الثلاث تقديسات', 'طلبة تصلى'):
            idx = text.find(needle)
            print('     %-16s %s' % (needle, 'at %d' % idx if idx >= 0 else 'not found'))
        break
