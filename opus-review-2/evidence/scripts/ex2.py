from common import *
from scipy import stats
import statsmodels.formula.api as smf
e=pd.read_csv(D+'exit_survey.csv',dtype=str,keep_default_na=False)
e['dept']=e.department.map(DEPT); e['score']=e.prepared_score.astype(int)
e['seasons']=pd.to_numeric(e.seasons_worked,errors='coerce')
e['grp']=np.where(e.seasons.isna(),'seasons blank',np.where(e.seasons==1,'first-season','returner'))
e['sb']=pd.cut(e.seasons,[0,1,2,3,5,10,100],labels=['1','2','3','4-5','6-10','11+'])
n=len(e)
print('score dist',e.score.value_counts(normalize=True).sort_index().round(4).to_dict(), e.score.mean())
top2=(e.score>=4).sum(); print('top2',top2,top2/n,wilson(top2,n)); print('score==3',(e.score==3).sum()/n,'<=2',(e.score<=2).mean())
# by group
def agg(d):
    return pd.Series({'n':len(d),'mean_score':d.score.mean(),'top2_pct':(d.score>=4).mean(),'bottom2_pct':(d.score<=2).mean(),'score3_pct':(d.score==3).mean()})
t=e.groupby('grp').apply(agg); print(t); t.to_csv(OUT+'survey_prepared_by_newness.csv')
t=e.groupby('sb',observed=True).apply(agg); print(t); t.to_csv(OUT+'survey_prepared_by_seasons_band.csv')
t=e.groupby('dept').apply(agg); print(t); t.to_csv(OUT+'survey_prepared_by_department.csv')
t=e.groupby(['dept','grp']).apply(agg); print(t)
t.to_csv(OUT+'survey_prepared_by_dept_newness.csv')
# CIs for top2 by grp
for g,d in e.groupby('grp'): k=(d.score>=4).sum(); print(g,len(d),k/len(d),wilson(k,len(d)))
# stats: first vs returner
f=e[e.grp=='first-season']; r=e[e.grp=='returner']
print('MW',stats.mannwhitneyu(f.score,r.score))
print(stats.chi2_contingency(pd.crosstab(e[e.grp!='seasons blank'].grp,e[e.grp!='seasons blank'].score>=4))[1])
# spearman seasons vs score
d=e.dropna(subset=['seasons']); print(stats.spearmanr(d.seasons,d.score))
# blanks seasons
print(e[e.grp=='seasons blank'].groupby('dept').size(), agg(e[e.grp=='seasons blank']))
# representativeness vs HR
h=pd.read_pickle('hr2.pkl')
cmp=pd.DataFrame({'survey_pct':e.dept.value_counts(normalize=True),'hr_pct':h.dept.value_counts(normalize=True)}); print(cmp); cmp.to_csv(OUT+'survey_vs_hr_department_mix.csv')
print('survey first-season share (non-blank seasons)',(d.seasons==1).mean(),' HR',(h.seasons==1).mean())
print('survey seasons median',d.seasons.median(),'HR',h.seasons.median())
# themes
HELP={'my previous seasons':('Prior experience / own seasons','experience'),
'being back in my old hall':('Prior experience / own seasons','experience'),
'the hall whiteboard':('Written aids at the hall (whiteboard, cards, wiki)','aids'),
'the laminated cards at the station':('Written aids at the hall (whiteboard, cards, wiki)','aids'),
'the Hollow page about rosters':('Written aids at the hall (whiteboard, cards, wiki)','aids'),
'the old hands in my hall':('People: veterans / buddy / lead / peers','people'),
'my buddy at the station':('People: veterans / buddy / lead / peers','people'),
'my team lead':('People: veterans / buddy / lead / peers','people'),
'the people':('People: veterans / buddy / lead / peers','people'),
'asking the same veteran 100 times':('People: veterans / buddy / lead / peers','people'),
'a returner translated for me':('People: veterans / buddy / lead / peers','people'),
'the second week, when I finally knew where things are':('Time on the job (learning by doing)','time'),
'the safety video':('Classroom course (safety video)','class'),
'nothing really':('Nothing / blank / non-informative','none'),'n/a':('Nothing / blank / non-informative','none'),'ok':('Nothing / blank / non-informative','none'),'-':('Nothing / blank / non-informative','none'),'':('Nothing / blank / non-informative','none')}
MISS={'the same 3 days again - I\'ve done it before':'Returners repeat the same 3 days',
'being put back in my old hall':'Placement: not back in known hall',
'I know the job, but not this hall':'Hall-specific orientation (hall rules, map, where things are)',
'the hall\'s own rules':'Hall-specific orientation (hall rules, map, where things are)',
'a map of the hall':'Hall-specific orientation (hall rules, map, where things are)',
'where things are kept (battery trays!)':'Hall-specific orientation (hall rules, map, where things are)',
'more time with the veteran':'Veteran time / who to ask / feeling in the way',
'who to ask when the veteran is busy':'Veteran time / who to ask / feeling in the way',
'I felt I was in the way the first week':'Veteran time / who to ask / feeling in the way',
'safety for my machine, not a video':'Station / machine-specific training (safety, setup, board revisions, FORGE)',
'how to use my station':'Station / machine-specific training (safety, setup, board revisions, FORGE)',
'which board revision is which':'Station / machine-specific training (safety, setup, board revisions, FORGE)',
'how to log rejects in FORGE':'Station / machine-specific training (safety, setup, board revisions, FORGE)',
'anything about my actual job':'Station / machine-specific training (safety, setup, board revisions, FORGE)',
'training in my language':'Language',
'can\'t look anything up on the floor (no phones, no screens)':'Look-up access & wiki currency (no screens; Hollow out of date)',
'the Hollow pages were out of date':'Look-up access & wiki currency (no screens; Hollow out of date)',
'I started late and only got one day':'Late start / one-day course',
'more breaks':'Other (breaks)',
'nothing':'Nothing / blank / non-informative','-':'Nothing / blank / non-informative','':'Nothing / blank / non-informative'}
e['help_theme']=e.what_helped.map(lambda x:HELP[x][0]); e['miss_theme']=e.what_was_missing.map(MISS)
assert e.help_theme.notna().all() and e.miss_theme.notna().all()
# detail counts with theme
th=e.groupby(['what_helped']).size().rename('n').reset_index(); th['theme']=th.what_helped.map(lambda x:HELP[x][0]); th['pct_of_2500']=th.n/n; th=th.sort_values('n',ascending=False); print(th)
th.to_csv(OUT+'survey_what_helped_phrase_counts.csv',index=False)
tm=e.groupby(['what_was_missing']).size().rename('n').reset_index(); tm['theme']=tm.what_was_missing.map(MISS); tm['pct_of_2500']=tm.n/n; tm=tm.sort_values('n',ascending=False); print(tm)
tm.to_csv(OUT+'survey_what_was_missing_phrase_counts.csv',index=False)
for c,nm in [('help_theme','helped'),('miss_theme','missing')]:
    t=e.groupby(c).apply(lambda d:pd.Series({'n':len(d),'pct':len(d)/n,'mean_prepared_score':d.score.mean(),'top2_pct':(d.score>=4).mean(),'n_first_season':(d.grp=='first-season').sum(),'n_returner':(d.grp=='returner').sum()})).sort_values('n',ascending=False)
    print(t); t.to_csv(OUT+f'survey_{nm}_themes.csv')
