import pandas as pd
from sentence_transformers import SentenceTransformer, util
import joblib
import numpy as np
import os

# =========================
# 1. Load dataset
# =========================
DATA_PATH = "data/project_recommendation_dataset_expanded_1 (version 1).csv"
if not os.path.exists(DATA_PATH):
    raise FileNotFoundError(f"Dataset not found at {DATA_PATH}")

# Try reading as tab-delimited first (if file was created with tabs), fallback to comma
try:
    df = pd.read_csv(DATA_PATH, sep='\t', encoding="utf-8")
    if df.shape[1] == 1:  # If only 1 column, file is comma-delimited
        df = pd.read_csv(DATA_PATH, encoding="utf-8")
except:
    df = pd.read_csv(DATA_PATH, encoding="ISO-8859-1")
df.columns = df.columns.str.strip().str.lower().str.replace(" ", "_")
# Handle BOM encoding issues
df.columns = df.columns.str.replace("ï»¿", "")
# Fix column name variations
df.columns = df.columns.str.replace("^recommended_project", "recommended_project", regex=True)
df.columns = df.columns.str.replace("^ï»¿recommended_project", "recommended_project", regex=True)
df = df.loc[:, ~df.columns.str.contains('^unnamed')]

# Debug: Print column names to verify
print(f"📊 Dataset loaded: {len(df)} rows, {len(df.columns)} columns")
print(f"📋 Columns: {list(df.columns)}")

# Fix any data errors: if Interest Area column has "Impact Arena", replace with correct value based on context
if 'interest_area' in df.columns:
    # Fix entries where interest_area was mistakenly set to "Impact Arena" (which should be in "kind" column)
    mask = df['interest_area'].str.lower() == 'impact arena'
    if mask.any():
        # Replace with Mobile Development if it's a mobile app, otherwise Web Development
        mobile_keywords = ['mobile', 'react native', 'android', 'ios', 'flutter']
        data_science_keywords = ['data science', 'pandas', 'numpy', 'plotly', 'dash']
        cybersecurity_keywords = ['cybersecurity', 'security', 'encryption', 'vpn', 'firewall']
        
        def fix_interest_area(row):
            tech = str(row.get('tech_stack', '')).lower()
            desc = str(row.get('description', '')).lower()
            domain = str(row.get('domain_preference', '')).lower()
            
            # Check for mobile
            if any(kw in tech or kw in desc for kw in mobile_keywords) or 'mobile' in domain:
                return 'Mobile Development'
            # Check for data science
            elif any(kw in tech or kw in desc for kw in data_science_keywords) or 'data science' in str(row.get('interest_area', '')).lower():
                return 'Data Science'
            # Check for cybersecurity
            elif any(kw in tech or kw in desc for kw in cybersecurity_keywords):
                return 'Cybersecurity'
            # Default to Web Development
            else:
                return 'Web Development'
        
        df.loc[mask, 'interest_area'] = df.loc[mask].apply(fix_interest_area, axis=1)
        print(f"✅ Fixed {mask.sum()} entries with incorrect Interest Area")

# =========================
# 2. Combine features
# =========================
def combine_features(row):
    # Use lowercase column names after normalization
    # Handle potential column name variations
    project_col = 'recommended_project' if 'recommended_project' in row.index else row.index[0] if len(row.index) > 0 else None
    
    return " ".join([
        str(row.get(project_col, row.get('recommended_project', ''))),
        str(row.get('description', '')),
        str(row.get('tech_stack', '')),
        str(row.get('interest_area', '')),
        str(row.get('domain_preference', '')),
        str(row.get('goal_of_project', ''))
    ])

df["combined"] = df.apply(combine_features, axis=1)

# =========================
# 3. Load SBERT model and create embeddings
# =========================
model = SentenceTransformer("all-MiniLM-L6-v2")
embeddings = model.encode(df["combined"].tolist(), convert_to_tensor=True)

