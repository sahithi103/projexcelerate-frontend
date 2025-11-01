"""
Database Backup and Restore Utility
Run this to backup your database before making changes
"""

import shutil
import os
from datetime import datetime
from database import DATABASE_PATH

BACKUP_DIR = "database_backups"

def backup_database():
    """Create a backup of the database"""
    if not os.path.exists(DATABASE_PATH):
        print("❌ No database file found to backup!")
        return False
    
    # Create backup directory
    os.makedirs(BACKUP_DIR, exist_ok=True)
    
    # Generate backup filename with timestamp
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    backup_filename = f"projexcelerate_backup_{timestamp}.db"
    backup_path = os.path.join(BACKUP_DIR, backup_filename)
    
    # Copy database file
    shutil.copy2(DATABASE_PATH, backup_path)
    
    print(f"✅ Database backed up successfully!")
    print(f"📁 Backup location: {backup_path}")
    print(f"📊 Backup size: {os.path.getsize(backup_path) / 1024:.2f} KB")
    
    return True


def list_backups():
    """List all available backups"""
    if not os.path.exists(BACKUP_DIR):
        print("📂 No backups found")
        return []
    
    backups = [f for f in os.listdir(BACKUP_DIR) if f.endswith('.db')]
    
    if not backups:
        print("📂 No backups found")
        return []
    
    print(f"\n📋 Available backups ({len(backups)}):")
    print("=" * 60)
    
    for i, backup in enumerate(sorted(backups, reverse=True), 1):
        backup_path = os.path.join(BACKUP_DIR, backup)
        size = os.path.getsize(backup_path) / 1024
        modified = datetime.fromtimestamp(os.path.getmtime(backup_path))
        print(f"{i}. {backup}")
        print(f"   Size: {size:.2f} KB | Date: {modified.strftime('%Y-%m-%d %H:%M:%S')}")
    
    print("=" * 60)
    return backups


def restore_database(backup_filename):
    """Restore database from backup"""
    backup_path = os.path.join(BACKUP_DIR, backup_filename)
    
    if not os.path.exists(backup_path):
        print(f"❌ Backup file not found: {backup_filename}")
        return False
    
    # Create backup of current database before restoring
    if os.path.exists(DATABASE_PATH):
        current_backup = f"projexcelerate_before_restore_{datetime.now().strftime('%Y%m%d_%H%M%S')}.db"
        current_backup_path = os.path.join(BACKUP_DIR, current_backup)
        shutil.copy2(DATABASE_PATH, current_backup_path)
        print(f"📦 Current database backed up as: {current_backup}")
    
    # Restore from backup
    shutil.copy2(backup_path, DATABASE_PATH)
    
    print(f"✅ Database restored successfully from: {backup_filename}")
    return True


def view_database_stats():
    """Show database statistics"""
    if not os.path.exists(DATABASE_PATH):
        print("❌ No database file found!")
        return
    
    from sqlmodel import Session, select, func
    from database import engine, User, SavedProject, SearchHistory, ProjectRating
    
    print("\n" + "=" * 60)
    print("📊 DATABASE STATISTICS")
    print("=" * 60)
    
    with Session(engine) as session:
        # Count users
        user_count = session.execute(func.count(User.id)).scalar()
        print(f"👥 Total Users: {user_count}")
        
        # Count saved projects
        saved_count = session.execute(func.count(SavedProject.id)).scalar()
        print(f"⭐ Total Saved Projects: {saved_count}")
        
        # Count searches
        search_count = session.execute(func.count(SearchHistory.id)).scalar()
        print(f"🔍 Total Searches: {search_count}")
        
        # Count ratings
        rating_count = session.execute(func.count(ProjectRating.id)).scalar()
        print(f"⭐ Total Ratings: {rating_count}")
        
        # Database size
        db_size = os.path.getsize(DATABASE_PATH) / 1024
        print(f"💾 Database Size: {db_size:.2f} KB")
    
    print("=" * 60)


if __name__ == "__main__":
    import sys
    
    if len(sys.argv) < 2:
        print("📚 ProjeXcelerate Database Backup Utility")
        print("=" * 60)
        print("\nUsage:")
        print("  python backup_database.py backup          - Create a backup")
        print("  python backup_database.py list            - List all backups")
        print("  python backup_database.py restore <file>  - Restore from backup")
        print("  python backup_database.py stats           - View database stats")
        print("\nExample:")
        print("  python backup_database.py backup")
        print("  python backup_database.py restore projexcelerate_backup_20250101_120000.db")
        sys.exit(0)
    
    command = sys.argv[1].lower()
    
    if command == "backup":
        backup_database()
    
    elif command == "list":
        list_backups()
    
    elif command == "restore":
        if len(sys.argv) < 3:
            print("❌ Please specify backup filename")
            print("Usage: python backup_database.py restore <filename>")
            list_backups()
        else:
            restore_database(sys.argv[2])
    
    elif command == "stats":
        view_database_stats()
    
    else:
        print(f"❌ Unknown command: {command}")
        print("Valid commands: backup, list, restore, stats")