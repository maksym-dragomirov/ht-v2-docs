from common import *
from scipy import stats
i=pd.read_pickle('inc2.pkl'); h=pd.read_pickle('hr2.pkl')
hh=h[h.hall.isin(HALLS6)].copy()
# expected share of active hall elves with wks<=3 and first-season share, on each incident date
def exp_on(date):
    act=hh[(hh.cs<=date)&(hh.ce>=date)]
    wk=((date-act.cs).dt.days//7)
    return pd.Series({'n_active':len(act),'p_wk03':(wk<=3).mean(),'p_first':(act.seasons==1).mean(),'p_first_wk03':((act.seasons==1)&(wk<=3)).mean()})
dates=sorted(i.date.unique()); E=pd.DataFrame({d:exp_on(pd.Timestamp(d)) for d in dates}).T; E.index=pd.to_datetime(E.index)
j=i.join(E,on='date')
# FIRST-SEASON share: observed vs expected (calendar matched)
obs=(j.seasons==1).sum(); exp=j.p_first.sum(); var=(j.p_first*(1-j.p_first)).sum()
print('first-season incidents obs',obs,'expected(calendar-matched, HR hall mix)',round(exp,1),'ratio',obs/exp,'z',(obs-exp)/np.sqrt(var))
print('overall expected share',exp/len(j))
# wk<=3 observed vs expected among nonblank
nb=j[j.wk.notna()]
obs=(nb.wk<=3).sum(); exp=nb.p_wk03.sum(); var=(nb.p_wk03*(1-nb.p_wk03)).sum()
print('wk<=3 obs',obs,'of',len(nb),'expected',round(exp,1),'ratio',obs/exp,'z',(obs-exp)/np.sqrt(var), 'expected share',exp/len(nb))
# split calendar weeks
for lab,mask in [('elapsed 0-3 (Oct 6 - Nov 2)',nb.elapsed<=3),('elapsed 4+ (from Nov 3)',nb.elapsed>=4)]:
    d=nb[mask]; o=(d.wk<=3).sum(); e=d.p_wk03.sum(); v=(d.p_wk03*(1-d.p_wk03)).sum(); print(lab,len(d),'obs',o,'exp',round(e,1),'ratio',round(o/e,2),'z',round((o-e)/np.sqrt(v),2))
# by hall: observed incidents share vs HR headcount share
hallshare=pd.DataFrame({'incidents':i.groupby('hall_c').size(),'incident_share':i.groupby('hall_c').size()/len(i),'hr_headcount_share_in_halls':hh.groupby('hall').size()/len(hh),'hr_n':hh.groupby('hall').size()})
hallshare['ratio_incident_to_headcount_share']=hallshare.incident_share/hallshare.hr_headcount_share_in_halls
hallshare['first_season_incident_share']=i[i.seasons==1].groupby('hall_c').size()/hallshare.incidents
hallshare['hr_first_season_share']=hh.groupby('hall').apply(lambda d:(d.seasons==1).mean())
print(hallshare); hallshare.to_csv(OUT+'incidents_vs_hr_hall_headcount_share.csv')
# returner new hall share per HR: returners with prev hall different (non-blank) -> share of returners in halls
r=pd.read_pickle('hr_ret.pkl'); rh=r[r.hall2.isin(HALLS6)&(r.prevstate!='prev blank')]
print('HR returners (hall, prev non-blank): different-hall share',(rh.prevstate=='different hall/team').mean(),len(rh))
rb=r[r.hall2.isin(HALLS6)]; print('HR returners in 6 halls different share of all (blank as unknown)',(rb.prevstate=='different hall/team').mean(),(rb.prevstate=='same hall/team').mean(),(rb.prevstate=='prev blank').mean())
# incident returners: tagged share vs population
ret=i[i.seasons>1]; print('incident returners',len(ret),'tagged new-hall',ret.new_hall_any.sum(),ret.new_hall_any.mean())
# upper bound if all untagged also unknown: tagged/ret; two-thirds claim implies >= 52 of 78
print('2/3 of 78 =',78*2/3)
# comparison: returners new-hall tagged vs HR expectation that ~ 625/1137=55% of nonblank returners moved
# exact test: observed 29/78 vs expected 0.55 (lower bound)
print(stats.binomtest(29,78,0.55).pvalue)
# late-start effect on weeks: incidents wk<=3 occurring after Nov 3
late=nb[nb.elapsed>=4]; print(late.wk.describe(), (late.wk<=3).sum(), len(late))
# severity vs hall
print(pd.crosstab(i.hall_c,i.severity))
# safeguards
def sg(x):
    xl=x.lower()
    return any(k in xl for k in ['guard','interlock','extractor','goggles','left out of holder'])
i['safeguard_lapse']=i.base.map(sg)
print('safeguard/procedure lapse',i.safeguard_lapse.sum(),i.safeguard_lapse.mean(), ' first-season share among them',(i[i.safeguard_lapse].seasons==1).mean())
print(i[i.safeguard_lapse].severity.value_counts())
print(i[i.base.str.contains('Did not know')].shape)
print(pd.crosstab(i.safeguard_lapse,i.equipment).T.sort_values(True,ascending=False).head(10))
i.to_pickle('inc3.pkl')
E.to_csv(OUT+'_expected_shares_by_incident_date.csv')
