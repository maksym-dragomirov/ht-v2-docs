from common import *
p=pd.read_pickle('hol2.pkl')
t=pd.read_csv(D+'hollow_page_texts.csv',dtype=str,keep_default_na=False)
# station setup
ss=p[p.title.str.startswith('Station setup:')].copy()
print(len(ss), ss.title.nunique())
def stats(d):
    return pd.Series({'pages':len(d),'edited_2025':(d.led.dt.year==2025).sum(),'edited_since_2024':(d.led.dt.year>=2024).sum(),'not_edited_3y_pct':(d.led<'2022-10-06').mean(),'owner_blank_or_deact':(d.own!='named id').sum(),'distinct_owners':d[d.own=='named id'].owner.nunique(),'views_total':d.views.sum(),'pages_zero_views':(d.views==0).sum(),'max_views':d.views.max()})
sst=ss.groupby('title').apply(stats); print(sst); sst.to_csv(OUT+'hollow_station_setup_pages_by_station.csv')
# for station: most recent edit page and its views
for ti,d in ss.groupby('title'):
    top=d.sort_values('led',ascending=False).head(3)[['page_id','led','own','views']]; print(ti); print(top.to_string(index=False))
# equipment coverage in titles
equip=['lathe','soldering','solder','tape gun','sander','sewing machine','band saw','shrink wrapper','pallet jack','guillotine','conveyor','cutting table','hot air rework','steam press','grinder','printing press','battery tester','battery charger','battery','workbench','test bench','chisel','binding machine','press','glowbot','guard','safety']
for e in equip:
    m=p.title.str.lower().str.contains(e); print(e, m.sum())
# text classification
def cls(x):
    if x=='Old page - do not use.': return 'Old page - do not use'
    if x=='See the newer page.': return 'See the newer page'
    if x=='Contents moved to the team spreadsheet.': return 'Contents moved to team spreadsheet'
    if x=='This page is being updated.': return 'This page is being updated'
    if x=='TODO': return 'TODO'
    if x=='Ask your team lead.': return 'Ask your team lead'
    if x=='See Halvard.': return 'See Halvard (person-dependent)'
    if x.startswith('Step 1: log in.'): return 'Generic stub (Step 1: log in...)'
    if x.startswith('Information correct as of'): return 'Information correct as of YYYY (no content)'
    if x.startswith('Attendees: see list'): return 'Meeting-notes boilerplate'
    return 'Substantive text'
t['cls']=t.text.map(cls)
print(t.cls.value_counts()); print(t[t.cls=='Substantive text'][['page_id','title','text']].to_string())
m=t.merge(p,on='page_id',how='left')
print(m.own.value_counts(dropna=False))
# year claim vs last edited
yr=m.text.str.extract(r'correct as of (\d{4})')[0].astype(float)
m['claimed']=yr
x=m[m.claimed.notna()][['page_id','title','claimed','created','last_edited','views']]; x['led_year']=pd.to_datetime(x.last_edited).dt.year; x['cr_year']=pd.to_datetime(x.created).dt.year
x['claim_after_edit']=x.claimed>x.led_year; x['claim_before_created']=x.claimed<x.cr_year
print(x.to_string()); print(x.claim_after_edit.sum(),x.claim_before_created.sum(),len(x))
t.cls.value_counts().to_csv(OUT+'hollow_page_text_classes.csv')
m.to_pickle('hol_text_merged.pkl')
print(m.groupby('cls').agg(n=('page_id','size'),views=('views','sum'),med_views=('views','median'),blank_or_deact=('own',lambda s:(s!='named id').mean()),led_med=('led','median')))
# do-not-use pages with views
dn=m[m.cls=='Old page - do not use']; print('do-not-use',len(dn),'with views>0',(dn.views>0).sum(),'views total',dn.views.sum(), dn.sort_values('views',ascending=False).head(5)[['page_id','title','views','last_edited']])
