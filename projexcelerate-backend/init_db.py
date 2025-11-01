"""
Database Initialization Script
Run this once to create all database tables
"""

from database import init_database

if __name__ == "__main__":
    print("🔧 Initializing ProjeXcelerate Database...")
    init_database()
    print("✅ Database initialization complete!")
    print("\n📊 Default test user created:")
    print("   Username: testuser")
    print("   Password: testpass")
    print("\n🚀 You can now start the API server with: uvicorn main:app --reload")