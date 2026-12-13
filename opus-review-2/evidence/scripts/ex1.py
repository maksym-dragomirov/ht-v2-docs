from common import *
e=pd.read_csv(D+'exit_survey.csv',dtype=str,keep_default_na=False)
print(e.shape, e.response_id.duplicated().sum(), e.drop(columns='response_id').duplicated().sum())
for c in ['department','seasons_worked','prepared_score']:
    print(e[c].value_counts(dropna=False).to_string())
print((e=='').sum())
print(e.what_helped.value_counts().head(80).to_string()); print(e.what_helped.nunique())
print(e.what_was_missing.value_counts().head(80).to_string()); print(e.what_was_missing.nunique())
print(e.response_id.str[:4].value_counts())
print(e.response_id.is_monotonic_increasing)
