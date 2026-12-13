from common import *
from scipy import stats
e=pd.read_pickle('ex.pkl'); i=pd.read_pickle('inc3.pkl'); p=pd.read_pickle('hol2.pkl'); h=pd.read_pickle('hr2.pkl')
# survey: returner-specific issues
RET_ISSUES=["the same 3 days again - I've done it before",'being put back in my old hall','I know the job, but not this hall']
r=e[e.grp=='returner']; anyret=r.what_was_missing.isin(RET_ISSUES); print('returners with >=1 of 3 returner issues',anyret.sum(),len(r),anyret.mean(), r[anyret].score.mean(), r[~anyret].score.mean())
for ph in RET_ISSUES: print(ph,(r.what_was_missing==ph).sum(),(r.what_was_missing==ph).mean())
# first-season: returner-only phrases (contradictions)
fs=e[e.grp=='first-season']
bad_miss=fs.what_was_missing.isin(["the same 3 days again - I've done it before",'being put back in my old hall','I know the job, but not this hall'])
bad_help=fs.what_helped.isin(['my previous seasons','being back in my old hall'])
print('first-season rows with returner-only phrase: missing',bad_miss.sum(),' helped',bad_help.sum(),' either',(bad_miss|bad_help).sum(),'of',len(fs),(bad_miss|bad_help).mean())
print('  returner rows with same phrases', (r.what_was_missing.isin(RET_ISSUES)|r.what_helped.isin(['my previous seasons','being back in my old hall'])).mean())
# within-group score by miss theme
t=e[e.grp!='seasons blank'].groupby(['grp','miss_theme']).score.agg(['count','mean']).round(2); print(t.to_string()); t.to_csv(OUT+'survey_prepared_by_missing_theme_within_newness.csv')
# 'more time with veteran' mean score
# survey late-start mention
print('late start mention',(e.what_was_missing=='I started late and only got one day').mean())
# language mention 
print('lang mention first-season',(fs.what_was_missing=='training in my language').mean(), 'returner',(r.what_was_missing=='training in my language').mean())
# station/machine theme first vs returner
for th in ['Station / machine-specific training (safety, setup, board revisions, FORGE)','Hall-specific orientation (hall rules, map, where things are)']:
    a=(fs.miss_theme==th).sum(); b=(r.miss_theme==th).sum(); print(th[:30],a/len(fs),b/len(r), stats.chi2_contingency([[a,len(fs)-a],[b,len(r)-b]])[1])
# informative vs not
inf=(~e.miss_theme.str.startswith('Nothing'))
print('missing-text informative share',inf.mean())
# score by informative miss within first-season
# Survey top2 first-season vs returner diff
# Hollow: date anomalies title-year vs created
def yr(t):
    m=re.search(r'(Season |Rota |Meeting notes )(\d{4})',t); return int(m.group(2)) if m else np.nan
p['title_year']=p.title.map(yr); p['cr_year']=p.cr.dt.year
a=p[p.title_year.notna()]; print('pages w/ year in title',len(a),' created before title year',(a.cr_year<a.title_year).sum(),(a.cr_year<a.title_year).mean())
for k in ['Season ','Rota ','Meeting notes ']:
    b=a[a.title.str.startswith(k)]; print(k,len(b),(b.cr_year<b.title_year).sum())
print('created>2025-12-23',(p.cr>'2025-12-23').sum())
# equipment coverage in wiki titles
eqmap={'lathe':'lathe','soldering station':'solder','tape gun':'tape gun','sewing machine':'sewing machine','sander':'sander','band saw':'band saw','pallet jack':'pallet jack','shrink wrapper':'shrink wrapper','conveyor':'conveyor','guillotine':'guillotine','cutting table':'cutting table','grinder':'grinder','hot air rework':'hot air','steam press':'steam press','printing press':'printing press','battery tester':'battery tester','battery charger':'battery charger','workbench':'workbench','test bench':'test bench','chisel bench':'chisel','binding machine':'binding'}
rows=[]
for k,kw in eqmap.items():
    wi=p.title.str.lower().str.contains(kw).sum(); n=(i.equipment==k).sum(); rows.append({'equipment':k,'incidents':n,'wiki_pages_with_equipment_in_title':wi,'slides_mentioning':0})
cov=pd.DataFrame(rows).sort_values('incidents',ascending=False); 
cov['wiki_title_match']=np.where(cov.wiki_pages_with_equipment_in_title>0,'yes','no')
print(cov); cov.to_csv(OUT+'incident_equipment_vs_wiki_titles_vs_slides.csv',index=False)
print('incidents on equipment with no wiki title match',cov[cov.wiki_title_match=='no'].incidents.sum(),'of',cov.incidents.sum())
print('lathe+solder incidents',cov[cov.equipment.isin(['lathe','soldering station'])].incidents.sum())
# experienced returner new-hall incidents equipment
nh=i[i.new_hall_any]; print(len(nh)); print(nh.equipment.value_counts().to_dict()); print(nh.hall_c.value_counts().to_dict()); print(nh.severity.value_counts().to_dict(), nh.theme.value_counts().to_dict() if 'theme' in nh else '')
# station page count for lathe/solder: 
print('lathe pages',p.title.str.lower().str.contains('lathe').sum(),'solder',p.title.str.lower().str.contains('solder').sum())
# Hollow: pages w/ "Station setup" share and owner statuses: deactivated owners among station pages
ss=p[p.title.str.startswith('Station setup:')]; print(len(ss),(ss.own!='named id').sum(),(ss.led<'2022-10-06').mean(), ss.views.sum()/p.views.sum())
# sampled texts vs full index: representativeness
tex=pd.read_csv(D+'hollow_page_texts.csv',dtype=str,keep_default_na=False)
m=p[p.page_id.isin(tex.page_id)]; print(len(m),m.views.median(),m.views.mean(),(m.views==0).mean(),'stale',(m.led<'2022-10-06').mean(),'notnamed',(m.own!='named id').mean(),'space dist',m.space.value_counts().head(5).to_dict())
print('index overall median',p.views.median(),'mean',p.views.mean(),'zero',(p.views==0).mean())
