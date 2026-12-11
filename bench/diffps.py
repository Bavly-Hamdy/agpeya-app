import json,sys,re,difflib,os
BASE=os.path.expanduser('~/work/agpeya-app')
DIA=re.compile(r'[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]')
PUN=re.compile(r'[.,;:!?؟،؛«»"\'()\[\]\-–—…]')
def norm(s):
    s=DIA.sub('',s)
    s=PUN.sub(' ',s)
    s=re.sub(r'\s+',' ',s).strip()
    return s
def apptext(sec):
    hour, sid = (sec.split(':',1)+[None])[:2] if ':' in sec else ('terce',sec)
    d=json.load(open(f'{BASE}/src/core/agpeya/hours/{hour}.json',encoding='utf-8'))
    h=d['hours'][0]
    sid = sec.split(':',1)[1] if ':' in sec else sec
    for s in h['sections']:
        if s['id']==sid:
            return ' '.join(p.get('ar') or '' for p in s['paragraphs'])
    raise SystemExit('no section '+sec)
def diff(sec,pagefile,label):
    page=open(pagefile,encoding='utf-8').read()
    a=norm(apptext(sec)).split()
    p=norm(page).split()
    sm=difflib.SequenceMatcher(None,a,p,autojunk=False)
    print(f'--- {label} [{sec}]  app {len(a)} words / page {len(p)} words  ratio {sm.ratio():.3f}')
    n=0
    for tag,i1,i2,j1,j2 in sm.get_opcodes():
        if tag=='equal': continue
        n+=1
        print(f'  {tag}: app[{" ".join(a[i1:i2])}]  page[{" ".join(p[j1:j2])}]')
    if n==0: print('  IDENTICAL (after removing tashkeel/punctuation)')
    print()
for arg in sys.argv[1:]:
    sec,pagefile,label=arg.split('|')
    diff(sec,pagefile,label)
