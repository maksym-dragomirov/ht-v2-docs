from common import *
from scipy import stats
h=pd.read_csv(D+'elfhr_seasonal_extract.csv',dtype=str,keep_default_na=False)
h['seasons']=h.seasons_worked.astype(int)
h['cs']=pd.to_datetime(h.contract_start); h['ce']=pd.to_datetime(h.contract_end)
h['dur']=(h.ce-h.cs).dt.days
h['dept']=h.department.map(DEPT); h['hall']=h.hall_or_team.map(canon_hall); h['prev']=h.previous_hall_or_team.map(canon_hall)
h['new']=np.where(h.seasons==1,'first-season','returner')
h['lef']=h.left_early.map({'Y':1,'yes':1,'N':0}) # NaN for blank
print('dup keys',h.elf_key.duplicated().sum(),'full-row dups',h.drop(columns='elf_key').duplicated().sum())
print('dept unmapped',h.dept.isna().sum())
# label inconsistencies
print('raw dept labels',h.department.nunique(),'->',h.dept.nunique(),'; raw hall labels',h.hall_or_team.nunique(),'->',h.hall.nunique())
print('raw prev labels',h.previous_hall_or_team[h.previous_hall_or_team!=''].nunique(),'->',h.prev[h.prev!=''].nunique())
# left_early: coding
print(h.left_early.value_counts())
# vs contract_end
std_end=pd.Timestamp('2025-12-23')
h['short']=(h.ce<std_end-pd.Timedelta(days=0))  # ended before standard end
h['ended_first3w']=h.dur<=21
print(pd.crosstab(h.left_early,[h.short]))
print(pd.crosstab(h.left_early,h.ended_first3w))
print(h.groupby('left_early').dur.describe())
print('contract_end after 12-23:',(h.ce>std_end).sum(), h[h.ce>std_end][['contract_start','contract_end','left_early','seasons']].to_string())
# short contract but N
print('left_early==N but short:', ((h.left_early=='N')&h.short).sum(), ' ; dur<=21 & N:',((h.left_early=='N')&h.ended_first3w).sum())
print(h[(h.left_early=='N')&h.short].dur.describe())
# onboarding vs course
print(pd.crosstab(h.course_attended,h.onboarding_completed))
print(pd.crosstab(h.course_attended,h.contract_start))
print(pd.crosstab(h.seasons==1,h.previous_hall_or_team!=''))
print(pd.crosstab(h.new,h.left_early))
# prev hall inconsistent: previous hall set while seasons==1
print('first-season with prev hall:',((h.seasons==1)&(h.prev!='')).sum())
print('returners blank prev:',((h.seasons>1)&(h.prev=='')).sum(),'of',(h.seasons>1).sum())
h.to_pickle('hr.pkl')
