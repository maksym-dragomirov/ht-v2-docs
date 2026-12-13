from common import *
from scipy import stats
i=pd.read_pickle('inc.pkl')
h=pd.read_pickle('hr2.pkl')
i['elapsed']=((i.date-pd.Timestamp('2025-10-06')).dt.days//7)
print('wk>elapsed (impossible if start>=10-06):',(i.wk>i.elapsed).sum(), 'of',i.wk.notna().sum())
print(i[i.wk>i.elapsed][['incident_id','date','seasons','wk','elapsed','hall_c']].head(20))
# calendar week counts
print(i.groupby('elapsed').size().to_dict())
# first-season weeks 0-3 vs later
fs=i[i.seasons==1]
# equipment table
eq=i.groupby('equipment').apply(lambda d:pd.Series({'incidents':len(d),'first_season':(d.seasons==1).sum(),'returner_new_hall_tag':d.new_hall_any.sum(),'lost_time_or_serious':d.severity.isin(['lost time','serious']).sum(),'serious':(d.severity=='serious').sum(),'wk_blank':d.wk.isna().sum()})).sort_values('incidents',ascending=False)
eq['pct_of_190']=eq.incidents/len(i); print(eq); eq.to_csv(OUT+'incidents_by_equipment.csv')
# hall x equipment
print(pd.crosstab(i.equipment,i.hall_c))
hl=i.groupby('hall_c').apply(lambda d:pd.Series({'incidents':len(d),'first_season':(d.seasons==1).sum(),'returner_new_hall_tag':d.new_hall_any.sum(),'lost_time_or_serious':d.severity.isin(['lost time','serious']).sum()})).sort_values('incidents',ascending=False); print(hl); hl.to_csv(OUT+'incidents_by_hall.csv')
# seasons_worked bands
i['sb']=pd.cut(i.seasons,[0,1,2,3,5,100],labels=['1','2','3','4-5','6+'])
sbt=i.groupby('sb',observed=True).apply(lambda d:pd.Series({'incidents':len(d),'pct':len(d)/len(i),'lost_time_or_serious':d.severity.isin(['lost time','serious']).sum(),'wk_median':d.wk.median(),'wk_blank':d.wk.isna().sum()})); print(sbt); sbt.to_csv(OUT+'incidents_by_seasons_band.csv')
# weeks since start distribution
wkt=i.groupby('wk').size().rename('n'); wkt=wkt.to_frame(); wkt['first_season']=i[i.seasons==1].groupby('wk').size(); wkt['returner']=i[i.seasons>1].groupby('wk').size(); wkt=wkt.fillna(0).astype(int); print(wkt); wkt.to_csv(OUT+'incidents_by_weeks_since_start.csv')
# severity
sev=pd.crosstab(i.severity,i.grp); print(sev); sev.to_csv(OUT+'incidents_severity_by_group.csv')
# severity by wk bucket
i['wkb']=pd.cut(i.wk,[-1,3,7,20],labels=['0-3','4-7','8+'])
print(pd.crosstab(i.wkb,i.severity)); print(pd.crosstab(i.wkb,i.severity,normalize='index').round(3))
ct=pd.crosstab(i.wkb,i.severity.isin(['lost time','serious'])); print(stats.chi2_contingency(ct)[1])
# 1st season vs not on LT/serious
ct=pd.crosstab(i.seasons==1,i.severity.isin(['lost time','serious'])); print(ct,stats.fisher_exact(ct))
# themes in base description
b=i.base
def theme(x):
    xl=x.lower()
    if 'guard' in xl or 'interlock' in xl: return 'Guard / interlock'
    if 'fume' in xl or 'extractor' in xl: return 'Fume / extraction'
    if 'goggles' in xl or 'eye' in xl: return 'Eye injury / PPE'
    if 'burn' in xl or 'hot' in xl or 'iron' in xl or 'steam' in xl: return 'Burn / hot tool / steam'
    if 'battery' in xl: return 'Battery'
    if 'cut' in xl or 'needle' in xl or 'blade' in xl or 'abrasion' in xl: return 'Cut / needle / blade / abrasion'
    if 'pinch' in xl or 'foot' in xl or 'sleeve' in xl or 'roller' in xl: return 'Pinch / caught / run over'
    if 'strain' in xl or 'lifting' in xl: return 'Manual handling (lifting)'
    if 'shock' in xl: return 'Electric shock'
    return 'Other'
i['theme']=b.map(theme)
print(i.groupby('theme').size().sort_values(ascending=False)); 
print(i[i.theme=='Other'].base.value_counts())
tt=i.groupby('theme').apply(lambda d:pd.Series({'incidents':len(d),'first_season':(d.seasons==1).sum(),'lost_time_or_serious':d.severity.isin(['lost time','serious']).sum()})).sort_values('incidents',ascending=False); tt['pct']=tt.incidents/len(i); tt.to_csv(OUT+'incidents_by_theme.csv'); print(tt)
print(i.groupby('base').size().sort_values(ascending=False).head(40))
# tag-based table
tags={'New elf, shadowing':i.tag_shadow,'Veteran was with another new elf':i.tag_vet_busy,'First week on the station':i.tag_first_week_station,'Experienced elf, new to this hall':i.tag_exp_new_hall,'Normally works in <other hall>':i.tag_normally,'Returning elf, first season in <hall> (usually <other>)':i.tag_ret_first}
tg=pd.DataFrame({k:{'incidents':v.sum(),'pct_of_190':v.mean(),'seasons_median':i[v].seasons.median(),'lost_time_or_serious':i[v].severity.isin(['lost time','serious']).sum()} for k,v in tags.items()}).T; tg.loc['no context tag in description']={'incidents':(i.tagcount==0).sum(),'pct_of_190':(i.tagcount==0).mean(),'seasons_median':i[i.tagcount==0].seasons.median(),'lost_time_or_serious':i[i.tagcount==0].severity.isin(['lost time','serious']).sum()}; print(tg); tg.to_csv(OUT+'incidents_description_context_tags.csv')
# "Normally works in X" / "usually X": hall different from incident hall?
mm=i[i.tag_normally].description.str.extract(r'Normally works in (.+)$')[0]; print('normally: same as incident hall',(mm==i[i.tag_normally].hall_c).sum(),'of',len(mm))
mr=i[i.tag_ret_first].description.str.extract(r'first season in (.+?) \(usually (.+)\)')
print((mr[0]==i[i.tag_ret_first].hall_c).sum(),len(mr))
# returner seasons for ret_first tag
print(i[i.tag_ret_first][['seasons','hall_c']].describe())
print(i[i.tag_ret_first].seasons.value_counts())
# "Returning elf, first season in" while seasons_worked>1 : "first season in hall" semantic
# ratio vs population
hall6=h[h.hall.isin(HALLS6)]; print('HR 6-hall first-season share',(hall6.seasons==1).mean(),'HR all',(h.seasons==1).mean())
ofs=(112/190); pfs=(hall6.seasons==1).mean()
print('odds ratio first-season in incidents vs HR hall pop',(ofs/(1-ofs))/(pfs/(1-pfs)))
# first-season in incidents with wk 0-3 
print('first-season incidents wk0-3',((i.seasons==1)&(i.wk<=3)).sum(),' of fs nonblank',((i.seasons==1)&i.wk.notna()).sum())
i.to_pickle('inc2.pkl')
