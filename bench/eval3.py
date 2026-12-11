import json,math,sys,time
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
BODY=[len(d['tokens']) for d in U]
FULL=0.85+0.15*(np.minimum(BODY,60)/60)
def rank_bm25(q):
    sc=np.zeros(N)
    for term in tokenize(q):
        vs=SYN.get(term,[term]); w=1/len(vs)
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
# --- transformer
import onnxruntime as ort
from tokenizers import Tokenizer
tk=Tokenizer.from_file('/tmp/m3v/tokenizer.json')
sess=ort.InferenceSession('/tmp/m3v/model_int8.onnx', ort.SessionOptions(), providers=['CPUExecutionProvider'])
def encode(texts, batch=16, maxlen=192):
    out=[]
    for k in range(0,len(texts),batch):
        chunk=texts[k:k+batch]
        encs=[tk.encode(t) for t in chunk]
        L=max(2,min(maxlen,max(len(e.ids) for e in encs)))
        ids=np.zeros((len(chunk),L),dtype=np.int64); mask=np.zeros((len(chunk),L),dtype=np.int64)
        for j,e in enumerate(encs):
            t=e.ids[:L]; ids[j,:len(t)]=t; mask[j,:len(t)]=1
        h=sess.run(None,{'input_ids':ids,'attention_mask':mask,'token_type_ids':np.zeros_like(ids)})[0]
        m=mask[...,None].astype(np.float32)
        v=(h*m).sum(1)/np.clip(m.sum(1),1,None)
        out.append(v)
    v=np.vstack(out)
    return v/(np.linalg.norm(v,axis=1,keepdims=True)+1e-9)
t0=time.time()
E=encode([(d['title_flat']+' '+d['ar']).strip() for d in U])
print('embed %d docs in %.1fs (%.0f ms/doc)'%(N,time.time()-t0,(time.time()-t0)*1000/N))
def rank_t(q):
    v=encode([q])[0]; return [int(i) for i in np.argsort(-(E@v))]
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
    rb=rank_bm25(q); rt=rank_t(q); rh=rrf(rb,rt)
    rows.append((q,fam,gold,rb,rt,rh))
    print(f'{fam:5s} {q[:34]:34s} bm25 {h1(rb,gold)}/{h3(rb,gold)} tf {h1(rt,gold)}/{h3(rt,gold)} hyb {h1(rh,gold)}/{h3(rh,gold)}')
def s(idx,name):
    for fam in ('ref','state'):
        rs=[r for r in rows if r[1]==fam]
        print(f'{name:20s} {fam:6s} hit@1 {sum(h1(r[idx],r[2]) for r in rs):2d}/{len(rs)} hit@3 {sum(h3(r[idx],r[2]) for r in rs):2d}/{len(rs)}')
    print(f'{name:20s} all    hit@1 {sum(h1(r[idx],r[2]) for r in rows):2d}/{len(rows)} hit@3 {sum(h3(r[idx],r[2]) for r in rows):2d}/{len(rows)}')
print()
for idx,name in ((3,'BM25+titles'),(4,'mMiniLM int8'),(5,'hybrid RRF')):
    s(idx,name); print()
# latency
qs=['ارحمني يا الله','مش قادر أصلي وخاطري مكسور','هلليلويا','المزمور السادس']
lat=[]
for _ in range(5):
    for q in qs:
        t0=time.time(); rank_t(q); lat.append((time.time()-t0)*1000)
print('query latency ms: mean %.0f  median %.0f  min %.0f  max %.0f (n=%d, 4 threads)'%(np.mean(lat),np.median(lat),min(lat),max(lat),len(lat)))
