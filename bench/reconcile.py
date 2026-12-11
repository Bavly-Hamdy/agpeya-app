# -*- coding: utf-8 -*-
import json
import glob
import os

HOURS = '/home/sandbox/work/agpeya-app/src/core/agpeya/hours'
data = {}
for path in sorted(glob.glob(HOURS + '/*.json')):
    d = json.load(open(path))
    data[d['hours'][0]['id']] = d['hours'][0]

def words(s):
    return len((s or '').split())

def section_text(sec):
    return '\n'.join((p.get('ar') or '').strip() for p in sec['paragraphs'])

print('== كل قسم اسمه «الثلاث تقديسات» في التطبيق:')
for hid, h in data.items():
    for i, s in enumerate(h['sections']):
        t = (s.get('title') or {}).get('ar', '')
        if t and 'الثلاث تقديسات' in t:
            print('  %s [%d] %s | paras %d | words %d' % (hid, i, t, len(s['paragraphs']), words(section_text(s))))

print()
print('== هل نص «قدوس الله، قدوس القوى» موجود في نصف الليل؟')
for hid in ('midnight',):
    h = data[hid]
    for i, s in enumerate(h['sections']):
        body = section_text(s)
        if 'قدوس الله' in body or 'الحي الذي لا يموت' in body:
            print('  موجود في %s [%d] %s' % (hid, i, (s.get('title') or {}).get('ar', '')))
    else:
        print('  (بحثنا في %d قسم)' % len(h['sections']))

print()
print('== نص قسم «الثلاث تقديسات» كامل من صلاة النوم (للمقارنة):')
c = data['compline']
for i, s in enumerate(c['sections']):
    if 'الثلاث تقديسات' in ((s.get('title') or {}).get('ar') or ''):
        for j, p in enumerate(s['paragraphs']):
            print('  (%d) %s' % (j, (p.get('ar') or '').strip()))

print()
print('== أطول قسم «التحليل» في كل ساعة:')
for hid, h in data.items():
    best = None
    for i, s in enumerate(h['sections']):
        t = (s.get('title') or {}).get('ar', '')
        if t and 'تحليل' in t:
            w = words(section_text(s))
            if best is None or w > best[1]:
                best = (i, w, t, len(s['paragraphs']))
    if best:
        print('  %-9s [%d] %s | paras %d | words %d' % (hid, best[0], best[2], best[3], best[1]))

print()
print('== «السلام لك» في النوم وفي ستار الظلمة:')
for hid in ('compline', 'veil'):
    h = data[hid]
    for i, s in enumerate(h['sections']):
        if 'السلام لك' in ((s.get('title') or {}).get('ar') or ''):
            print('  %s [%d] paras %d words %d' % (hid, i, len(s['paragraphs']), words(section_text(s))))

print()
print('== مقارنة: هل «قدوس قدوس قدوس» هو نفسه «الثلاث تقديسات»؟')
q = None
for i, s in enumerate(data['midnight']['sections']):
    if (s.get('title') or {}).get('ar', '').startswith('قدوس قدوس'):
        q = section_text(s)
        break
t3 = None
for i, s in enumerate(c['sections']):
    if 'الثلاث تقديسات' in ((s.get('title') or {}).get('ar') or ''):
        t3 = section_text(s)
        break
print('  متطابقان؟', q == t3)
print('  كلمات قدوس قدوس قدوس:', words(q), '| كلمات الثلاث تقديسات:', words(t3))
