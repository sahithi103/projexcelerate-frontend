from sqlmodel import SQLModel, Field, create_engine, Session, Relationship
from typing import Optional, List
from datetime import datetime
import os

# =========================
# Database Models
# =========================

class User(SQLModel, table=True):
    """User account information"""
    __tablename__ = "user"  # ✅ Explicit table name
    
    id: Optional[int] = Field(default=None, primary_key=True)
    username: str = Field(unique=True, index=True)
    email: Optional[str] = Field(default=None, unique=True)
    password: str
    created_at: datetime = Field(default_factory=datetime.utcnow)
    last_login: Optional[datetime] = None
    
    # Gamification fields
    total_xp: int = Field(default=0)
    level: int = Field(default=1)
    current_streak: int = Field(default=0)
    longest_streak: int = Field(default=0)
    last_activity_date: Optional[datetime] = None
    
    # Relationships
    saved_projects: List["SavedProject"] = Relationship(back_populates="user")
    search_history: List["SearchHistory"] = Relationship(back_populates="user")
    project_ratings: List["ProjectRating"] = Relationship(back_populates="user")
    project_progress: List["ProjectProgress"] = Relationship(back_populates="user")
    user_badges: List["UserBadge"] = Relationship(back_populates="user")


class SavedProject(SQLModel, table=True):
    """User's saved/bookmarked projects"""
    __tablename__ = "savedproject"  # ✅ Explicit table name
    
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id")
    
    # Project details
    project_name: str = Field(index=True)
    description: str
    domain_preference: str
    tech_stack: str
    skill_level: str
    preferred_duration: str
    match_score: float
    uniqueness: int
    
    # Metadata
    saved_at: datetime = Field(default_factory=datetime.utcnow)
    notes: Optional[str] = None
    
    # Relationships
    user: Optional[User] = Relationship(back_populates="saved_projects")


class SearchHistory(SQLModel, table=True):
    """Track user's recommendation searches"""
    __tablename__ = "searchhistory"  # ✅ Explicit table name
    
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id")
    
    # Search parameters
    tech_stack: str  # JSON string
    interest_area: str
    skill_level: str
    preferred_duration: str
    collaboration_type: str
    goal_of_project: str
    domain_preference: str
    
    # Results metadata
    total_results: int
    top_match_score: float
    
    # Timestamp
    searched_at: datetime = Field(default_factory=datetime.utcnow)
    
    # Relationships
    user: Optional[User] = Relationship(back_populates="search_history")


class ProjectRating(SQLModel, table=True):
    """User ratings for recommended projects"""
    __tablename__ = "projectrating"  # ✅ Explicit table name
    
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id")
    project_name: str = Field(index=True)
    
    # Rating details
    rating: int = Field(ge=1, le=5)
    feedback: Optional[str] = None
    helpful: bool = Field(default=True)
    
    # Timestamp
    rated_at: datetime = Field(default_factory=datetime.utcnow)
    
    # Relationships
    user: Optional[User] = Relationship(back_populates="project_ratings")


class UserPreferences(SQLModel, table=True):
    """Store user's default preferences"""
    __tablename__ = "userpreferences"  # ✅ Explicit table name
    
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(unique=True, foreign_key="user.id")
    
    # Default preferences
    default_tech_stack: Optional[str] = None
    default_interest_area: Optional[str] = None
    default_skill_level: Optional[str] = None
    default_domain: Optional[str] = None
    
    # Settings
    email_notifications: bool = Field(default=False)
    weekly_recommendations: bool = Field(default=False)
    
    updated_at: datetime = Field(default_factory=datetime.utcnow)


class GeneratedRoadmap(SQLModel, table=True):
    """AI-generated roadmap records per user and project"""
    __tablename__ = "generatedroadmap"

    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id")
    project_name: str = Field(index=True)

    # JSON blobs as strings
    roadmap_data: str
    user_profile_data: str

    # Timestamps
    generated_at: datetime = Field(default_factory=datetime.utcnow)
    last_accessed: Optional[datetime] = None


class ProjectProgress(SQLModel, table=True):
    """Track user's progress on a specific project"""
    __tablename__ = "projectprogress"
    
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id", index=True)
    project_name: str = Field(index=True)
    
    # Progress tracking
    current_stage: str = Field(default="MVP")  # MVP, Stage 2, Stage 3, Completed
    completion_percentage: int = Field(default=0, ge=0, le=100)
    total_milestones: int = Field(default=0)
    completed_milestones: int = Field(default=0)
    
    # Time tracking
    started_at: datetime = Field(default_factory=datetime.utcnow)
    last_updated: datetime = Field(default_factory=datetime.utcnow)
    estimated_completion: Optional[datetime] = None
    actual_completion: Optional[datetime] = None
    
    # Relationships
    user: Optional[User] = Relationship(back_populates="project_progress")
    milestones: List["Milestone"] = Relationship(back_populates="project_progress")


