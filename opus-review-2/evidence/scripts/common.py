import pandas as pd, numpy as np, re
D="C:/Users/maksy/IdeaProjects/hackathon-v2/inputs/raw/hackathon-repo/sample_data/"
OUT="C:/Users/maksy/IdeaProjects/hackathon-v2/discovery/data-tables/"
pd.set_option('display.width',250); pd.set_option('display.max_rows',500); pd.set_option('display.max_columns',50); pd.set_option('display.max_colwidth',200)
DEPT={'Workshops':'Workshops','Workshop':'Workshops','WS':'Workshops','Production':'Workshops',
 'Inventory and Procurement':'Depot & Hubs (incl. Inventory/Logistics)','Inventory':'Depot & Hubs (incl. Inventory/Logistics)','Depot & Hubs':'Depot & Hubs (incl. Inventory/Logistics)','Logistics':'Depot & Hubs (incl. Inventory/Logistics)',
 'Letters Office':'Letters Office','LO':'Letters Office','Letters':'Letters Office',
 'Family Relations':'Family Relations','FR':'Family Relations','Family Help Desk':'Family Relations',
 'Other':'Other (IT/Quality/Facilities/Other)','IT':'Other (IT/Quality/Facilities/Other)','Quality':'Other (IT/Quality/Facilities/Other)','Facilities':'Other (IT/Quality/Facilities/Other)'}
HALL={'Assembly & Wrapping':'Assembly & Wrapping','A&W':'Assembly & Wrapping','Assembly and Wrapping':'Assembly & Wrapping','Wrapping':'Assembly & Wrapping',
 'Woodcraft':'Woodcraft','WOOD':'Woodcraft','Woodcraft Hall':'Woodcraft','Hall 1 - Woodcraft':'Woodcraft',
 'Electronics':'Electronics','ELEC':'Electronics','Electronics Hall':'Electronics','Hall 3 - Electronics':'Electronics',
 'Books & Games':'Books & Games','Books and Games':'Books & Games','B&G':'Books & Games','Hall 4 - Books':'Books & Games',
 'Textiles':'Textiles','TEX':'Textiles','Textile Hall':'Textiles','Hall 2 - Textiles':'Textiles',
 'Repair & Refurbish':'Repair & Refurbish','R&R':'Repair & Refurbish','Repair':'Repair & Refurbish','Hall 6 - Repair':'Repair & Refurbish'}
HALLS6=['Woodcraft','Textiles','Electronics','Books & Games','Assembly & Wrapping','Repair & Refurbish']
def canon_hall(x):
    if x=='' : return ''
    if x in HALL: return HALL[x]
    if x.startswith('Hub '): return x
    if x.startswith('Seasonal Pool'): return 'Seasonal Pool (A-E)'
    return x
def wilson(k,n,z=1.96):
    if n==0: return (np.nan,np.nan)
    p=k/n; d=1+z*z/n; c=p+z*z/(2*n); a=z*np.sqrt(p*(1-p)/n+z*z/(4*n*n))
    return ((c-a)/d,(c+a)/d)
def rate(df,mask_num,mask_den=None):
    pass
