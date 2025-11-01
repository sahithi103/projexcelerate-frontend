# ============================================================================
# COMPLETE main.py - WITH FREE LLM INTEGRATION (Groq + Gemini + HuggingFace)
# ============================================================================

from fastapi import FastAPI, HTTPException, Depends, status, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer
from fastapi.responses import RedirectResponse, JSONResponse
from pydantic import BaseModel, EmailStr
from typing import Optional, List, Dict, Any
import joblib
import os
import jwt
from datetime import datetime, timedelta
from passlib.hash import bcrypt
from sqlmodel import Session, select, SQLModel
import json
from authlib.integrations.starlette_client import OAuth
from starlette.config import Config
from starlette.middleware.sessions import SessionMiddleware
import re

# Import database components
from database import (
    engine, get_session, User, SavedProject, SearchHistory,
    ProjectRating, UserPreferences, GeneratedRoadmap,
    ProjectProgress, Milestone, CodeSnippet, UserBadge
)
from model_training import recommend_projects as trained_recommend

# ============================================================================
# FREE LLM IMPORTS
# ============================================================================
from groq import Groq
import google.generativeai as genai
from huggingface_hub import InferenceClient

# =========================
# Configuration
# =========================
config = Config('.env')

# JWT Configuration
SECRET_KEY = config('SECRET_KEY', default='440d93f3d87f5749f9a4fc6fb4aa1261e6e7f58e8fd413f2dd89394a695cbe22')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60
FRONTEND_URL = config('FRONTEND_URL', default='http://localhost:5173')

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="login")

# OAuth Configuration
oauth = OAuth(config)
oauth.register(
    name='google',
    client_id=config.get('GOOGLE_CLIENT_ID'),
    client_secret=config.get('GOOGLE_CLIENT_SECRET'),
    server_metadata_url='https://accounts.google.com/.well-known/openid-configuration',
    client_kwargs={'scope': 'openid email profile'}
)

# ============================================================================
# INITIALIZE FREE LLM SERVICES (Groq primary, Gemini/HF backups)
# ============================================================================

print("=" * 60)
print("🤖 Initializing AI Services...")
print("=" * 60)

# Initialize Groq (PRIMARY - Fastest & Free)
groq_client = None
try:
    groq_api_key = config('GROQ_API_KEY', default='')
    if groq_api_key:
        groq_client = Groq(api_key=groq_api_key)
        print("✅ Groq initialized (PRIMARY - FREE & FAST)")
    else:
        print("⚠️  Groq API key not found")
except Exception as e:
    print(f"❌ Groq initialization failed: {e}")

# Initialize Gemini (BACKUP 1 - High Quality)
gemini_model = None
try:
    gemini_api_key = config('GEMINI_API_KEY', default='')
    if gemini_api_key:
        genai.configure(api_key=gemini_api_key)
        # Use a currently available Flash variant
        gemini_model = genai.GenerativeModel(
            'gemini-1.5-flash-latest',
            generation_config={
                "temperature": 0.7,
                "top_p": 0.95,
                "max_output_tokens": 8192,
            }
        )
        print("✅ Gemini initialized (BACKUP 1 - FREE)")
    else:
        print("⚠️  Gemini API key not found")
except Exception as e:
    print(f"❌ Gemini initialization failed: {e}")

# Initialize HuggingFace (BACKUP 2 - Fallback)
hf_client = None
try:
    hf_api_key = config('HUGGINGFACE_API_KEY', default='')
    if hf_api_key:
        hf_client = InferenceClient(token=hf_api_key)
        print("✅ HuggingFace initialized (BACKUP 2 - FREE)")
    else:
        print("⚠️  HuggingFace API key not found")
except Exception as e:
    print(f"❌ HuggingFace initialization failed: {e}")

# Check if at least one service is available
if not any([groq_client, gemini_model, hf_client]):
    print("❌ WARNING: No AI services available for roadmap generation!")
    print("   Add at least one API key to .env file")
else:
    available = []
    if groq_client: available.append("Groq")
    if gemini_model: available.append("Gemini")
    if hf_client: available.append("HuggingFace")
    print(f"📊 Available AI services: {', '.join(available)}")

print("=" * 60)

# =========================
# Load ML Models
# =========================
MODEL_PATH = "models/embedding_model.pkl"
EMBEDDINGS_PATH = "models/project_embeddings.pkl"
DATASET_PATH = "models/projects_dataset.pkl"

for path in [MODEL_PATH, EMBEDDINGS_PATH, DATASET_PATH]:
    if not os.path.exists(path):
        raise FileNotFoundError(f"❌ Required file not found: {path}")

model = joblib.load(MODEL_PATH)
embeddings = joblib.load(EMBEDDINGS_PATH)
df = joblib.load(DATASET_PATH)

# =========================
# FastAPI Setup
# =========================
app = FastAPI(
    title="ProjeXcelerate API",
    version="2.0",
    description="AI-powered project recommendation platform with FREE roadmap generation"
)

# =========================
# Create Database Tables
# =========================
@app.on_event("startup")
def on_startup():
    """Initialize database on startup"""
    from database import check_database_integrity
    
    print("=" * 60)
    print("🚀 ProjeXcelerate API Starting...")
    print("=" * 60)
    
    db_exists = check_database_integrity()
    
    if db_exists:
        print("✅ Using existing database (data preserved)")
    else:
        print("📝 Creating new database...")
        SQLModel.metadata.create_all(engine)
        print("✅ Database initialized")
    
    SQLModel.metadata.create_all(engine)
    print("=" * 60)

