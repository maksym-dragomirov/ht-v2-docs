from common import *
from scipy import stats
i=pd.read_csv(D+'workplace_incident_log.csv',dtype=str,keep_default_na=False)
i['hall_c']=i.hall.map(canon_hall); i['seasons']=i.seasons_worked.astype(int)
i['wk']=pd.to_numeric(i.weeks_since_start,errors='coerce'); i['date']=pd.to_datetime(i.date)
d=i.description
i['tag_shadow']=d.str.contains('New elf, shadowing'); i['tag_vet_busy']=d.str.contains('Veteran was with another new elf')
i['tag_first_week_station']=d.str.contains('First week on the station'); i['tag_exp_new_hall']=d.str.contains('Experienced elf, new to this hall')
i['tag_normally']=d.str.contains('Normally works in'); i['tag_ret_first']=d.str.contains('Returning elf, first season in')
i['new_hall_any']=i.tag_exp_new_hall|i.tag_normally|i.tag_ret_first
i['tagcount']=i[['tag_shadow','tag_vet_busy','tag_first_week_station','tag_exp_new_hall','tag_normally','tag_ret_first']].sum(axis=1)
print(i.tagcount.value_counts())
print('no tag',(i.tagcount==0).sum())
# base description (without tag)
i['base']=d.str.split(r'\. ',n=1,regex=True).str[0].str.rstrip('.')
# hall counts canonical
print(i.hall_c.value_counts())
print(pd.crosstab(i.seasons==1, i.wk.isna()))
print(pd.crosstab(i.wk, i.seasons==1))
print(pd.crosstab(i.severity,i.seasons==1))
# 58% test
n=len(i)
for lab,m in [('wk<=3',i.wk<=3),('wk<=2',i.wk<=2),('wk<3 (0-2)',i.wk<3),('seasons==1',i.seasons==1)]:
    print(lab,m.sum(),m.sum()/n,'of nonblank',m.sum()/i.wk.notna().sum() if 'wk' in lab else '')
# tags by wk
print(i.groupby(['tag_shadow','tag_vet_busy','tag_first_week_station','tag_exp_new_hall','tag_normally','tag_ret_first']).agg(n=('incident_id','size'),seasons_mean=('seasons','mean'),wk_median=('wk','median'),wk_blank=('wk',lambda s:s.isna().sum())))
# returners
r=i[i.seasons>1]; print('returner rows',len(r),'new-hall tagged',r.new_hall_any.sum(), r.new_hall_any.mean())
print(r.groupby(['tag_exp_new_hall','tag_normally','tag_ret_first']).size())
print('first-season rows with new-hall tags',i[(i.seasons==1)&i.new_hall_any].shape[0])
print(pd.crosstab(i.seasons.clip(upper=4),[i.new_hall_any]))
print(r.wk.describe()); print(r.groupby('new_hall_any').wk.describe())
print(i[i.seasons==1].wk.describe())
print(pd.crosstab(i.seasons>1,i.wk.isna()))
# severity by group
i['grp']=np.where(i.seasons==1,'first-season',np.where(i.new_hall_any,'returner, new to hall (tagged)','returner, other/untagged'))
print(pd.crosstab(i.grp,i.severity,margins=True))
print(pd.crosstab(i.grp,i.severity,normalize='index').round(3))
i['serious_lt']=i.severity.isin(['lost time','serious'])
print(i.groupby('grp').serious_lt.agg(['sum','mean','count']))
print(i.groupby('grp').wk.describe())
print('wk blank by grp',i.groupby('grp').wk.apply(lambda s:s.isna().sum()))
i.to_pickle('inc.pkl')
