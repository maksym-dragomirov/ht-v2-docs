from common import *
from scipy import stats
h=pd.read_pickle('hr.pkl')
LANG={'EN':'English','DE':'German','ES':'Spanish','FR':'French','PT':'Portuguese','SV':'Swedish','RO':'Romanian','PL':'Polish','UK':'Ukrainian','IT':'Italian','FI':'Finnish'}
h['lang']=h.preferred_language.replace(LANG)
print(h.lang.nunique(), h.preferred_language.nunique())
h['langgrp']=np.where(h.lang.isin(['English','German']),h.lang,'Other')
h['nonEG']=(h.langgrp=='Other')
print(h.groupby('new').nonEG.agg(['mean','sum','count']))
print('overall',h.nonEG.mean())
print(h.groupby(['new','course_attended']).nonEG.agg(['mean','sum','count']))
print(h.lang.value_counts().to_string())
# onboarding completion
o=h.copy()
print('98% test:')
print('Y share all', (o.onboarding_completed=='Y').mean(), (o.onboarding_completed=='Y').sum())
nb=o[o.onboarding_completed!='']; print('Y among nonblank',(nb.onboarding_completed=='Y').mean(),len(nb))
t3=o[o.course_attended=='3-day']; print('Y among 3-day',(t3.onboarding_completed=='Y').mean(),(t3.onboarding_completed=='Y').sum(),len(t3))
t1=o[o.course_attended!='3-day']; print(t1.onboarding_completed.value_counts(), len(t1))
print('Y among 1-day nonblank',(t1[t1.onboarding_completed!=''].onboarding_completed=='Y').mean())
# share of 1-day
print('1-day share',(h.course_attended!='3-day').mean(),(h.course_attended!='3-day').sum())
print(h.groupby('new').apply(lambda d:(d.course_attended!='3-day').mean()))
print(h.groupby('new').apply(lambda d:(d.course_attended!='3-day').sum()))
print(h.groupby('dept').apply(lambda d:pd.Series({'n':len(d),'oneday':(d.course_attended!='3-day').mean()})))
print(h[h.dept=='Workshops'].groupby('hall').apply(lambda d:pd.Series({'n':len(d),'oneday':(d.course_attended!='3-day').mean()})))
# early leaving
def row(d,label):
    n=len(d); flagged=(d.lef==1).sum(); nonblank=d.lef.notna().sum(); blank=d.lef.isna().sum()
    blank_short=((d.lef.isna())&(d.ce<'2025-12-23')).sum()
    ub=flagged+blank_short
    f3=(d.dur<=21).sum()
    lo,hi=wilson(flagged,nonblank)
    return pd.Series({'group':label,'n':n,'left_early_blank':blank,'flagged_Y':flagged,'rate_flagged_of_nonblank':flagged/nonblank if nonblank else np.nan,'ci_lo':lo,'ci_hi':hi,'rate_upper(flagged+blank_short)/n':ub/n,'rate_dur<=21d/n':f3/n})
tabs=[]
tabs.append(row(h,'ALL'))
for k,d in h.groupby('new'): tabs.append(row(d,'new='+k))
for k,d in h.groupby('course_attended'): tabs.append(row(d,'course='+k))
for (a,b),d in h.groupby(['new','course_attended']): tabs.append(row(d,f'{a} | {b}'))
t=pd.DataFrame(tabs); print(t.to_string())
t.to_csv(OUT+'hr_early_leaving_by_course_and_newness.csv',index=False)
# first-season only: all variants
fs=h[h.new=='first-season']
print('first-season: flagged/n',(fs.lef==1).sum()/len(fs),' dur<=21:',(fs.dur<=21).sum(),(fs.dur<=21).mean(),' flagged&<=21',((fs.lef==1)&(fs.dur<=21)).sum())