app.add_middleware(
    SessionMiddleware,
    secret_key=SECRET_KEY,
    max_age=3600,
    same_site="lax",
    https_only=False
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# =========================
# Pydantic Models
# =========================

class UserSignup(BaseModel):
    username: str
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    username: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str

class UserInput(BaseModel):
    tech_stack: list[str]
    interest_area: str
    skill_level: str
    preferred_duration: str
    collaboration_type: str
    goal_of_project: str
    domain_preference: str
    top_k: int = 3
    section: Optional[str] = "all"  # "impact_arena", "playground", or "all"

class SaveProjectRequest(BaseModel):
    project_name: str
    description: str
    domain_preference: str
    tech_stack: str
    skill_level: str
    preferred_duration: str
    match_score: float
    uniqueness: int
    notes: Optional[str] = None

class UpdateNotesRequest(BaseModel):
    notes: Optional[str] = None

class BulkDeleteRequest(BaseModel):
    project_ids: List[int]

class RateProjectRequest(BaseModel):
    project_name: str
    rating: int
    feedback: Optional[str] = None
    helpful: bool = True

class UserProfileForRoadmap(BaseModel):
    """User profile for roadmap personalization"""
    skill_level: str
    learning_style: str
    time_commitment: str
    programming_languages: List[str] = []
    prior_experience: Optional[str] = ""
    learning_goals: Optional[str] = ""
    strengths: Optional[str] = ""
    weaknesses: Optional[str] = ""
    deadline: Optional[str] = None

class RoadmapGenerationRequest(BaseModel):
    """Request to generate AI-powered roadmap"""
    project_name: str
    description: str
    domain: str
    tech_stack: str
    difficulty: str
    duration: str
    match_score: float
    user_profile: UserProfileForRoadmap


# =========================
# Progress Tracking Models
# =========================

class StartProjectRequest(BaseModel):
    project_name: str
    roadmap: List[Dict[str, Any]]  # The roadmap stages/milestones

class UpdateMilestoneRequest(BaseModel):
    milestone_id: int
    is_completed: bool
    code_snippets: Optional[List[Dict[str, str]]] = None  # [{"language": "python", "code": "...", "filename": "app.py"}]

class SaveCodeSnippetRequest(BaseModel):
    milestone_id: int
    language: str
    code_content: str
    filename: Optional[str] = None

# =========================
# Helper Functions
# =========================

def get_user_by_username(session: Session, username: str) -> Optional[User]:
    """Get user by username"""
    statement = select(User).where(User.username == username)
    result = session.exec(statement).first()
    return result

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

def verify_token(token: str = Depends(oauth2_scheme)):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

def get_current_user(
    token: dict = Depends(verify_token),
    session: Session = Depends(get_session)
) -> User:
    username = token.get("sub")
    user = get_user_by_username(session, username)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

def calculate_startup_potential(project_data, tech_stack, domain):
    """Calculate startup potential score (0-100)"""
    score = 40  # Base score
    
    # Tech stack indicators
    startup_tech = ['Blockchain', 'AI', 'ML', 'IoT', 'AR', 'VR']
    if any(tech in tech_stack for tech in startup_tech):
        score += 20
    
    # Domain indicators
    startup_domains = ['Finance', 'Healthcare', 'E-commerce', 'Logistics', 'Energy', 'Social Media']
    if domain in startup_domains:
        score += 15
    
    # Goal indicators
    goal = str(project_data.get('goal_of_project', '')).lower()
    if 'startup' in goal or 'research' in goal:
        score += 25
    
    # Description keywords
    desc = str(project_data.get('description', '')).lower()
    startup_keywords = ['marketplace', 'platform', 'saas', 'solution', 'scalable', 'business']
    if any(kw in desc for kw in startup_keywords):
        score += 10
    
    return min(score, 100)

def calculate_effort_score(duration_str, skill_level):
    """Calculate effort score (1-5, where 5 is highest effort)"""
    duration = str(duration_str).lower()
    
    if '1 month' in duration or '1.5 months' in duration:
        base_effort = 2
    elif '2 months' in duration or '2.5 months' in duration:
        base_effort = 3
    elif '3 months' in duration or '3.5 months' in duration:
        base_effort = 4
    else:
        base_effort = 3
    
    if skill_level.lower() == 'advanced':
        base_effort += 1
    elif skill_level.lower() == 'beginner':
        base_effort = max(1, base_effort - 1)
    
    return min(base_effort, 5)

def generate_interview_questions(project_name, tech_stack, domain):
    """Generate relevant interview questions for the project"""
    questions = []
    
    # General questions
    questions.append(f"What motivated you to build {project_name}?")
    questions.append(f"What was the biggest technical challenge you faced?")
    
    # Tech-specific questions
    if 'React' in tech_stack or 'Node.js' in tech_stack:
        questions.append("How did you handle state management in your application?")
        questions.append("What optimization techniques did you implement?")
    
    if 'Python' in tech_stack and ('AI' in tech_stack or 'ML' in tech_stack):
        questions.append("How did you approach model training and data preprocessing?")
        questions.append("What metrics did you use to evaluate your model's performance?")
    
    if 'Blockchain' in tech_stack or 'Solidity' in tech_stack:
        questions.append("How did you ensure security in your smart contracts?")
        questions.append("What consensus mechanism did you use and why?")
    
    if 'Database' in tech_stack or 'MongoDB' in tech_stack or 'PostgreSQL' in tech_stack:
        questions.append("How did you design your database schema?")
        questions.append("What indexing strategies did you implement?")
    
    # Domain-specific questions
    if domain == 'Healthcare':
        questions.append("How did you handle data privacy and HIPAA compliance?")
    
    if domain == 'Finance':
        questions.append("What security measures did you implement for financial data?")
    
    # General best practices
    questions.append("How did you test your application?")
    questions.append("What would you do differently if you built this project again?")
    questions.append("How did you handle scalability concerns?")
    
    return questions[:8]  # Return top 8 questions

def generate_pitch_template(project_name, description, domain, problem_statement):
    """Generate startup pitch template"""
    if not problem_statement:
        # Infer problem from description
        if 'help' in description.lower() or 'solve' in description.lower():
            problem = f"Users struggle with {description.split(',')[0] if ',' in description else description[:50]}"
        else:
            problem = f"Current solutions in {domain} lack efficiency and user-friendliness"
    else:
        problem = problem_statement
    
    solution = f"{project_name} addresses this by {description[:100]}"
    
    mvp_features = [
        "Core user authentication and basic UI",
        "Primary functionality demonstration",
        "Basic data storage and retrieval"
    ]
    
    return {
        "problem": problem,
        "solution": solution,
        "target_audience": f"{domain} professionals and end-users",
        "mvp_features": mvp_features,
        "market_opportunity": f"Growing demand in {domain} sector",
        "next_steps": [
            "Validate MVP with 10-20 beta users",
            "Gather feedback and iterate",
            "Plan monetization strategy",
            "Consider scaling infrastructure"
        ]
    }

def generate_recruiter_preview(project_name, tech_stack, domain, skill_level, match_score):
    """Generate what recruiters see - resume-optimized summary"""
    tech_list = [t.strip() for t in tech_stack.split(',')][:5]
    
    impact_statements = {
        'High': ['Demonstrates end-to-end development capabilities', 
                'Shows practical application of modern technologies',
                'Addresses real-world problems in production-ready manner'],
        'Medium': ['Good demonstration of technical skills',
                  'Shows understanding of software development lifecycle',
                  'Relevant to industry needs'],
        'Low': ['Basic project showcasing fundamental skills',
               'Good learning project for portfolio']
    }
    
    if match_score > 2.0:
        impact = impact_statements['High']
    elif match_score > 1.5:
        impact = impact_statements['Medium']
    else:
        impact = impact_statements['Low']
    
    return {
        "tech_stack_highlights": tech_list,
        "domain_relevance": f"Relevant to {domain} sector roles",
        "skill_demonstration": f"Demonstrates {skill_level} level proficiency",
        "impact": impact[0],
        "resume_value": "High" if match_score > 2.0 else "Medium" if match_score > 1.5 else "Good"
    }

def generate_mvp_breakdown(project_name, description, duration):
    """Generate MVP vs Full Product breakdown"""
    duration_months = float(duration.split()[0]) if duration.split()[0].replace('.', '').isdigit() else 2
    
    mvp_weeks = max(2, int(duration_months * 4 * 0.4))  # 40% of total time for MVP
    full_product_weeks = int(duration_months * 4)
    
    return {
        "mvp": {
            "duration": f"{mvp_weeks} weeks",
            "features": [
                "Core functionality working end-to-end",
                "Basic UI/UX sufficient for demonstration",
                "Essential features only",
                "Local deployment or basic cloud hosting"
            ],
            "deliverable": "Working prototype that solves the core problem"
        },
        "full_product": {
            "duration": f"{full_product_weeks} weeks",
            "additional_features": [
                "Enhanced UI/UX with polish",
                "Advanced features and optimizations",
                "Comprehensive error handling",
                "Production deployment with CI/CD",
                "Documentation and testing",
                "Performance optimization"
            ],
            "deliverable": "Production-ready application"
        },
        "scaling_path": [
            "Phase 1: MVP - Validate core concept (2-4 weeks)",
            "Phase 2: Enhanced features based on feedback (2-4 weeks)",
            "Phase 3: Production deployment and optimization (1-2 weeks)"
        ]
    }

def generate_deployment_guidance(tech_stack, skill_level):
    """Generate deployment recommendations"""
    deployment_options = []
    
    if 'React' in tech_stack or 'Node.js' in tech_stack:
        deployment_options.append({
            "platform": "Vercel / Netlify",
            "difficulty": "Easy",
            "cost": "Free tier available",
            "best_for": "Frontend and full-stack apps"
        })
        deployment_options.append({
            "platform": "Heroku",
            "difficulty": "Easy",
            "cost": "Free tier available",
            "best_for": "Quick prototyping"
        })
    
    if 'Python' in tech_stack:
        deployment_options.append({
            "platform": "Railway / Render",
            "difficulty": "Easy",
            "cost": "Free tier available",
            "best_for": "Python backends"
        })
        deployment_options.append({
            "platform": "AWS / Google Cloud",
            "difficulty": "Medium",
            "cost": "Pay as you go",
            "best_for": "Scalable production apps"
        })
    
    if 'Mobile' in tech_stack or 'React Native' in tech_stack:
        deployment_options.append({
            "platform": "App Store / Play Store",
            "difficulty": "Medium",
            "cost": "One-time fees ($99/$25)",
            "best_for": "Mobile applications"
        })
    
    return {
        "recommended": deployment_options[0] if deployment_options else {
            "platform": "Vercel",
            "difficulty": "Easy",
            "cost": "Free"
        },
        "alternatives": deployment_options[1:] if len(deployment_options) > 1 else [],
        "steps": [
            "1. Prepare your codebase (remove secrets, optimize)",
            "2. Set up version control (GitHub recommended)",
            "3. Choose deployment platform based on tech stack",
            "4. Configure environment variables",
            "5. Deploy and test",
            "6. Set up custom domain (optional)"
        ]
    }

def enrich_recommendations(recommendations, user_input):
    """Add comprehensive metadata to recommendations"""
    enriched = []
    for rec in recommendations:
        project_name = rec["project"]
        project_row = df[df['recommended_project'] == project_name]
        
        if not project_row.empty:
            project_data = project_row.iloc[0]
            
            # Calculate uniqueness
            uniqueness = 60
            tech_stack = str(project_data.get('tech_stack', ''))
            if 'Blockchain' in tech_stack or 'Solidity' in tech_stack:
                uniqueness += 15
            if 'AI' in tech_stack or 'ML' in tech_stack or 'BERT' in tech_stack:
                uniqueness += 10
            
            domain = project_data.get('domain_preference', 'General')
            skill_level = project_data.get('skill_level', 'Intermediate')
            duration = project_data.get('preferred_duration', '2-3 months')
            description = rec.get('description', project_data.get('description', ''))
            
            # Calculate new metrics
            startup_potential = calculate_startup_potential(project_data, tech_stack, domain)
            effort_score = calculate_effort_score(duration, skill_level)
            
            # Generate new content
            interview_questions = generate_interview_questions(project_name, tech_stack, domain)
            pitch_template = generate_pitch_template(project_name, description, domain, None)
            recruiter_preview = generate_recruiter_preview(project_name, tech_stack, domain, skill_level, rec.get('score', 0))
            mvp_breakdown = generate_mvp_breakdown(project_name, description, duration)
            deployment_guidance = generate_deployment_guidance(tech_stack, skill_level)
            
            # Enhanced roadmap
            roadmap = [
                {"stage": "MVP", "description": mvp_breakdown['mvp']['deliverable'], "duration": mvp_breakdown['mvp']['duration']},
                {"stage": "Stage 2", "description": "Add enhanced features and optimizations", "duration": "2-4 weeks"},
                {"stage": "Stage 3", "description": "Polish UI, add documentation, and deploy", "duration": "1-2 weeks"}
            ]
            
            resume_bullet = (
                f"Built {project_name} using {tech_stack}, demonstrating expertise in "
                f"{domain}. {description[:100]}"
            )
            
            # Calculate metrics (mock data for now - can be enhanced with real tracking)
            metrics = {
                "recommendation_accuracy": round(rec.get('score', 0) * 33.33, 1),  # Convert score to percentage
                "recall_score": round(min(100, uniqueness * 0.8), 1),
                "business_impact": "High" if startup_potential > 70 else "Medium" if startup_potential > 50 else "Good"
            }
            
            # Get kind/section from dataset
            kind = str(project_data.get('kind', 'Impact Arena')).strip()
            section_type = "impact_arena" if kind.lower() == "impact arena" else "playground"
            
            enriched_rec = {
                **rec,
                "domain_preference": domain,
                "skill_level": skill_level,
                "tech_stack": tech_stack,
                "preferred_duration": duration,
                "uniqueness": min(uniqueness, 95),
                "roadmap": roadmap,
                "resume_bullet": resume_bullet,
                "time_estimate": duration,
                
                # SECTION FIELD
                "kind": kind,
                "section": section_type,
                
                # NEW FIELDS
                "startup_potential": startup_potential,
                "startup_potential_label": "High" if startup_potential > 70 else "Medium" if startup_potential > 50 else "Emerging",
                "effort_score": effort_score,
                "effort_label": ["Very Low", "Low", "Moderate", "High", "Very High"][effort_score - 1],
                "interview_questions": interview_questions,
                "pitch_template": pitch_template,
                "recruiter_preview": recruiter_preview,
                "mvp_breakdown": mvp_breakdown,
                "deployment_guidance": deployment_guidance,
                "metrics": metrics,
                "dataset_sources": "Project dataset curated from industry best practices and real-world problem statements",
                "feasibility": "Weeks-scale project - suitable for portfolio and learning"
            }
            enriched.append(enriched_rec)
    
    return enriched

# ============================================================================
# ROADMAP GENERATION WITH FALLBACK
# ============================================================================

def build_roadmap_prompt(project: Dict[str, Any], user_profile: UserProfileForRoadmap) -> tuple[str, str]:
    """Build intelligent prompts for LLM roadmap generation"""
    
    system_prompt = """You are an elite technical mentor and project guide with 15+ years of experience. You create hyper-personalized, step-by-step roadmaps that take learners from zero to deployment.

CRITICAL: Return ONLY valid JSON. No markdown, no code blocks, no explanations outside JSON.

Your roadmaps include:
- Week-by-week breakdown with specific tasks
- Curated resources (videos, articles, datasets, GitHub repos)
- Mentor tips (pro tips, common pitfalls, focus areas)
- Success criteria for each task
- Time estimates based on user's availability
- Portfolio guidance and deployment strategies"""

    time_mappings = {
        'light': {'hours_week': 7, 'description': '5-10 hours/week'},
        'moderate': {'hours_week': 15, 'description': '10-20 hours/week'},
        'intensive': {'hours_week': 25, 'description': '20-30 hours/week'},
        'full_time': {'hours_week': 40, 'description': '30+ hours/week'}
    }
    
    time_info = time_mappings.get(user_profile.time_commitment, time_mappings['moderate'])
    
    user_prompt = f"""Generate a detailed project roadmap:

PROJECT: {project.get('project_name')}
Description: {project.get('description')}
Domain: {project.get('domain')}
Tech Stack: {project.get('tech_stack')}
Difficulty: {project.get('difficulty')}
Duration: {project.get('duration')}

USER PROFILE:
- Skill Level: {user_profile.skill_level.upper()}
- Learning Style: {user_profile.learning_style.upper()}
- Time Available: {time_info['description']} ({time_info['hours_week']}h/week)
- Known Tech: {', '.join(user_profile.programming_languages) if user_profile.programming_languages else 'Beginner'}
- Prior Experience: {user_profile.prior_experience or 'None'}
- Goals: {user_profile.learning_goals or 'Build this project successfully'}

Return JSON with this structure:
{{
  "roadmap_summary": {{
    "total_weeks": <number>,
    "total_hours": <number>,
    "key_outcomes": ["outcome1", "outcome2", "outcome3"]
  }},
  "weeks": [
    {{
      "week_number": 1,
      "title": "Week title",
      "focus_area": "Main objective",
      "time_breakdown": {{"learning": <hrs>, "coding": <hrs>, "review": <hrs>}},
      "tasks": [
        {{
          "task_number": 1,
          "description": "Specific task",
          "estimated_hours": <hrs>,
          "difficulty": "beginner|intermediate|advanced",
          "success_criteria": "Clear definition of done",
          "tools_needed": ["tool1", "tool2"]
        }}
      ],
      "resources": {{
        "videos": [{{"title": "...", "url": "https://youtube.com/...", "duration": "15min"}}],
        "articles": [{{"title": "...", "url": "https://...", "read_time": "10min"}}],
        "github_repos": [{{"name": "...", "url": "https://github.com/...", "use_case": "..."}}]
      }},
      "mentor_tips": ["💡 Pro tip: ...", "⚠️ Watch out: ..."]
    }}
  ],
  "portfolio_guide": {{
    "readme_sections": ["section1", "section2"],
    "resume_bullets": ["bullet1", "bullet2"],
    "deployment_steps": ["step1", "step2"]
  }}
}}"""

    return system_prompt, user_prompt

def generate_roadmap_with_fallback(system_prompt: str, user_prompt: str) -> tuple[Dict[str, Any], str]:
    """Try Groq first, fallback to Gemini, then HuggingFace"""
    
    # Try 1: Groq (PRIMARY)
    if groq_client:
        try:
            print("🔄 Trying Groq (PRIMARY)...")
            groq_models = [
                "llama-3.3-70b-versatile",
                "llama-3.1-8b-instant",
                "mixtral-8x7b-32768",
            ]
            last_error = None
            for groq_model in groq_models:
                try:
                    response = groq_client.chat.completions.create(
                        model=groq_model,
                        messages=[
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_prompt}
                        ],
                        temperature=0.7,
                        max_tokens=8000,
                        response_format={"type": "json_object"}
                    )
                    response_text = response.choices[0].message.content
                    roadmap_data = json.loads(response_text)
                    print(f"✅ Success with Groq ({groq_model})")
                    return roadmap_data, "groq"
                except Exception as ge:
                    print(f"⚠️  Groq model {groq_model} failed: {ge}")
                    last_error = ge
            if last_error:
                raise last_error
        except Exception as e:
            print(f"❌ Groq failed: {str(e)}")
    
    # Try 2: Gemini (BACKUP 1)
    if gemini_model:
        try:
            print("🔄 Trying Gemini (BACKUP 1)...")
            full_prompt = f"{system_prompt}\n\n{user_prompt}\n\nReturn ONLY valid JSON."
            response = gemini_model.generate_content(full_prompt)
            response_text = response.text
            
            # Extract JSON from response
            json_match = re.search(r'\{.*\}', response_text, re.DOTALL)
            if json_match:
                roadmap_data = json.loads(json_match.group())
            else:
                roadmap_data = json.loads(response_text)
            
            print("✅ Success with Gemini")
            return roadmap_data, "gemini"
        except Exception as e:
            print(f"❌ Gemini failed: {str(e)}")
    
    # Try 3: HuggingFace (BACKUP 2)
    if hf_client:
        try:
            print("🔄 Trying HuggingFace (BACKUP 2)...")
            full_prompt = f"{system_prompt}\n\n{user_prompt}"
            response_text = hf_client.text_generation(
                full_prompt,
                model="mistralai/Mixtral-8x7B-Instruct-v0.1",
                max_new_tokens=1500,
                temperature=0.7,
                do_sample=True,
            )
            json_match = re.search(r'\{[\s\S]*\}', response_text)
            if json_match:
                roadmap_data = json.loads(json_match.group())
            else:
                roadmap_data = json.loads(response_text)
            print("✅ Success with HuggingFace")
            return roadmap_data, "huggingface"
        except Exception as e:
            print(f"❌ HuggingFace failed: {str(e)}")
    
    raise HTTPException(
        status_code=503,
        detail="All AI services unavailable. Please try again later."
    )