class Milestone(SQLModel, table=True):
    """Individual roadmap milestones for a project"""
    __tablename__ = "milestone"
    
    id: Optional[int] = Field(default=None, primary_key=True)
    project_progress_id: int = Field(foreign_key="projectprogress.id", index=True)
    
    # Milestone details
    stage: str  # MVP, Stage 2, Stage 3
    milestone_number: int
    title: str
    description: str
    duration: str  # e.g., "2 weeks"
    
    # Completion tracking
    is_completed: bool = Field(default=False)
    completed_at: Optional[datetime] = None
    
    # Code snippets saved for this milestone
    code_snippets: List["CodeSnippet"] = Relationship(back_populates="milestone")
    
    # Relationships
    project_progress: Optional[ProjectProgress] = Relationship(back_populates="milestones")


class CodeSnippet(SQLModel, table=True):
    """Saved code snippets for milestones"""
    __tablename__ = "codesnippet"
    
    id: Optional[int] = Field(default=None, primary_key=True)
    milestone_id: int = Field(foreign_key="milestone.id", index=True)
    
    # Code details
    language: str  # python, javascript, html, css, etc.
    filename: Optional[str] = None
    code_content: str  # The actual code
    
    # Metadata
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    is_active: bool = Field(default=True)
    
    # Relationships
    milestone: Optional[Milestone] = Relationship(back_populates="code_snippets")


class UserBadge(SQLModel, table=True):
    """User achievements and badges"""
    __tablename__ = "userbadge"
    
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id", index=True)
    
    # Badge details
    badge_type: str  # e.g., "first_project", "python_master", "streak_7", "full_stack"
    badge_name: str
    badge_description: str
    badge_icon: str  # emoji or icon name
    
    # Achievement details
    earned_at: datetime = Field(default_factory=datetime.utcnow)
    xp_reward: int = Field(default=0)
    
    # Relationships
    user: Optional[User] = Relationship(back_populates="user_badges")


# =========================
# Database Configuration
# =========================

# ✅ FIXED: Use absolute path for database
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATABASE_PATH = os.path.join(BASE_DIR, "projexcelerate.db")
DATABASE_URL = f"sqlite:///{DATABASE_PATH}"

print(f"📊 Database location: {DATABASE_PATH}")

# Create engine
engine = create_engine(
    DATABASE_URL,
    echo=False,  # ✅ Set to False to reduce console spam
    connect_args={"check_same_thread": False}
)

# =========================
# Database Functions
# =========================

def create_db_and_tables():
    """Initialize database and create all tables"""
    print("🔧 Creating database tables...")
    SQLModel.metadata.create_all(engine)
    print("✅ Database tables created successfully!")


def get_session():
    """Dependency to get database session"""
    with Session(engine) as session:
        yield session


def init_database():
    """Initialize database with sample data if needed"""
    # Check if database file exists
    db_exists = os.path.exists(DATABASE_PATH)
    
    if db_exists:
        print(f"✅ Database already exists at: {DATABASE_PATH}")
    else:
        print(f"📝 Creating new database at: {DATABASE_PATH}")
    
    create_db_and_tables()
    
    # Optional: Add sample user for testing ONLY if database is new
    if not db_exists:
        with Session(engine) as session:
            from passlib.hash import bcrypt
            from sqlmodel import select
            
            # Check if test user exists
            statement = select(User).where(User.username == "testuser")
            existing_user = session.exec(statement).first()
            
            if not existing_user:
                test_user = User(
                    username="testuser",
                    email="test@example.com",
                    password=bcrypt.hash("testpass"),
                    created_at=datetime.utcnow()
                )
                session.add(test_user)
                session.commit()
                print("✅ Test user created: testuser / testpass")


def check_database_integrity():
    """Verify database file exists and is accessible"""
    if os.path.exists(DATABASE_PATH):
        size = os.path.getsize(DATABASE_PATH)
        print(f"✅ Database file exists: {DATABASE_PATH}")
        print(f"📊 Database size: {size / 1024:.2f} KB")
        return True
    else:
        print(f"❌ Database file not found at: {DATABASE_PATH}")
        return False


# =========================
# Utility Functions
# =========================

def get_user_by_username(session: Session, username: str) -> Optional[User]:
    """Get user by username"""
    from sqlmodel import select
    statement = select(User).where(User.username == username)
    return session.exec(statement).first()


def get_user_saved_projects(session: Session, user_id: int) -> List[SavedProject]:
    """Get all saved projects for a user"""
    from sqlmodel import select
    statement = select(SavedProject).where(SavedProject.user_id == user_id)
    return session.exec(statement).all()


def get_user_search_history(session: Session, user_id: int, limit: int = 10) -> List[SearchHistory]:
    """Get user's recent search history"""
    from sqlmodel import select
    statement = (
        select(SearchHistory)
        .where(SearchHistory.user_id == user_id)
        .order_by(SearchHistory.searched_at.desc())
        .limit(limit)
    )
    return session.exec(statement).all()


if __name__ == "__main__":
    # Initialize database when running this file directly
    print("=" * 50)
    print("🚀 ProjeXcelerate Database Initialization")
    print("=" * 50)
    init_database()
    check_database_integrity()
    print("=" * 50)