# -*- coding: utf-8 -*-
"""يستخرج من St-Takla: الثلاث تقديسات في نصف الليل، والتحليل في آخره، والسلام لك في صلاة النوم."""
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
    text = re.sub(r'\n\s*\n+', '\n', text)
    return text

def words(s):
    return len(re.findall(r'[\u0621-\u064a]+', s))

for label, url in (
    ('MIDNIGHT', 'https://st-takla.org/Agpeya/Agbeya_Midnight_.html'),
    ('COMPLINE', 'https://st-takla.org/Agpeya/Agbeya_12_Compline_.html'),
):
    html = fetch(url)
    text = plain(html)
    print('########', label, url, '| chars', len(text), '| words', words(text))
    for needle in ('الثلاث تقديسات', 'قدوس الله', 'التحليل', 'السلام لك', 'طلبة'):
        hits = [m.start() for m in re.finditer(needle, text)]
        print('   %-18s %s' % (needle, hits[:6] if hits else 'not found'))
    print()
