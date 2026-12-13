from common import *
from scipy import stats
import statsmodels.formula.api as smf
h=pd.read_pickle('hr2.pkl')
fs=h[h.new=='first-season'].copy()
fs['one_day']=(fs.course_attended!='3-day').astype(int); fs['nonEG']=fs.nonEG.astype(int)
fs['ws']=(fs.dept=='Workshops').astype(int)
m=smf.logit('el3 ~ one_day + ws + C(langgrp, Treatment("English"))',fs).fit(disp=0)
print(m.summary().tables[1])
m2=smf.logit('el3 ~ one_day + ws',fs).fit(disp=0); print(m2.summary().tables[1])
f2=fs[fs.flag.notna()]
m3=smf.logit('flag ~ one_day + ws',f2).fit(disp=0); print(m3.summary().tables[1])
# German vs English
ct=pd.crosstab(fs.langgrp,fs.el3); print(ct, stats.chi2_contingency(ct)[1])
# onboarding N within 3-day
t3=h[(h.course_attended=='3-day')]
print(t3.groupby('onboarding_completed').dur.describe())
print(t3.groupby(['new','onboarding_completed']).apply(lambda d: pd.Series({'n':len(d),'el3':d.el3.mean(),'flag':(d.flag==1).sum()/d.flag.notna().sum()})))
# onboarding N share
print(pd.crosstab(h.new,h.onboarding_completed,normalize='index'))
# onboarding_completed vs left early
ct=pd.crosstab(h[h.new=='first-season'].onboarding_completed.replace('', 'blank'),h[h.new=='first-season'].el3); print(ct)
# contract duration of Y flag vs el3 consistent
print((h.flag==1).sum(), ((h.flag==1)&(h.el3==1)).sum())
# left-early blank by dept/new/course etc: where blanks concentrate
h['blank']=h.flag.isna()
print(h.groupby('dept').blank.mean()); print(h.groupby('new').blank.mean()); print(h.groupby('course_attended').blank.mean())
print(h.groupby('hall').blank.mean().sort_values().tail(5))
# blank-left_early by sb
# blank & short: unflagged leavers: share of blanks that are actually early finishes
print('blank & ended before 12-23', (h.blank&(h.ce<'2025-12-23')).sum(),'of',h.blank.sum(), ' vs nonblank-N short',((h.flag==0)&(h.ce<'2025-12-23')).sum())
print('blank share short', (h[h.blank].ce<'2025-12-23').mean(),'vs overall short', (h.ce<'2025-12-23').mean())
# flagged Y with long contract
print(h[(h.flag==1)&(h.ce>='2025-12-23')][['contract_start','contract_end','seasons']])
# hall counts for k-anonymity: smallest cells
print(fs.groupby('hall').size().sort_values().head(5))
# contract end values: 12-23 share
print((h.contract_end=='2025-12-23').mean())
