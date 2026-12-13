from common import *
s=pd.read_csv(D+'onboarding_course_slides.csv',dtype=str,keep_default_na=False)
s['lr']=pd.to_datetime(s.last_revised); s['day']=s.day.astype(int)
print(s.shape, s.lr.min(), s.lr.max(), s.lr.dt.year.value_counts().sort_index().to_dict())
print('dups', s.duplicated(['day','slide_no']).sum(), s.slide_no.astype(int).is_monotonic_increasing)
# placeholder: slide_text equals title + '.' or title
def ph(r):
    t=r.title.strip(); x=r.slide_text.strip()
    return x==t or x==t+'.' or x==t+'..'
s['placeholder']=s.apply(ph,axis=1)
s['has_notes']=s.speaker_notes!=''
print(s.placeholder.sum(), (~s.placeholder).sum(), s.has_notes.sum())
sec=s.groupby(['day','section']).agg(slides=('slide_no','size'),placeholder=('placeholder','sum'),with_notes=('has_notes','sum'),min_rev=('lr','min'),max_rev=('lr','max')).reset_index(); sec['substantive']=sec.slides-sec.placeholder; print(sec); sec.to_csv(OUT+'slides_by_section.csv',index=False)
print(s.groupby('day').agg(n=('slide_no','size'),sub=('placeholder',lambda x:(~x).sum())))
# age at 2025-10-06
ref=pd.Timestamp('2025-10-06'); s['age_y']=(ref-s.lr).dt.days/365.25; print(s.age_y.describe()); print('older than 3y at 2025-10-06',(s.age_y>3).sum())
print('revised in 2021',(s.lr.dt.year==2021).sum(),'2022',(s.lr.dt.year==2022).sum())
print('rows with last_revised after 2022-12-31',(s.lr>'2022-12-31').sum())
# notes flagged
fl=s[s.speaker_notes.str.contains(r'\?|check|update|archived|now|closed',case=False)]; print(fl[['day','slide_no','title','slide_text','speaker_notes']].to_string())
# keywords for equipment in slides
txt=(s.title+' '+s.slide_text+' '+s.speaker_notes).str.lower()
kws=['lathe','solder','guard','interlock','goggles','extractor','tape','sander','band saw','conveyor','guillotine','sewing','pallet','forge','board','revision','station','card','near miss','incident','ppe','lift','safety','machine','hot','burn','cut','hall','veteran','buddy','shadow','language','german','english','translation','translat']
for k in kws: print(k, txt.str.contains(k).sum(), list(s[txt.str.contains(k)].slide_no)[:8])
s.to_pickle('sl.pkl')