# =========================
# 4. Recommendation Function (Improved)
# =========================
def recommend_projects(user_input, top_k=3, semantic_weight=0.7, feature_weights=None, domain_boost=1.5, min_domain_matches=5):
    """
    Improved project recommendation function.

    user_input: dict with keys:
        - tech_stack: list
        - interest_area: str
        - skill_level: str
        - preferred_duration: str
        - collaboration_type: str
        - goal_of_project: str
        - domain_preference: str
        - section: str (optional) - "impact_arena", "playground", or "all"

    top_k: number of recommendations to return
    semantic_weight: weight of embedding-based similarity (0-1)
    feature_weights: dict specifying boosts for each feature
    domain_boost: multiplier for domain matches
    min_domain_matches: minimum domain matches to apply domain boost
    """
    import numpy as np

    if feature_weights is None:
        feature_weights = {
            "domain": 1.0,
            "interest_area": 0.9,
            "tech_stack": 0.5,
            "skill_level": 0.2,
            "preferred_duration": 0.1,
            "goal_of_project": 0.3,
            "collaboration_type": 0.1
        }

    # =========================
    # 1. Prepare weighted query
    # =========================
    domain_text = user_input.get("domain_preference", "")
    interest_text = user_input.get("interest_area", "")
    tech_text = " ".join(user_input.get("tech_stack", []))
    goal_text = user_input.get("goal_of_project", "")
    other_text = " ".join([
        user_input.get("skill_level", ""),
        user_input.get("preferred_duration", ""),
        user_input.get("collaboration_type", "")
    ])

    # weighted concatenation for embedding
    query = f"{domain_text} " * 3 + f"{interest_text} " * 2 + f"{tech_text} " + f"{goal_text} " + f"{other_text}"
    query_emb = model.encode([query], convert_to_tensor=True)

    # =========================
    # 2. Compute embedding similarity
    # =========================
    similarities = util.cos_sim(query_emb, embeddings).squeeze(0).cpu().numpy()
    similarities *= semantic_weight  # apply semantic weight

    # =========================
    # 3. Domain boosting
    # =========================
    domain_matches = []
    if 'domain_preference' in df.columns:
        domain_matches = df[df['domain_preference'].astype(str).str.lower() == domain_text.lower()].index.tolist()
    if len(domain_matches) >= min_domain_matches:
        similarities[domain_matches] *= domain_boost * feature_weights.get("domain", 1.0)

    # =========================
    # 4. Feature-based boosting
    # =========================
    user_techs = [t.lower() for t in user_input.get("tech_stack", [])]
    for idx, row in df.iterrows():
        # Interest area match
        if str(row['interest_area']).strip().lower() == interest_text.lower():
            similarities[idx] *= 1 + feature_weights.get("interest_area", 0.5)
        # Tech stack matches
        project_techs = [t.strip().lower() for t in str(row['tech_stack']).split(",")]
        tech_matches = len(set(user_techs) & set(project_techs))
        if tech_matches > 0:
            similarities[idx] *= 1 + feature_weights.get("tech_stack", 0.5) * tech_matches
        # Goal match
        if str(row.get('goal_of_project','')).strip().lower() == goal_text.lower():
            similarities[idx] *= 1 + feature_weights.get("goal_of_project", 0.3)
        # Skill level match
        if str(row.get('skill_level','')).strip().lower() == user_input.get("skill_level","").lower():
            similarities[idx] *= 1 + feature_weights.get("skill_level", 0.2)
        # Duration match
        if str(row.get('preferred_duration','')).strip().lower() == user_input.get("preferred_duration","").lower():
            similarities[idx] *= 1 + feature_weights.get("preferred_duration", 0.1)
        # Collaboration match
        if str(row.get('collaboration_type','')).strip().lower() == user_input.get("collaboration_type","").lower():
            similarities[idx] *= 1 + feature_weights.get("collaboration_type", 0.1)

    # =========================
    # 5. Filter by section (Impact Arena vs Playground)
    # =========================
    section_filter = user_input.get("section", "all").lower()
    target_kind = None
    if section_filter == "impact_arena":
        target_kind = "impact arena"
    elif section_filter == "playground":
        target_kind = "playground"
    
    # Filter by kind if section specified
    if target_kind and 'kind' in df.columns:
        kind_mask = df['kind'].astype(str).str.lower().str.strip() == target_kind
        similarities = similarities * kind_mask.values.astype(float)

    # =========================
    # 6. Get top K with duplicate filtering
    # =========================
    top_indices = similarities.argsort()[::-1]
    recommendations = []
    seen_titles = set()
    
    # Get the correct column name for project title
    project_col = 'recommended_project' if 'recommended_project' in df.columns else df.columns[0] if len(df.columns) > 0 else None
    
    for i in top_indices:
        # Skip if section filter is active and this project doesn't match
        if target_kind and 'kind' in df.columns:
            project_kind = str(df.iloc[i].get('kind', '')).lower().strip()
            if project_kind != target_kind:
                continue
        
        row = df.iloc[i]
        title = str(row.get(project_col, row.get('recommended_project', '')))
        if title and title not in seen_titles and similarities[i] > 0:
            project_kind = str(row.get('kind', 'Impact Arena')).strip()
            recommendations.append({
                "project": title,
                "description": str(row.get("description", "")),
                "score": float(similarities[i]),
                "kind": project_kind
            })
            seen_titles.add(title)
        if len(recommendations) >= top_k:
            break

    return recommendations




# =========================
# 5. Save model and embeddings
# =========================
os.makedirs("models", exist_ok=True)
joblib.dump(model, "models/embedding_model.pkl")
joblib.dump(df, "models/projects_dataset.pkl")
joblib.dump(embeddings, "models/project_embeddings.pkl")

print("✅ Model training complete. Embedding model and dataset saved in 'models/' folder.")

# =========================
# 6. Example test
# =========================
if __name__ == "__main__":
    inp =  {
  "tech_stack": ["Python", "TensorFlow"],
  "interest_area": "Machine Learning",
  "skill_level": "Intermediate",
  "preferred_duration": "3 months",
  "collaboration_type": "Team",
  "goal_of_project": "Research",
  "domain_preference": "Healthcare"
}

    recs = recommend_projects(inp, top_k=3)
    print("\n🔮 Top Recommendations:")
    for i, rec in enumerate(recs, start=1):
        print(f"{i}. {rec['project']} (Score: {rec['score']:.2f})")
        if rec['description']:
            print(f"   ↳ {rec['description']}")