# themes by grp (share within grp)
for c,nm in [('help_theme','helped'),('miss_theme','missing')]:
    ct=pd.crosstab(e[c],e.grp); ctp=ct/ct.sum(); out=pd.concat([ct.add_prefix('n_'),ctp.add_prefix('pct_')],axis=1); print(out.round(3)); out.to_csv(OUT+f'survey_{nm}_themes_by_newness.csv')
# phrase-level by grp for key phrases
for ph in ['the same 3 days again - I\'ve done it before','being put back in my old hall','I know the job, but not this hall','I started late and only got one day','training in my language']:
    print(ph, e[e.what_was_missing==ph].grp.value_counts().to_dict(), e[e.what_was_missing==ph].score.mean())
for ph in ['my previous seasons','being back in my old hall']:
    print(ph, e[e.what_helped==ph].grp.value_counts().to_dict())
# score by phrase 
t=e.groupby('what_was_missing').score.agg(['count','mean']).sort_values('mean'); print(t); t.to_csv(OUT+'survey_prepared_by_missing_phrase.csv')
t=e.groupby('what_helped').score.agg(['count','mean']).sort_values('mean'); print(t); t.to_csv(OUT+'survey_prepared_by_helped_phrase.csv')
# theme vs top2 Kruskal
print(stats.kruskal(*[d.score for _,d in e.groupby('miss_theme')])); print(stats.kruskal(*[d.score for _,d in e.groupby('help_theme')]))
# non-informative rates
print('both uninformative',((e.help_theme.str.startswith('Nothing'))&(e.miss_theme.str.startswith('Nothing'))).mean(), 'help non-inf',(e.help_theme.str.startswith('Nothing')).mean(),'miss non-inf',(e.miss_theme.str.startswith('Nothing')).mean())
# prepared >=4 and 'same 3 days again'? contradictions in text
e.to_pickle('ex.pkl')
