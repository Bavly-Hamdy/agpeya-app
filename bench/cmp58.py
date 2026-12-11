import json
d = json.load(open('/home/sandbox/work/agpeya-app/src/core/agpeya/hours/midnight.json'))
s = d['hours'][0]['sections']

def txt(i):
    return '\n'.join((p.get('ar') or '').strip() for p in s[i]['paragraphs'])

for i in (41, 58, 80):
    print(i, s[i]['title']['ar'], '| paras', len(s[i]['paragraphs']), '| chars', len(txt(i)))
print('41==58:', txt(41) == txt(58), '| 58==80:', txt(58) == txt(80))
print()
print('--- section 58 text:')
for p in s[58]['paragraphs']:
    print('*', (p.get('ar') or '').strip())
