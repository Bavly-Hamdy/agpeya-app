import json,glob,re,sys,os
sys.path.insert(0,'.')
DIACRITICS = re.compile('[\u064B-\u0652\u0670\u0640\u06D6-\u06ED]')
STOP=set(('من في علي الى عن ان انا انت هو هي هم هن احنا نحن ما لا لم لن قد كان كانت يكون تكون هذا هذه ذلك تلك '
 'التي الذي الذين اللذين ثم او و ف ب ل ك يا ايضا كل بعض غير بين عند مع حتي اذ اذا لان لكن كما مثل هوه '
 'the and of to in that for with a an is are was were be by on as it he she they we you i not but or').split())
PREFIX=['وال','بال','كال','فال','ال','و','ف','ب','ك','ل']
SUFFIX=['هما','هم','هن','كما','نا','ها','ات','ون','ين','ان','ه','ي']
def normalize(t):
    t=DIACRITICS.sub('',t)
    t=t.replace('أ','ا').replace('إ','ا').replace('آ','ا').replace('ٱ','ا')
    t=t.replace('ى','ي').replace('ؤ','و').replace('ئ','ي').replace('ة','ه')
    t=re.sub(r'[^\w\s\u0600-\u06FF]',' ',t)
    t=re.sub(r'\s+',' ',t).strip().lower()
    return t
def stem(w):
    o=w
    for p in PREFIX:
        if len(o)-len(p)>=3 and o.startswith(p): o=o[len(p):]; break
    for s in SUFFIX:
        if len(o)-len(s)>=3 and o.endswith(s): o=o[:-len(s)]; break
    return o
def tokenize(t):
    n=normalize(t)
    return [stem(w) for w in n.split(' ') if len(w)>=2 and w not in STOP]
SYN={
 'خطي':['ذنب','اثم','معصي'],'ذنب':['خطي','اثم'],'اثم':['خطي','ذنب'],'رحم':['حنان','عطف','رافه'],
 'حنو':['رحم','عطف'],'خوف':['رهب','خشي','خاش'],'رهب':['خوف','خشي'],'فرح':['بهج','سرور'],'بهج':['فرح','سرور'],
 'حزن':['كاب','ندم','بكا'],'ندم':['حزن','توب'],'توب':['ندم','رجو'],'قوه':['عز','جبر','قدر'],'ضعف':['وهن','عجز'],
 'وهن':['ضعف'],'نور':['ضياء','ضو'],'ظلم':['ظلام','عتم'],'مجد':['كرام','تمجي'],'سلام':['سكين','طمان'],
 'شكر':['حمد','امتن'],'حمد':['شكر','تسبي'],'تسبيح':['حمد','مجد'],'خلص':['نجا','فدا','خلاص'],'نجا':['خلص','فدا'],
 'شفا':['برا','صح'],'حفظ':['صان','حراس','نجي'],'سمع':['صغا','انصت'],'طلب':['سال','دعا','صرخ'],'دعا':['طلب','صرخ','ناد'],
 'صرخ':['دعا','ناد'],'قلب':['فؤاد','ضمي'],'نفس':['روح','ذات'],'روح':['نفس','روحاني'],'عدو':['شيط','خصم'],
 'شيط':['عدو','شرير'],'ملك':['ملكوت','سلطان'],'ملكوت':['ملك','سلطان']}
docs=[]
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
for f in sorted(glob.glob(os.path.join(ROOT,'src/core/agpeya/hours/*.json'))):
    d=json.load(open(f))
    for h in d['hours']:
        for si,s in enumerate(h['sections']):
            title=(s.get('title') or {}).get('ar','') or ''
            for p in s['paragraphs']:
                ar=(p.get('ar') or '').strip(); en=(p.get('en') or '').strip()
                if not ar and not en: continue
                docs.append(dict(hour=h['id'],order=h['order'],si=si,title=title,ar=ar,en=en,
                    flat=normalize(ar+' '+en),tokens=tokenize(ar+' '+en)))
# group by flat text -> unique docs
uniq={}
for d in docs:
    k=d['flat']
    if k not in uniq:
        uniq[k]=dict(ar=d['ar'],en=d['en'],flat=k,tokens=d['tokens'],length=len(d['tokens']),
                     titles=[d['title']],hours=[d['hour']],places=[(d['hour'],d['si'],d['title'])])
    else:
        u=uniq[k]
        if d['title'] not in u['titles']: u['titles'].append(d['title'])
        if d['hour'] not in u['hours']: u['hours'].append(d['hour'])
        u['places'].append((d['hour'],d['si'],d['title']))
U=list(uniq.values())
for i,u in enumerate(U): u['id']=i
json.dump(U,open('uniq.json','w'),ensure_ascii=False)
print('docs',len(docs),'unique',len(U))