# =========================
# Authentication Endpoints
# =========================

@app.post("/signup", response_model=dict)
def signup(user_data: UserSignup, session: Session = Depends(get_session)):
    """Register a new user"""
    
    existing_user = get_user_by_username(session, user_data.username)
    if existing_user:
        raise HTTPException(status_code=400, detail="Username already taken")
    
    statement = select(User).where(User.email == user_data.email)
    existing_email = session.exec(statement).first()
    if existing_email:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    hashed_password = bcrypt.hash(user_data.password)
    new_user = User(
        username=user_data.username,
        email=user_data.email,
        password=hashed_password,
        created_at=datetime.utcnow()
    )
    
    session.add(new_user)
    session.commit()
    session.refresh(new_user)
    
    return {
        "message": "User registered successfully",
        "username": new_user.username,
        "email": new_user.email
    }

@app.post("/login", response_model=Token)
def login(user_data: UserLogin, session: Session = Depends(get_session)):
    """Login and get access token"""
    
    user = get_user_by_username(session, user_data.username)
    
    if not user:
        raise HTTPException(status_code=401, detail="Invalid username or password")
    
    if not bcrypt.verify(user_data.password, user.password):
        raise HTTPException(status_code=401, detail="Invalid username or password")
    
    user.last_login = datetime.utcnow()
    session.add(user)
    session.commit()
    
    access_token = create_access_token({"sub": user.username})
    
    return {
        "access_token": access_token,
        "token_type": "bearer"
    }

