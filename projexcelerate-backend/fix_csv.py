import pandas as pd
import os

# Read the tab-delimited CSV
df = pd.read_csv('data/project_recommendation_dataset_expanded_1 (version 1).csv', sep='\t', encoding='utf-8')

# Clean column names
df.columns = [c.strip() for c in df.columns]

# Fix data errors - replace "Impact Arena" in Interest Area column with correct value
df.loc[df['Interest Area'] == 'Impact Arena', 'Interest Area'] = 'Mobile Development'

# Save as comma-delimited CSV
df.to_csv('data/project_recommendation_dataset_expanded_1 (version 1).csv', index=False, encoding='utf-8')

print(f"✅ CSV fixed! Converted {len(df)} rows from tab-delimited to comma-delimited format.")
print(f"✅ Fixed data error on line where Interest Area was incorrectly set to 'Impact Arena'")

