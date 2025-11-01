"""
Migration script to add gamification fields to User table
Run this once to update existing database schema
"""
import sqlite3
import os
from pathlib import Path

# Database path
BASE_DIR = Path(__file__).parent
DATABASE_PATH = BASE_DIR / "projexcelerate.db"

def migrate_database():
    """Add new gamification columns to User table"""
    if not DATABASE_PATH.exists():
        print(f"❌ Database not found at {DATABASE_PATH}")
        print("   Database will be created automatically on next startup.")
        return
    
    print(f"📊 Migrating database at {DATABASE_PATH}")
    
    conn = sqlite3.connect(str(DATABASE_PATH))
    cursor = conn.cursor()
    
    try:
        # Check which columns already exist
        cursor.execute("PRAGMA table_info(user)")
        existing_columns = [row[1] for row in cursor.fetchall()]
        
        # Columns to add
        new_columns = {
            "total_xp": "INTEGER DEFAULT 0",
            "level": "INTEGER DEFAULT 1",
            "current_streak": "INTEGER DEFAULT 0",
            "longest_streak": "INTEGER DEFAULT 0",
            "last_activity_date": "DATETIME"
        }
        
        added_count = 0
        for column_name, column_type in new_columns.items():
            if column_name not in existing_columns:
                try:
                    cursor.execute(f"ALTER TABLE user ADD COLUMN {column_name} {column_type}")
                    print(f"✅ Added column: {column_name}")
                    added_count += 1
                except sqlite3.OperationalError as e:
                    print(f"⚠️  Could not add {column_name}: {e}")
            else:
                print(f"ℹ️  Column {column_name} already exists")
        
        conn.commit()
        
        if added_count > 0:
            print(f"\n✅ Migration complete! Added {added_count} new columns.")
        else:
            print("\n✅ Database is already up to date!")
        
        # Also create new tables if they don't exist
        print("\n📋 Checking for new tables...")
        
        # Check and create ProjectProgress table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS projectprogress (
                id INTEGER PRIMARY KEY,
                user_id INTEGER NOT NULL,
                project_name TEXT NOT NULL,
                current_stage TEXT DEFAULT 'MVP',
                completion_percentage INTEGER DEFAULT 0 CHECK(completion_percentage >= 0 AND completion_percentage <= 100),
                total_milestones INTEGER DEFAULT 0,
                completed_milestones INTEGER DEFAULT 0,
                started_at DATETIME NOT NULL,
                last_updated DATETIME NOT NULL,
                estimated_completion DATETIME,
                actual_completion DATETIME,
                FOREIGN KEY(user_id) REFERENCES user(id)
            )
        """)
        print("✅ ProjectProgress table ready")
        
        # Check and create Milestone table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS milestone (
                id INTEGER PRIMARY KEY,
                project_progress_id INTEGER NOT NULL,
                stage TEXT NOT NULL,
                milestone_number INTEGER NOT NULL,
                title TEXT NOT NULL,
                description TEXT NOT NULL,
                duration TEXT NOT NULL,
                is_completed INTEGER DEFAULT 0,
                completed_at DATETIME,
                FOREIGN KEY(project_progress_id) REFERENCES projectprogress(id)
            )
        """)
        print("✅ Milestone table ready")
        
        # Check and create CodeSnippet table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS codesnippet (
                id INTEGER PRIMARY KEY,
                milestone_id INTEGER NOT NULL,
                language TEXT NOT NULL,
                filename TEXT,
                code_content TEXT NOT NULL,
                created_at DATETIME NOT NULL,
                updated_at DATETIME NOT NULL,
                is_active INTEGER DEFAULT 1,
                FOREIGN KEY(milestone_id) REFERENCES milestone(id)
            )
        """)
        print("✅ CodeSnippet table ready")
        
        # Check and create UserBadge table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS userbadge (
                id INTEGER PRIMARY KEY,
                user_id INTEGER NOT NULL,
                badge_type TEXT NOT NULL,
                badge_name TEXT NOT NULL,
                badge_description TEXT NOT NULL,
                badge_icon TEXT NOT NULL,
                earned_at DATETIME NOT NULL,
                xp_reward INTEGER DEFAULT 0,
                FOREIGN KEY(user_id) REFERENCES user(id)
            )
        """)
        print("✅ UserBadge table ready")
        
        conn.commit()
        print("\n🎉 Database migration completed successfully!")
        
    except Exception as e:
        conn.rollback()
        print(f"❌ Migration failed: {e}")
        raise
    finally:
        conn.close()

if __name__ == "__main__":
    print("=" * 60)
    print("🔄 ProjeXcelerate Database Migration")
    print("=" * 60)
    migrate_database()
    print("=" * 60)

