import pandas as pd
D="C:/Users/maksy/IdeaProjects/hackathon-v2/inputs/raw/hackathon-repo/sample_data/"
pd.set_option('display.width',250); pd.set_option('display.max_rows',500); pd.set_option('display.max_columns',50)
h=pd.read_csv(D+'elfhr_seasonal_extract.csv',dtype=str,keep_default_na=False)
print(h.shape); 
for c in h.columns:
    if c=='elf_key': print(c,h[c].nunique(),(h[c]=='').sum()); continue
    vc=h[c].value_counts(dropna=False)
    print('\n==',c,len(vc),'blank',(h[c]=='').sum()); print(vc.head(60).to_string())
print(h.elf_key.duplicated().sum())
