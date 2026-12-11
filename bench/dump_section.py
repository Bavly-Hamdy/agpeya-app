"""يطبع نص قسم من الأجبية كما هو في التطبيق، فقرة فقرة، للمقارنة مع صورة الصفحة.

الاستخدام:
  python3 bench/dump_section.py <hour> <index> [<index> ...]
  python3 bench/dump_section.py midnight 40 41 42 43 > /downloads/photos-prep/midnight-watch1-end.txt
"""
import json
import sys

HOURS = '/home/sandbox/work/agpeya-app/src/core/agpeya/hours/%s.json'

def main():
    if len(sys.argv) < 3:
        print(__doc__)
        return 1
    hour = sys.argv[1]
    indexes = [int(x) for x in sys.argv[2:]]
    d = json.load(open(HOURS % hour))
    h = d['hours'][0]
    print('# %s — %s' % (h.get('id'), (h.get('name') or {}).get('ar')))
    for i in indexes:
        s = h['sections'][i]
        title = (s.get('title') or {}).get('ar', '')
        print()
        print('## [%d] %s' % (i, title))
        for j, p in enumerate(s.get('paragraphs') or []):
            ar = p.get('ar') if isinstance(p, dict) else (p if isinstance(p, str) else '')
            en = p.get('en') if isinstance(p, dict) else None
            print('(%d) %s' % (j, (ar or '').strip()))
            if en:
                print('    [en] %s' % en.strip())
    return 0

if __name__ == '__main__':
    raise SystemExit(main())