@app.get("/auth/google")
async def google_login(request: Request):
    """Redirect to Google OAuth login"""
    redirect_uri = request.url_for('google_callback')
    return await oauth.google.authorize_redirect(request, redirect_uri)

@app.get("/auth/google/callback")
async def google_callback(request: Request, session: Session = Depends(get_session)):
    """Handle Google OAuth callback"""
    try:
        token = await oauth.google.authorize_access_token(request)
        user_info = token.get('userinfo')
        
        if not user_info:
            raise HTTPException(status_code=400, detail="Failed to get user info from Google")
        
        email = user_info.get('email')
        
        statement = select(User).where(User.email == email)
        existing_user = session.exec(statement).first()
        
        if existing_user:
            existing_user.last_login = datetime.utcnow()
            session.add(existing_user)
            session.commit()
            user = existing_user
        else:
            username = email.split('@')[0]
            base_username = username
            counter = 1
            while get_user_by_username(session, username):
                username = f"{base_username}{counter}"
                counter += 1
            
            new_user = User(
                username=username,
                email=email,
                password="",
                created_at=datetime.utcnow(),
                last_login=datetime.utcnow()
            )
            session.add(new_user)
            session.commit()
            session.refresh(new_user)
            user = new_user
        
        access_token = create_access_token({"sub": user.username})
        redirect_url = f"{FRONTEND_URL}/auth/callback?token={access_token}"
        return RedirectResponse(url=redirect_url)
    
    except Exception as e:
        print(f"OAuth error: {str(e)}")
        error_url = f"{FRONTEND_URL}/login?error=oauth_failed"
        return RedirectResponse(url=error_url)

