import pandas as pd, numpy as np
D="C:/Users/maksy/IdeaProjects/hackathon-v2/inputs/raw/hackathon-repo/sample_data/"
pd.set_option('display.width',250); pd.set_option('display.max_rows',500); pd.set_option('display.max_columns',50)
h=pd.read_csv(D+'elfhr_seasonal_extract.csv',dtype=str,keep_default_na=False)
h['seasons']=h.seasons_worked.astype(int)
h['cs']=pd.to_datetime(h.contract_start); h['ce']=pd.to_datetime(h.contract_end)
h['dur']=(h.ce-h.cs).dt.days
print((h.ce<h.cs).sum(), h.dur.describe())
print(pd.crosstab(h.department,h.hall_or_team).T.to_string())
