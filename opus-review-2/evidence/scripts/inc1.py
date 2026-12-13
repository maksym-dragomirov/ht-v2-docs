from common import *
i=pd.read_csv(D+'workplace_incident_log.csv',dtype=str,keep_default_na=False)
print(i.shape,i.incident_id.duplicated().sum()); print((i=='').sum())
for c in ['hall','equipment','seasons_worked','weeks_since_start','severity']:
    print(i[c].value_counts().to_string())
print(i.date.min(),i.date.max())
print(i.description.value_counts().to_string())
print(i.drop(columns='incident_id').duplicated().sum())
print(i.incident_id.str[:7].value_counts())