# =========================
# Recommendation Endpoints
# =========================

@app.post("/recommend")
def get_recommendations(
    user_input: UserInput,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """Get AI-powered project recommendations filtered by section (Impact Arena or Playground)"""
    
    # Convert section parameter for recommendation function
    user_input_dict = user_input.dict()
    section = user_input_dict.get("section", "all")
    
    # Normalize section value
    if section == "impact_arena":
        user_input_dict["section"] = "impact_arena"
    elif section == "playground":
        user_input_dict["section"] = "playground"
    else:
        user_input_dict["section"] = "all"
    
    base_recs = trained_recommend(user_input_dict, top_k=user_input.top_k)
    enriched_recs = enrich_recommendations(base_recs, user_input_dict)
    
    search_record = SearchHistory(
        user_id=current_user.id,
        tech_stack=json.dumps(user_input.tech_stack),
        interest_area=user_input.interest_area,
        skill_level=user_input.skill_level,
        preferred_duration=user_input.preferred_duration,
        collaboration_type=user_input.collaboration_type,
        goal_of_project=user_input.goal_of_project,
        domain_preference=user_input.domain_preference,
        total_results=len(enriched_recs),
        top_match_score=enriched_recs[0]["score"] if enriched_recs else 0.0,
        searched_at=datetime.utcnow()
    )
    session.add(search_record)
    session.commit()
    
    return {
        "recommendations": enriched_recs,
        "total": len(enriched_recs),
        "user": current_user.username
    }

# ============================================================================
# ROADMAP GENERATION ENDPOINT (FREE LLM)
# ============================================================================

@app.post("/projects/generate-roadmap")
async def generate_project_roadmap(
    request: RoadmapGenerationRequest,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """Generate FREE AI-powered roadmap using Groq/Gemini/HuggingFace"""
    
    if not any([groq_client, gemini_model, hf_client]):
        raise HTTPException(
            status_code=503,
            detail="AI roadmap service not configured. Please add API keys to .env"
        )
    
    try:
        print(f"\n{'='*60}")
        print(f"🎯 Generating roadmap for: {request.project_name}")
        print(f"👤 User: {current_user.username} ({request.user_profile.skill_level})")
        print(f"{'='*60}\n")
        
        system_prompt, user_prompt = build_roadmap_prompt(
            {
                'project_name': request.project_name,
                'description': request.description,
                'domain': request.domain,
                'tech_stack': request.tech_stack,
                'difficulty': request.difficulty,
                'duration': request.duration,
                'match_score': request.match_score
            },
            request.user_profile
        )
        
        roadmap_data, provider_used = generate_roadmap_with_fallback(system_prompt, user_prompt)
        
        roadmap_data['generated_by'] = provider_used
        roadmap_data['generated_at'] = datetime.utcnow().isoformat()
        roadmap_data['cost'] = 0.0
        roadmap_data['project_info'] = {
            'project_name': request.project_name,
            'domain': request.domain,
            'difficulty': request.difficulty
        }
        
        generated_roadmap = GeneratedRoadmap(
            user_id=current_user.id,
            project_name=request.project_name,
            roadmap_data=json.dumps(roadmap_data),
            user_profile_data=json.dumps(request.user_profile.dict()),
            generated_at=datetime.utcnow(),
            last_accessed=datetime.utcnow()
        )
        
        session.add(generated_roadmap)
        session.commit()
        session.refresh(generated_roadmap)
        
        print(f"\n✅ Roadmap generated successfully using {provider_used.upper()}")
        print(f"📊 Saved to database (ID: {generated_roadmap.id})")
        print(f"💰 Cost: $0.00 (FREE)\n")
        
        return {
            "success": True,
            "roadmap": roadmap_data,
            "generated_at": datetime.utcnow().isoformat(),
            "provider": provider_used,
            "cost": 0.0,
            "roadmap_id": generated_roadmap.id
        }
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"\n❌ Error generating roadmap: {str(e)}\n")
        raise HTTPException(
            status_code=500,
            detail=f"Roadmap generation failed: {str(e)}"
        )

@app.get("/projects/roadmap/{project_name}")
async def get_project_roadmap(
    project_name: str,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """Get saved roadmap for a project"""
    
    statement = select(GeneratedRoadmap).where(
        GeneratedRoadmap.user_id == current_user.id,
        GeneratedRoadmap.project_name == project_name
    ).order_by(GeneratedRoadmap.generated_at.desc())
    
    roadmap = session.exec(statement).first()
    
    if not roadmap:
        raise HTTPException(
            status_code=404,
            detail="No roadmap found. Generate one first."
        )
    
    roadmap.last_accessed = datetime.utcnow()
    session.add(roadmap)
    session.commit()
    
    return {
        "success": True,
        "roadmap": json.loads(roadmap.roadmap_data),
        "generated_at": roadmap.generated_at.isoformat(),
        "last_accessed": roadmap.last_accessed.isoformat()
    }

# =========================
# Saved Projects Endpoints
# =========================

@app.post("/projects/save")
def save_project(
    project_data: SaveProjectRequest,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """Save a project to user's favorites"""
    
    statement = select(SavedProject).where(
        SavedProject.user_id == current_user.id,
        SavedProject.project_name == project_data.project_name
    )
    existing = session.exec(statement).first()
    
    if existing:
        raise HTTPException(status_code=400, detail="Project already saved")
    
    saved_project = SavedProject(
        user_id=current_user.id,
        project_name=project_data.project_name,
        description=project_data.description,
        domain_preference=project_data.domain_preference,
        tech_stack=project_data.tech_stack,
        skill_level=project_data.skill_level,
        preferred_duration=project_data.preferred_duration,
        match_score=project_data.match_score,
        uniqueness=project_data.uniqueness,
        notes=project_data.notes,
        saved_at=datetime.utcnow()
    )
    
    session.add(saved_project)
    session.commit()
    session.refresh(saved_project)
    
    return {
        "message": "Project saved successfully",
        "project": saved_project.project_name
    }

@app.get("/projects/saved")
def get_saved_projects(
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """Get all saved projects for current user"""
    
    statement = select(SavedProject).where(SavedProject.user_id == current_user.id)
    saved_projects = session.exec(statement).all()
    
    return {
        "saved_projects": [
            {
                "id": proj.id,
                "project_name": proj.project_name,
                "description": proj.description,
                "domain_preference": proj.domain_preference,
                "tech_stack": proj.tech_stack,
                "match_score": proj.match_score,
                "uniqueness": proj.uniqueness,
                "saved_at": proj.saved_at.isoformat(),
                "notes": proj.notes
            }
            for proj in saved_projects
        ],
        "total": len(saved_projects)
    }

@app.delete("/projects/saved/{project_id}")
def unsave_project(
    project_id: int,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """Remove a project from saved projects"""
    
    statement = select(SavedProject).where(
        SavedProject.id == project_id,
        SavedProject.user_id == current_user.id
    )
    project = session.exec(statement).first()
    
    if not project:
        raise HTTPException(status_code=404, detail="Saved project not found")
    
    session.delete(project)
    session.commit()
    
    return {"message": "Project removed from saved projects"}

@app.get("/projects/saved/check/{project_name}")
def check_saved_status(
    project_name: str,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """Check if a project is already saved by the user"""
    
    statement = select(SavedProject).where(
        SavedProject.user_id == current_user.id,
        SavedProject.project_name == project_name
    )
    project = session.exec(statement).first()
    
    return {
        "is_saved": project is not None,
        "saved_project_id": project.id if project else None
    }

@app.put("/projects/saved/{project_id}/notes")
def update_saved_project_notes(
    project_id: int,
    notes_request: UpdateNotesRequest,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """Update notes for a saved project"""
    
    statement = select(SavedProject).where(
        SavedProject.id == project_id,
        SavedProject.user_id == current_user.id
    )
    project = session.exec(statement).first()
    
    if not project:
        raise HTTPException(status_code=404, detail="Saved project not found")
    
    project.notes = notes_request.notes
    session.add(project)
    session.commit()
    session.refresh(project)
    
    return {
        "message": "Notes updated successfully",
        "project": project.project_name,
        "notes": project.notes
    }

@app.post("/projects/saved/bulk-delete")
def bulk_delete_saved_projects(
    request: BulkDeleteRequest,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """Delete multiple saved projects at once"""
    
    if not request.project_ids:
        raise HTTPException(status_code=400, detail="No project IDs provided")
    
    statement = select(SavedProject).where(
        SavedProject.id.in_(request.project_ids),
        SavedProject.user_id == current_user.id
    )
    projects = session.exec(statement).all()
    
    if len(projects) != len(request.project_ids):
        raise HTTPException(status_code=404, detail="Some projects not found or don't belong to user")
    
    for project in projects:
        session.delete(project)
    
    session.commit()
    
    return {
        "message": f"Successfully deleted {len(projects)} project(s)",
        "deleted_count": len(projects)
    }

@app.get("/projects/saved/{project_id}")
def get_saved_project_details(
    project_id: int,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """Get detailed information about a specific saved project"""
    
    statement = select(SavedProject).where(
        SavedProject.id == project_id,
        SavedProject.user_id == current_user.id
    )
    project = session.exec(statement).first()
    
    if not project:
        raise HTTPException(status_code=404, detail="Saved project not found")
    
    return {
        "id": project.id,
        "project_name": project.project_name,
        "description": project.description,
        "domain_preference": project.domain_preference,
        "tech_stack": project.tech_stack,
        "skill_level": project.skill_level,
        "preferred_duration": project.preferred_duration,
        "match_score": project.match_score,
        "uniqueness": project.uniqueness,
        "saved_at": project.saved_at.isoformat(),
        "notes": project.notes
    }

# =========================
# Rating Endpoints
# =========================

@app.post("/projects/rate")
def rate_project(
    rating_data: RateProjectRequest,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """Rate a recommended project"""
    
    statement = select(ProjectRating).where(
        ProjectRating.user_id == current_user.id,
        ProjectRating.project_name == rating_data.project_name
    )
    existing = session.exec(statement).first()
    
    if existing:
        existing.rating = rating_data.rating
        existing.feedback = rating_data.feedback
        existing.helpful = rating_data.helpful
        existing.rated_at = datetime.utcnow()
        session.add(existing)
    else:
        new_rating = ProjectRating(
            user_id=current_user.id,
            project_name=rating_data.project_name,
            rating=rating_data.rating,
            feedback=rating_data.feedback,
            helpful=rating_data.helpful,
            rated_at=datetime.utcnow()
        )
        session.add(new_rating)
    
    session.commit()
    
    return {"message": "Rating saved successfully"}

# =========================
# Progress Tracking & Gamification Endpoints
# =========================

def calculate_xp_for_milestone(stage: str, duration: str) -> int:
    """Calculate XP reward for completing a milestone"""
    base_xp = 50
    stage_bonus = {"MVP": 100, "Stage 2": 75, "Stage 3": 50, "Completed": 200}.get(stage, 50)
    return base_xp + stage_bonus

def check_and_award_badges(user: User, session: Session, progress: ProjectProgress):
    """Check if user qualifies for any badges and award them"""
    badges_to_check = []
    
    # First project badge
    if len(user.project_progress) == 1 and progress.current_stage == "Completed":
        badges_to_check.append({
            "badge_type": "first_project",
            "badge_name": "First Steps",
            "badge_description": "Completed your first project!",
            "badge_icon": "🎉",
            "xp_reward": 100
        })
    
    # Streak badges
    if user.current_streak >= 7:
        badges_to_check.append({
            "badge_type": "streak_7",
            "badge_name": "Week Warrior",
            "badge_description": "7-day coding streak!",
            "badge_icon": "🔥",
            "xp_reward": 150
        })
    
    # Level up badges
    if user.level >= 5:
        badges_to_check.append({
            "badge_type": "level_5",
            "badge_name": "Level 5 Master",
            "badge_description": "Reached level 5!",
            "badge_icon": "⭐",
            "xp_reward": 200
        })
    
    # Award badges that user doesn't already have
    for badge_data in badges_to_check:
        existing = session.exec(
            select(UserBadge).where(
                UserBadge.user_id == user.id,
                UserBadge.badge_type == badge_data["badge_type"]
            )
        ).first()
        
        if not existing:
            new_badge = UserBadge(
                user_id=user.id,
                **badge_data
            )
            session.add(new_badge)
            user.total_xp += badge_data["xp_reward"]
            session.add(user)
    
    # Calculate level based on XP (100 XP per level, exponential scaling)
    new_level = max(1, user.total_xp // 100)
    if new_level > user.level:
        user.level = new_level
        session.add(user)

def update_streak(user: User, session: Session):
    """Update user's coding streak"""
    today = datetime.utcnow().date()
    last_activity = user.last_activity_date.date() if user.last_activity_date else None
    
    if last_activity == today:
        # Already counted today
        return
    
    if last_activity and (today - last_activity).days == 1:
        # Consecutive day
        user.current_streak += 1
    elif last_activity and (today - last_activity).days > 1:
        # Streak broken
        user.current_streak = 1
    else:
        # First activity or first in a while
        user.current_streak = 1
    
    user.longest_streak = max(user.longest_streak, user.current_streak)
    user.last_activity_date = datetime.utcnow()
    session.add(user)

@app.post("/projects/start")
def start_project(
    request: StartProjectRequest,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """Start tracking progress on a project"""
    
    # Check if progress already exists
    statement = select(ProjectProgress).where(
        ProjectProgress.user_id == current_user.id,
        ProjectProgress.project_name == request.project_name
    )
    existing = session.exec(statement).first()
    
    if existing:
        return {
            "message": "Project already started",
            "progress_id": existing.id,
            "progress": {
                "completion_percentage": existing.completion_percentage,
                "current_stage": existing.current_stage,
                "completed_milestones": existing.completed_milestones,
                "total_milestones": existing.total_milestones
            }
        }
    
    # Create project progress
    total_milestones = sum(len(stage.get("milestones", [])) for stage in request.roadmap)
    
    progress = ProjectProgress(
        user_id=current_user.id,
        project_name=request.project_name,
        total_milestones=total_milestones,
        current_stage="MVP",
        completion_percentage=0,
        started_at=datetime.utcnow(),
        last_updated=datetime.utcnow()
    )
    session.add(progress)
    session.commit()
    session.refresh(progress)
    
    # Create milestones from roadmap
    milestone_num = 1
    for stage_data in request.roadmap:
        stage_name = stage_data.get("stage", "MVP")
        milestones = stage_data.get("milestones", [])
        
        for milestone_data in milestones:
            milestone = Milestone(
                project_progress_id=progress.id,
                stage=stage_name,
                milestone_number=milestone_num,
                title=milestone_data.get("title", f"Milestone {milestone_num}"),
                description=milestone_data.get("description", ""),
                duration=milestone_data.get("duration", "1 week"),
                is_completed=False
            )
            session.add(milestone)
            milestone_num += 1
    
    session.commit()
    
    # Update streak
    update_streak(current_user, session)
    session.commit()
    
    return {
        "message": "Project started successfully",
        "progress_id": progress.id,
        "total_milestones": total_milestones
    }

@app.get("/projects/{project_name}/progress")
def get_project_progress(
    project_name: str,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """Get progress for a specific project"""
    
    statement = select(ProjectProgress).where(
        ProjectProgress.user_id == current_user.id,
        ProjectProgress.project_name == project_name
    )
    progress = session.exec(statement).first()
    
    if not progress:
        raise HTTPException(status_code=404, detail="Project progress not found")
    
    # Get milestones
    milestones_stmt = select(Milestone).where(
        Milestone.project_progress_id == progress.id
    ).order_by(Milestone.milestone_number)
    milestones = session.exec(milestones_stmt).all()
    
    milestone_data = []
    for milestone in milestones:
        # Get code snippets for this milestone
        snippets_stmt = select(CodeSnippet).where(
            CodeSnippet.milestone_id == milestone.id,
            CodeSnippet.is_active == True
        )
        snippets = session.exec(snippets_stmt).all()
        
        milestone_data.append({
            "id": milestone.id,
            "stage": milestone.stage,
            "milestone_number": milestone.milestone_number,
            "title": milestone.title,
            "description": milestone.description,
            "duration": milestone.duration,
            "is_completed": milestone.is_completed,
            "completed_at": milestone.completed_at.isoformat() if milestone.completed_at else None,
            "code_snippets": [
                {
                    "id": snippet.id,
                    "language": snippet.language,
                    "filename": snippet.filename,
                    "code_content": snippet.code_content,
                    "updated_at": snippet.updated_at.isoformat()
                }
                for snippet in snippets
            ]
        })
    
    return {
        "project_name": progress.project_name,
        "current_stage": progress.current_stage,
        "completion_percentage": progress.completion_percentage,
        "completed_milestones": progress.completed_milestones,
        "total_milestones": progress.total_milestones,
        "started_at": progress.started_at.isoformat(),
        "last_updated": progress.last_updated.isoformat(),
        "milestones": milestone_data
    }

@app.put("/milestones/{milestone_id}")
def update_milestone(
    milestone_id: int,
    request: UpdateMilestoneRequest,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """Update milestone completion status and save code snippets"""
    
    milestone = session.get(Milestone, milestone_id)
    if not milestone:
        raise HTTPException(status_code=404, detail="Milestone not found")
    
    # Verify user owns this milestone
    progress = session.get(ProjectProgress, milestone.project_progress_id)
    if progress.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    # Update milestone
    was_completed = milestone.is_completed
    milestone.is_completed = request.is_completed
    if request.is_completed and not was_completed:
        milestone.completed_at = datetime.utcnow()
        
        # Award XP
        xp_reward = calculate_xp_for_milestone(milestone.stage, milestone.duration)
        current_user.total_xp += xp_reward
        session.add(current_user)
        
        # Update progress
        progress.completed_milestones += 1
        progress.completion_percentage = int((progress.completed_milestones / progress.total_milestones) * 100)
        
        # Update current stage based on completion
        if progress.completed_milestones == progress.total_milestones:
            progress.current_stage = "Completed"
            progress.actual_completion = datetime.utcnow()
        elif progress.completed_milestones < progress.total_milestones // 3:
            progress.current_stage = "MVP"
        elif progress.completed_milestones < (progress.total_milestones * 2) // 3:
            progress.current_stage = "Stage 2"
        else:
            progress.current_stage = "Stage 3"
        
        progress.last_updated = datetime.utcnow()
        session.add(progress)
        
        # Check for badges
        check_and_award_badges(current_user, session, progress)
        
        # Update streak
        update_streak(current_user, session)
    elif not request.is_completed and was_completed:
        # Undo completion
        milestone.completed_at = None
        progress.completed_milestones -= 1
        progress.completion_percentage = int((progress.completed_milestones / progress.total_milestones) * 100)
        progress.last_updated = datetime.utcnow()
        session.add(progress)
    
    session.add(milestone)
    
    # Save code snippets if provided
    if request.code_snippets:
        # Deactivate old snippets
        old_snippets = session.exec(
            select(CodeSnippet).where(CodeSnippet.milestone_id == milestone_id)
        ).all()
        for snippet in old_snippets:
            snippet.is_active = False
            session.add(snippet)
        
        # Create new snippets
        for snippet_data in request.code_snippets:
            new_snippet = CodeSnippet(
                milestone_id=milestone_id,
                language=snippet_data["language"],
                code_content=snippet_data["code"],
                filename=snippet_data.get("filename"),
                is_active=True
            )
            session.add(new_snippet)
    
    session.commit()
    
    # Refresh user to get updated XP/level
    session.refresh(current_user)
    
    return {
        "message": "Milestone updated successfully",
        "milestone_id": milestone_id,
        "is_completed": milestone.is_completed,
        "xp_gained": calculate_xp_for_milestone(milestone.stage, milestone.duration) if request.is_completed and not was_completed else 0,
        "user_xp": current_user.total_xp,
        "user_level": current_user.level,
        "progress": {
            "completion_percentage": progress.completion_percentage,
            "completed_milestones": progress.completed_milestones,
            "current_stage": progress.current_stage
        }
    }

@app.post("/code-snippets")
def save_code_snippet(
    request: SaveCodeSnippetRequest,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """Save a code snippet for a milestone"""
    
    milestone = session.get(Milestone, request.milestone_id)
    if not milestone:
        raise HTTPException(status_code=404, detail="Milestone not found")
    
    # Verify user owns this milestone
    progress = session.get(ProjectProgress, milestone.project_progress_id)
    if progress.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    snippet = CodeSnippet(
        milestone_id=request.milestone_id,
        language=request.language,
        code_content=request.code_content,
        filename=request.filename,
        is_active=True
    )
    session.add(snippet)
    session.commit()
    session.refresh(snippet)
    
    return {
        "message": "Code snippet saved successfully",
        "snippet_id": snippet.id
    }

@app.get("/user/gamification")
def get_user_gamification(
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """Get user's gamification stats and badges"""
    
    # Get all badges
    badges_stmt = select(UserBadge).where(
        UserBadge.user_id == current_user.id
    ).order_by(UserBadge.earned_at.desc())
    badges = session.exec(badges_stmt).all()
    
    # Get progress stats
    progress_stmt = select(ProjectProgress).where(
        ProjectProgress.user_id == current_user.id
    )
    all_progress = session.exec(progress_stmt).all()
    
    completed_projects = sum(1 for p in all_progress if p.current_stage == "Completed")
    total_xp_needed_for_next_level = (current_user.level + 1) * 100
    xp_for_current_level = current_user.level * 100
    xp_progress = ((current_user.total_xp - xp_for_current_level) / (total_xp_needed_for_next_level - xp_for_current_level)) * 100
    
    return {
        "total_xp": current_user.total_xp,
        "level": current_user.level,
        "current_streak": current_user.current_streak,
        "longest_streak": current_user.longest_streak,
        "xp_for_next_level": total_xp_needed_for_next_level - current_user.total_xp,
        "xp_progress_percentage": min(100, max(0, xp_progress)),
        "completed_projects": completed_projects,
        "total_projects": len(all_progress),
        "badges": [
            {
                "badge_type": badge.badge_type,
                "badge_name": badge.badge_name,
                "badge_description": badge.badge_description,
                "badge_icon": badge.badge_icon,
                "earned_at": badge.earned_at.isoformat(),
                "xp_reward": badge.xp_reward
            }
            for badge in badges
        ]
    }

# =========================
# User Profile Endpoints
# =========================

@app.get("/user/profile")
def get_user_profile(
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """Get current user's profile"""
    
    statement = select(SavedProject).where(SavedProject.user_id == current_user.id)
    saved_count = len(session.exec(statement).all())
    
    statement = select(SearchHistory).where(SearchHistory.user_id == current_user.id)
    search_count = len(session.exec(statement).all())
    
    return {
        "username": current_user.username,
        "email": current_user.email,
        "created_at": current_user.created_at.isoformat(),
        "last_login": current_user.last_login.isoformat() if current_user.last_login else None,
        "stats": {
            "saved_projects": saved_count,
            "total_searches": search_count
        }
    }

@app.get("/user/history")
def get_search_history(
    limit: int = 10,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """Get user's search history"""
    
    statement = (
        select(SearchHistory)
        .where(SearchHistory.user_id == current_user.id)
        .order_by(SearchHistory.searched_at.desc())
        .limit(limit)
    )
    history = session.exec(statement).all()
    
    return {
        "history": [
            {
                "id": h.id,
                "tech_stack": json.loads(h.tech_stack),
                "interest_area": h.interest_area,
                "skill_level": h.skill_level,
                "domain_preference": h.domain_preference,
                "total_results": h.total_results,
                "top_match_score": h.top_match_score,
                "searched_at": h.searched_at.isoformat()
            }
            for h in history
        ]
    }

# =========================
# Analytics Endpoints
# =========================

@app.get("/analytics/popular")
def get_popular_projects(session: Session = Depends(get_session)):
    """Get most saved projects"""
    
    from sqlalchemy import func
    
    query = (
        session.query(
            SavedProject.project_name,
            func.count(SavedProject.id).label('save_count')
        )
        .group_by(SavedProject.project_name)
        .order_by(func.count(SavedProject.id).desc())
        .limit(10)
    )
    
    results = query.all()
    
    return {
        "popular_projects": [
            {"project_name": r[0], "save_count": r[1]}
            for r in results
        ]
    }

@app.get("/analytics/roadmap-usage")
def get_roadmap_usage(
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """Get roadmap generation statistics"""
    
    statement = select(GeneratedRoadmap).where(
        GeneratedRoadmap.user_id == current_user.id
    )
    roadmaps = session.exec(statement).all()
    
    providers_used = {}
    for roadmap in roadmaps:
        data = json.loads(roadmap.roadmap_data)
        provider = data.get('generated_by', 'unknown')
        providers_used[provider] = providers_used.get(provider, 0) + 1
    
    return {
        "total_roadmaps_generated": len(roadmaps),
        "providers_used": providers_used,
        "total_cost": 0.0,
        "recent_roadmaps": [
            {
                "project_name": r.project_name,
                "generated_at": r.generated_at.isoformat(),
                "provider": json.loads(r.roadmap_data).get('generated_by', 'unknown')
            }
            for r in sorted(roadmaps, key=lambda x: x.generated_at, reverse=True)[:5]
        ]
    }

# =========================
# Health Check
# =========================

@app.get("/")
def root():
    """API health check and information"""
    
    ai_services = []
    if groq_client:
        ai_services.append("Groq (Primary)")
    if gemini_model:
        ai_services.append("Gemini (Backup 1)")
    if hf_client:
        ai_services.append("HuggingFace (Backup 2)")
    
    return {
        "message": "✅ ProjeXcelerate API v2.0 is running!",
        "status": "healthy",
        "features": [
            "AI-powered recommendations",
            "User authentication (OAuth + JWT)",
            "FREE roadmap generation",
            "Save/unsave projects",
            "Project ratings",
            "Search history",
            "User analytics"
        ],
        "ai_services": ai_services if ai_services else ["None - configure API keys"],
        "total_projects_in_dataset": len(df),
        "roadmap_cost": "$0.00 (FREE)",
        "version": "2.0"
    }

@app.get("/health")
def health_check():
    """Detailed health check"""
    
    return {
        "status": "healthy",
        "timestamp": datetime.utcnow().isoformat(),
        "services": {
            "database": "connected",
            "ml_model": "loaded",
            "groq": "available" if groq_client else "not configured",
            "gemini": "available" if gemini_model else "not configured",
            "huggingface": "available" if hf_client else "not configured"
        }
    }

# =========================
# Error Handlers
# =========================

@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    """Custom HTTP exception handler"""
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error": True,
            "message": exc.detail,
            "status_code": exc.status_code
        }
    )

@app.exception_handler(Exception)
async def general_exception_handler(request: Request, exc: Exception):
    """General exception handler"""
    print(f"Unhandled error: {str(exc)}")
    import traceback
    traceback.print_exc()
    return JSONResponse(
        status_code=500,
        content={
            "error": True,
            "message": "Internal server error",
            "status_code": 500,
            "detail": str(exc) if app.debug else "An unexpected error occurred"
        }
    )

# =========================
# Run Instructions
# =========================

if __name__ == "__main__":
    import uvicorn
    print("\n" + "="*60)
    print("🚀 Starting ProjeXcelerate API Server")
    print("="*60)
    print("📍 Local:   http://localhost:8000")
    print("📖 Docs:    http://localhost:8000/docs")
    print("🔧 ReDoc:   http://localhost:8000/redoc")
    print("="*60 + "\n")
    
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True
    )