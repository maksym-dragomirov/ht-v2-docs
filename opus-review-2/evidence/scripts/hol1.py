from common import *
p=pd.read_csv(D+'hollow_page_index.csv',dtype=str,keep_default_na=False)
t=pd.read_csv(D+'hollow_page_texts.csv',dtype=str,keep_default_na=False)
p['cr']=pd.to_datetime(p.created); p['led']=pd.to_datetime(p.last_edited); p['views']=p.views_last_season.astype(int)
print('edited<created',(p.led<p.cr).sum(),' created>2025-12-23',(p.cr>'2025-12-23').sum(),' edited>2025-12-23',(p.led>'2025-12-23').sum(),' max',p.cr.max(),p.led.max())
print(p.led.dt.year.value_counts().sort_index().to_dict()); print(p.cr.dt.year.value_counts().sort_index().to_dict())
print('created==last_edited',(p.cr==p.led).sum())
p['own']=np.where(p.owner=='','blank',np.where(p.owner=='(deactivated user)','deactivated','named id'))
print(p.own.value_counts(), p.own.value_counts(normalize=True))
print('owner!=author among named',((p.own=='named id')&(p.owner!=p.author)).sum(),(p.own=='named id').sum())
print('author==deactivated?', (p.author=='(deactivated user)').sum())
# owner blank by space
print(pd.crosstab(p.space,p.own,normalize='index').round(3))
print(pd.crosstab(p.space,p.own))
# stale
for ref in ['2025-10-06','2025-12-23','2025-12-31']:
    r=pd.Timestamp(ref)
    for yrs in [1,2,3,5]:
        thr=r-pd.DateOffset(years=yrs); print(ref,yrs,(p.led<thr).sum(),round((p.led<thr).mean(),4))
# views
v=p.views.sort_values(ascending=False).reset_index(drop=True)
tot=v.sum(); print('total views',tot,'zero',(v==0).sum(),(v==0).mean(),'<=1',(v<=1).mean(),'<=5',(v<=5).mean())
for q in [.5,.75,.9,.95,.99,.999]: print(q,p.views.quantile(q))
print(p.views.describe())
for k in [10,50,90,100,450,900]: print('top',k,'pages share',v.head(k).sum()/tot)
print('top1%',v.head(90).sum()/tot,'top10%',v.head(900).sum()/tot)
# gini
x=np.sort(p.views.values); n=len(x); g=(2*np.sum((np.arange(1,n+1))*x)/(n*x.sum()))-(n+1)/n; print('gini',g)
# pages needed for 50/80% of views
cs=v.cumsum()/tot; print('pages for 50%',(cs<0.5).sum()+1,'80%',(cs<0.8).sum()+1,'90%',(cs<0.9).sum()+1)
print(p.sort_values('views',ascending=False).head(15)[['page_id','title','space','owner','last_edited','views']])
p.to_pickle('hol.pkl')
print(p[~p.page_id.str.match(r'^HOL-\d{5}$')])
print(set(t.page_id)-set(p.page_id))
print(len(set(t.page_id)&set(p.page_id)))
