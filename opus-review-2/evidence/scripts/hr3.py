from common import *
from scipy import stats
exec(open('hr2.py').read().split("# onboarding completion")[0].replace("print(","(lambda *a,**k:None)("))
h['el3']=(h.dur<=21).astype(int)
h['flag']=h.lef
# seasons bands
h['sb']=pd.cut(h.seasons,[0,1,2,3,5,10,100],labels=['1','2','3','4-5','6-10','11+'])
def summ(g,by,extra=None):
    r=g.groupby(by,observed=True).apply(lambda d:pd.Series({'n':len(d),'flag_blank':d.flag.isna().sum(),'flagged_Y':(d.flag==1).sum(),'flag_rate_nonblank':(d.flag==1).sum()/max(d.flag.notna().sum(),1),'el3_n':d.el3.sum(),'el3_rate':d.el3.mean()}))
    return r
print(summ(h,'sb')); summ(h,'sb').to_csv(OUT+'hr_early_leaving_by_seasons_band.csv')
print(summ(h[h.new=='first-season'],'dept'));
print(summ(h,['new','dept']))
summ(h,['new','dept']).to_csv(OUT+'hr_early_leaving_by_dept_newness.csv')
hh=h[h.hall.isin(HALLS6)]
print(summ(hh[hh.new=='first-season'],'hall'))
print(summ(hh,['new','hall']))
summ(hh,['new','hall']).to_csv(OUT+'hr_early_leaving_by_hall_newness.csv')
print(summ(h,['new','langgrp']))
summ(h,['new','langgrp']).to_csv(OUT+'hr_early_leaving_by_language_group.csv')
print(summ(h,['new','onboarding_completed']))
summ(h,['new','onboarding_completed']).to_csv(OUT+'hr_early_leaving_by_onboarding_completed.csv')
print(summ(h,['course_attended','contract_start']))
# returners: same vs moved
r=h[(h.seasons>1)].copy()
r['prevstate']=np.where(r.prev=='','prev blank',np.where(r.prev==r.hall,'same hall/team','different hall/team'))
# treat pool variants: Seasonal Pool A-E all canon 'Seasonal Pool (A-E)'; keep separate? Pools labelled A..E: same canonical label 'Seasonal Pool (A-E)' would hide moves; use raw pool letter
def canon2(x):
    return x
r['prev2']=r.previous_hall_or_team.map(lambda x: x if x.startswith('Seasonal Pool') else canon_hall(x))
r['hall2']=r.hall_or_team.map(lambda x: x if x.startswith('Seasonal Pool') else canon_hall(x))
r['prevstate']=np.where(r.prev2=='','prev blank',np.where(r.prev2==r.hall2,'same hall/team','different hall/team'))
print(r.prevstate.value_counts(), r.prevstate.value_counts(normalize=True))
nb=r[r.prevstate!='prev blank']; print('same share among nonblank',(nb.prevstate=='same hall/team').mean(),(nb.prevstate=='same hall/team').sum(),len(nb))
print('same share of all returners (blank counted as not same)',(r.prevstate=='same hall/team').mean())
# 6 halls only
rh=r[r.hall2.isin(HALLS6)]; nbh=rh[rh.prevstate!='prev blank']; print('halls only same share nonblank',(nbh.prevstate=='same hall/team').mean(),len(nbh),'blank share',(rh.prevstate=='prev blank').mean())
# blank by dept
print(r.groupby('dept').apply(lambda d:pd.Series({'n':len(d),'prev_blank':(d.prevstate=='prev blank').mean(),'same_nonblank':(d[d.prevstate!='prev blank'].prevstate=='same hall/team').mean()})))
print(r.groupby('sb',observed=True).apply(lambda d:pd.Series({'n':len(d),'prev_blank':(d.prevstate=='prev blank').mean()})))
pt=summ(r,'prevstate'); print(pt); pt.to_csv(OUT+'hr_returners_early_leaving_by_previous_hall_state.csv')
# chi tests
def chi(a,b):
    ct=pd.crosstab(a,b); c,p,_,_=stats.chi2_contingency(ct); return ct,p
for lab,d in [('first-season: course vs el3',h[h.new=='first-season']),('returners: course vs el3',h[h.new=='returner'])]:
    ct,p=chi(d.course_attended,d.el3); print(lab,p); print(ct)
d=h[(h.new=='first-season')&h.flag.notna()]; ct,p=chi(d.course_attended,d.flag); print('fs flag course',p); print(ct)
d=r[r.prevstate!='prev blank']; ct,p=chi(d.prevstate,d.el3); print('returners same vs diff el3',p); print(ct)
d=r[r.prevstate!='prev blank']; d2=d[d.flag.notna()]; ct,p=chi(d2.prevstate,d2.flag); print('returners same vs diff flag',p); print(ct)
h.to_pickle('hr2.pkl'); r.to_pickle('hr_ret.pkl')
