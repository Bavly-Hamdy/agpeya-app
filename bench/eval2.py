import json,math,struct,sys
import numpy as np
sys.path.insert(0,'.')
from build_corpus import normalize, tokenize, SYN
U=json.load(open('uniq.json')); Q=json.load(open('queries.json'))
N=len(U)
for d in U:
    d['title_flat']=' '.join(d['titles'])
    d['tokens2']=d['tokens']+tokenize(d['title_flat'])*3
    d['flat2']=d['flat']+' '+normalize(d['title_flat'])
K1,B=1.2,0.75
postings={}
for i,d in enumerate(U):
    for t in d['tokens2']:
        postings.setdefault(t,{}).setdefault(i,0)
        postings[t][i]+=1
avg=sum(len(d['tokens2']) for d in U)/N
LENS=[len(d['tokens2']) for d in U]
FULL=0.85+0.15*(np.minimum([len(d['tokens']) for d in U],60)/60)
def rank_bm25(q):
    terms=tokenize(q)
    sc=np.zeros(N)
    for term in terms:
        vs=SYN.get(term,[term]); w=1/len(vs)
        for v in vs:
            b=postings.get(v)
            if not b: continue
            df=len(b); idf=math.log(1+(N-df+0.5)/(df+0.5))
            for i,tf in b.items():
                norm=tf+K1*(1-B+B*LENS[i]/avg)
                sc[i]+=idf*(tf*(K1+1)/norm)*w
    nq=normalize(q)
    if len(nq)>=4:
        for i,d in enumerate(U):
            if nq in d['flat2']: sc[i]+=6
    sc=sc*FULL
    order=[int(i) for i in np.argsort(-sc) if sc[i]>0]
    return [i for i in order if len(U[i]['tokens'])>3]+[i for i in order if len(U[i]['tokens'])<=3]
from tokenizers import Tokenizer
tok=Tokenizer.from_file('/tmp/m2v/zarra_int8-tokenizer.json')
with open('/tmp/m2v/zarra_int8-model.safetensors','rb') as f:
    n=struct.unpack('<Q',f.read(8))[0]; hdr=json.loads(f.read(n)); off=hdr['embeddings']['data_offsets']
    f.seek(8+n+off[0]); raw=f.read(off[1]-off[0])
W=np.frombuffer(raw,dtype=np.int8).reshape(249999,256).astype(np.float32)
def embed(texts):
    out=np.zeros((len(texts),256),dtype=np.float32)
    for i,e in enumerate(tok.encode_batch(texts)):
        t=[x for x in e.ids if x<249999]
        if t: out[i]=W[t].mean(0)
    nn=np.linalg.norm(out,axis=1,keepdims=True)
    return out/(nn+1e-9)
E_body=embed([d['ar'] or d['en'] for d in U])
E_titled=embed([(d['title_flat']+' '+(d['ar'] or d['en'])).strip() for d in U])
def rank_sem(q,E):
    v=embed([q])[0]; return [int(i) for i in np.argsort(-(E@v))]
def rrf(a,b,k=60):
    sc={}
    for lst in (a,b):
        for r,i in enumerate(lst): sc[i]=sc.get(i,0)+1/(k+r+1)
    return [i for i in sorted(sc,key=lambda x:-sc[x])]
titles=[set(d['titles']) for d in U]
h1=lambda o,g: bool(o) and bool(titles[o[0]]&set(g))
h3=lambda o,g: any(titles[i]&set(g) for i in o[:3])
rows=[]
for q,fam,gold in Q:
    rb=rank_bm25(q); rs=rank_sem(q,E_body); rst=rank_sem(q,E_titled)
    rh=rrf(rb,rs); rht=rrf(rb,rst)
    rows.append((q,fam,gold,rb,rs,rst,rh,rht))
    print(f'{fam:5s} {q[:38]:38s} bm25 {h1(rb,gold)}/{h3(rb,gold)} sem {h1(rs,gold)}/{h3(rs,gold)} semT {h1(rst,gold)}/{h3(rst,gold)} hybT {h1(rht,gold)}/{h3(rht,gold)}')
print()
def s(idx,name):
    for fam in ('ref','state'):
        rs=[r for r in rows if r[1]==fam]
        print(f'{name:24s} {fam:6s} hit@1 {sum(h1(r[idx],r[2]) for r in rs):2d}/{len(rs)}  hit@3 {sum(h3(r[idx],r[2]) for r in rs):2d}/{len(rs)}')
    print(f'{name:24s} all    hit@1 {sum(h1(r[idx],r[2]) for r in rows):2d}/{len(rows)}  hit@3 {sum(h3(r[idx],r[2]) for r in rows):2d}/{len(rows)}')
for idx,name in ((3,'BM25 + titles'),(4,'static (body)'),(5,'static (title+body)'),(6,'hybrid RRF body'),(7,'hybrid RRF title+body')):
    s(idx,name); print()
