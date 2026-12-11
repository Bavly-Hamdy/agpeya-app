import json,math,sys
import numpy as np
sys.path.insert(0,'.')
from build_corpus import normalize, tokenize, SYN
U=json.load(open('uniq.json')); Q=json.load(open('queries.json'))
N=len(U)
for d in U:
    d['title_flat']=' '.join(d['titles'])
    d['tokens2']=d['tokens']+tokenize(d['title_flat'])*3
    d['hay']=d['flat']+' '+normalize(d['title_flat'])
K1,B=1.2,0.75
postings={}
for i,d in enumerate(U):
    for t in d['tokens2']:
        postings.setdefault(t,{}).setdefault(i,0); postings[t][i]+=1
avg=sum(len(d['tokens2']) for d in U)/N; LENS=[len(d['tokens2']) for d in U]
BODY=[len(d['tokens']) for d in U]; FULL=0.85+0.15*(np.minimum(BODY,60)/60)
# كلمات عامية -> كلمات الأجبية
COLLOQ={
 'زهق':['تعب','باطل','ياس','ملل'],'زهقان':['تعب','باطل','ياس'],'مليت':['تعب','باطل','ياس'],
 'مضايق':['حزن','ظلم','ضيق','كرب'],'ضايق':['حزن','ضيق','كرب'],'جرح':['جرح','ظلم','حزن'],
 'جرحني':['جرح','ظلم','حزن'],'خايف':['خوف','رهب','خشي'],'قلق':['خوف','جزع','رهب'],
 'قلقان':['خوف','جزع'],'مرعوب':['خوف','رهب'],'مش':['لا'],'قادر':['ضعف','قوه'],
 'تعبان':['تعب','ضعف','وهن'],'عيا':['تعب','ضعف'],'ضعيف':['ضعف','وهن'],
 'وحيد':['وحد','تنساني','معي'],'لوحدي':['وحد','تنساني'],'متروك':['تركتني','تنساني','معي'],
 'راحة':['راحه','نيح','استرح'],'ارتاح':['راحه','نيح','استرح'],'مرتاح':['راحه','سكين'],
 'حماية':['حفظ','حراس','ملجا','ستر'],'يحميني':['حفظ','حراس','ملجا'],'حمايه':['حفظ','ملجا'],
 'ارشاد':['ارشد','هدايه','علمني','فهمني'],'ارشدني':['ارشد','هدايه','علمني'],'محتار':['حيره','ارشد','هدايه'],
 'انام':['نوم','فراش','ليل'],'نوم':['نوم','فراش'],'سهران':['سهر','ليل','فراش'],
 'مبسوط':['فرح','بهج','سرور'],'فرحان':['فرح','بهج','سرور'],'سعيد':['فرح','بهج'],
 'ممتن':['شكر','حمد'],'اتوب':['توب','ندم'],'توبة':['توب','ندم'],'رجوع':['رجوع','توب'],
 'ذنب':['ذنب','خطي','اثم'],'غلط':['خطي','ذنب'],'اغفر':['اغفر','صفح','غفر'],
}
def expand_all(term):
    out=list(SYN.get(term,[term]))
    for c in COLLOQ.get(term,[]):
        if c not in out: out.append(c)
    return out
def rank_bm25(q, use_colloq=True):
    sc=np.zeros(N)
    for term in tokenize(q):
        vs=expand_all(term) if use_colloq else SYN.get(term,[term])
        w=1/len(vs)
        for v in vs:
            b=postings.get(v)
            if not b: continue
            df=len(b); idf=math.log(1+(N-df+0.5)/(df+0.5))
            for i,tf in b.items():
                norm=tf+K1*(1-B+B*LENS[i]/avg); sc[i]+=idf*(tf*(K1+1)/norm)*w
    nq=normalize(q)
    if len(nq)>=4:
        for i,d in enumerate(U):
            if nq in d['hay']: sc[i]+=6
    sc*=FULL
    o=[int(i) for i in np.argsort(-sc) if sc[i]>0]
    return [i for i in o if BODY[i]>3]+[i for i in o if BODY[i]<=3]
titles=[set(d['titles']) for d in U]
h1=lambda o,g: bool(o) and bool(titles[o[0]]&set(g))
h3=lambda o,g: any(titles[i]&set(g) for i in o[:3])
tot={'base':[0,0],'colloq':[0,0]}
for q,fam,gold in Q:
    a=rank_bm25(q,False); b=rank_bm25(q,True)
    print(f'{fam:5s} {q[:36]:36s} base {h1(a,gold)}/{h3(a,gold)}  +عامية {h1(b,gold)}/{h3(b,gold)}')
    for name,o in (('base',a),('colloq',b)):
        tot[name][0]+=h1(o,gold); tot[name][1]+=h3(o,gold)
print()
for fam in ('ref','state'):
    qs=[(q,g) for q,f,g in Q if f==fam]
    for name,use in (('base',False),('+colloq',True)):
        a=sum(h1(rank_bm25(q,use),g) for q,g in qs); b=sum(h3(rank_bm25(q,use),g) for q,g in qs)
        print(f'{fam:6s} {name:8s} hit@1 {a:2d}/{len(qs)}  hit@3 {b:2d}/{len(qs)}')
