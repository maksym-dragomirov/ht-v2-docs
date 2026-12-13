from common import *
p=pd.read_pickle('hol.pkl')
t=pd.read_csv(D+'hollow_page_texts.csv',dtype=str,keep_default_na=False)
# title normalisation
def norm(s):
    x=s.strip()
    x=re.sub(r'^(copy of|draft)\s+','',x,flags=re.I)
    x=re.sub(r'^(draft|copy of)\s+','',x,flags=re.I)
    x=re.sub(r'\s*\((old)\)\s*$','',x,flags=re.I)
    x=re.sub(r'\s+v2$','',x,flags=re.I)
    x=re.sub(r'^(faq - |process: |policy: |onboarding: |station setup: )','',x,flags=re.I)
    x=re.sub(r'^how to (find|check|set up|order|print|reset|report|clean|log|calibrate|request|use|get|raise|book|file|update|run)\s+','',x,flags=re.I)
    x=re.sub(r':\s*user guide$','',x,flags=re.I)
    x=re.sub(r'\s+(troubleshooting|checklist)$','',x,flags=re.I)
    return x.strip().lower()
p['topic']=p.title.map(norm)
print(p.title.nunique(),'distinct raw titles of',len(p)); print(p.topic.nunique(),'normalized topics')
vc=p.topic.value_counts(); print(vc.head(50)); print((vc>1).sum(),'topics with >1 page; pages in those',vc[vc>1].sum(), vc[vc>1].sum()/len(p))
print(vc.describe())
# exact duplicate titles
tv=p.title.value_counts(); print('exact-title dup groups',(tv>1).sum(),'pages in them',tv[tv>1].sum(), 'excess pages',(tv[tv>1]-1).sum())
print(tv.head(15))
# title prefix patterns
pat=p.title.str.extract(r'^(Copy of|DRAFT|FAQ - |Process: |Policy: |Onboarding: |Station setup: |How to )')[0].fillna('(none)')
print(pat.value_counts())
print('suffix old',p.title.str.contains(r'\(old\)').sum(),' v2',p.title.str.contains(r' v2$').sum(),' Copy of',p.title.str.startswith('Copy of').sum(),' DRAFT',p.title.str.startswith('DRAFT').sum())
print('titles with Meeting notes',p.title.str.startswith('Meeting notes').sum(),' Rota',p.title.str.startswith('Rota').sum(),' retros',p.title.str.contains('retrospective').sum())
# marker count 'copy/old/draft/v2'
mk=p.title.str.contains(r'^Copy of|^DRAFT|\(old\)|v2$',regex=True)
print('marked dup/old/draft/copy',mk.sum(),mk.mean())
# of topic groups: how many 'canonical' vs variants
p['marked']=mk
# topic groups where multiple distinct and at least one unmarked
g=p.groupby('topic').agg(n=('page_id','size'),n_unmarked=('marked',lambda s:(~s).sum()),spaces=('space','nunique'),views=('views','sum'))
print(g.sort_values('n',ascending=False).head(20)); 
print('pages whose topic has >=2 unmarked originals',g[g.n_unmarked>=2].n_unmarked.sum())
print('# topics, with >=5 pages',(g.n>=5).sum())
p.to_pickle('hol2.pkl')
g.sort_values('n',ascending=False).head(40).to_csv(OUT+'hollow_topic_groups_top40.csv')
