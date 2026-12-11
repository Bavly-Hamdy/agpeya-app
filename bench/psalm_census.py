# -*- coding: utf-8 -*-
"""مقارنة مزامير ١١٩-١٢٣ مع التطبيق، وجرد كل المزامير في الأجبية."""
import json
import re
import sys

sys.path.insert(0, '/home/sandbox/work/agpeya-app/bench')
from psalm_pages import PAGES  # noqa: E402

TASHKEEL = re.compile('[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]')
HOURS = '/home/sandbox/work/agpeya-app/src/core/agpeya/hours/%s.json'


def norm(text):
    t = TASHKEEL.sub('', text or '')
    t = re.sub('[^\u0621-\u064a\u0660-\u0669 ]+', ' ', t)
    return [w for w in t.split() if w]


def load(hour):
    return json.load(open(HOURS % hour))['hours'][0]


def sec_text(sec):
    return '\n'.join((p.get('ar') or '').strip() for p in sec['paragraphs'])


mid = load('midnight')
# الخدمة الثانية: ٤٥-٥٤ مزامير ١١٩-١٢٨
print('== ترتيب الخدمة الثانية في التطبيق:')
for i in range(44, 61):
    s = mid['sections'][i]
    print('  %2d | %s' % (i, (s.get('title') or {}).get('ar', '')))

print()
print('== مقارنة مزامير ١١٩-١٢٣:')
import difflib
for psalm_no, app_index in ((119, 45), (120, 46), (121, 47), (122, 48), (123, 49)):
    app = sec_text(mid['sections'][app_index])
    page = PAGES[psalm_no]
    aw, pw = norm(app), norm(page)
    sm = difflib.SequenceMatcher(None, aw, pw)
    ops = [(t, ' '.join(aw[i1:i2]), ' '.join(pw[j1:j2])) for t, i1, i2, j1, j2 in sm.get_opcodes() if t != 'equal']
    same = not ops
    print('  مز %d (قسم %d): كلمات التطبيق %d، الصفحة %d | متطابق: %s' % (psalm_no, app_index, len(aw), len(pw), same))
    print('     التطبيق بينتهي بـ: %s' % ' '.join(aw[-2:]))
    print('     الصفحة بتنتهي بـ: %s' % ' '.join(pw[-2:]))
    for t, a, p in ops[:6]:
        print('     %-8s app[%s] page[%s]' % (t, a or '-', p or '-'))

print()
print('== جرد المزامير في كل الأجبية:')
import glob
total = 0
total_no_end = 0
for path in sorted(glob.glob('/home/sandbox/work/agpeya-app/src/core/agpeya/hours/*.json')):
    h = json.load(open(path))['hours'][0]
    n = 0
    no_end = 0
    for i, s in enumerate(h['sections']):
        t = (s.get('title') or {}).get('ar', '') or ''
        if t.startswith('المزمور') or t.startswith('من المزمور'):
            n += 1
            body = norm(sec_text(s))
            if not body or body[-1] not in ('هلليلويا', 'هللوييا'):
                no_end += 1
    total += n
    total_no_end += no_end
    print('  %-9s مزامير %3d | منها بلا «هلليلويا» في الآخر: %3d' % (h['id'], n, no_end))
print('  الإجمالي: %d مزمور، %d بلا «هلليلويا» في الآخر' % (total, total_no_end))

print()
print('== هل فيه «المجد للآب» جوه أي مزمور؟')
hits = 0
for path in sorted(glob.glob('/home/sandbox/work/agpeya-app/src/core/agpeya/hours/*.json')):
    h = json.load(open(path))['hours'][0]
    for i, s in enumerate(h['sections']):
        t = (s.get('title') or {}).get('ar', '') or ''
        if t.startswith('المزمور') or t.startswith('من المزمور'):
            if 'المجد للآب' in sec_text(s):
                hits += 1
                print('  %s [%d] %s' % (h['id'], i, t))
print('  عدد المزامير اللي فيها «المجد للآب»: %d' % hits)
