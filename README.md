# 🚀 ProjeXcelerate

> **AI-Powered Project Recommendation Platform** - Get personalized project suggestions, AI-generated roadmaps, and build with confidence using an integrated code IDE.

![Version](https://img.shields.io/badge/version-2.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)
![Python](https://img.shields.io/badge/python-3.8%2B-blue)
![React](https://img.shields.io/badge/react-19.1.0-blue)

---

## 📋 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Configuration](#configuration)
  - [Running the Application](#running-the-application)
- [Project Structure](#project-structure)
- [API Documentation](#api-documentation)
- [Usage Guide](#usage-guide)
- [Gamification System](#gamification-system)
- [Roadmap Generation](#roadmap-generation)
- [Contributing](#contributing)
- [License](#license)

---

## 🎯 Overview

**ProjeXcelerate** is a comprehensive platform that helps developers discover personalized project recommendations based on their skills, interests, and goals. It combines AI-powered recommendation systems with intelligent roadmap generation and an integrated code development environment.

### Key Highlights

- 🤖 **AI-Powered Recommendations**: Uses semantic similarity and machine learning to suggest the perfect projects
- 🗺️ **Free AI Roadmap Generation**: Generate detailed, week-by-week roadmaps using free LLM services (Groq, Gemini, HuggingFace)
- 💻 **Integrated Code IDE**: Built-in Monaco Editor with multi-file support, syntax highlighting, and code execution
- 🎮 **Gamification**: Earn XP, unlock badges, and track your coding streaks
- 📊 **Two Project Categories**:
  - **Impact Arena**: Resume-worthy, impactful projects
  - **Playground**: Practice and warm-up projects
- 💾 **Persistent Storage**: All projects, progress, and code saved to SQLite database

---

## ✨ Features

### 1. **Intelligent Project Recommendations**
- Semantic similarity matching using Sentence Transformers (SBERT)
- Feature-based boosting (tech stack, domain, skill level)
- Uniqueness scoring to avoid cliché projects
- Startup potential assessment
- Effort and time estimation

### 2. **AI-Generated Roadmaps** (FREE)
- Week-by-week breakdown with specific tasks
- Time breakdown (learning, coding, review)
- Curated resources (videos, articles, GitHub repos)
- Mentor tips and best practices
- Portfolio guidance and deployment strategies
- Auto-saved and accessible anytime

### 3. **Integrated Code IDE**
- Monaco Editor with syntax highlighting for multiple languages
- Multi-file management (create, delete, rename)
- File explorer sidebar
- Code execution with output panel
- Theme support (Light, Dark, High Contrast)
- Auto-save to milestones

### 4. **Project Workspace**
- Milestone-based roadmap tracking
- Progress percentage and completion status
- Stage-wise organization (MVP, Stage 2, Stage 3)
- Code playground integration
- Checklist functionality

### 5. **Gamification System**
- **XP Points**: Earn XP for completing milestones
- **Levels**: Level up based on total XP (100 XP per level)
- **Badges**: Unlock achievements (First Project, Perfect Week, Code Master, etc.)
- **Streaks**: Track daily coding streaks
- **Leaderboards**: Coming soon

### 6. **User Features**
- JWT-based authentication
- Google OAuth integration
- Save/unsave favorite projects
- Project ratings and feedback
- Search history tracking
- User profile management

### 7. **Rich Project Information**
- MVP vs Full Product breakdown
- Startup pitch templates
- Interview questions for each project
- Deployment guidance
- Resume bullet suggestions
- Recruiter preview
- Metrics (accuracy, recall, business impact)

---

## 🛠️ Tech Stack

### Backend
- **Framework**: FastAPI (Python 3.8+)
- **Database**: SQLite with SQLModel ORM
- **ML/AI**:
  - Sentence Transformers (SBERT) for semantic similarity
  - Scikit-learn for feature engineering
  - Pandas for data processing
  - Joblib for model persistence
- **LLM Services** (FREE):
  - Groq API (Primary)
  - Google Gemini (Backup 1)
  - HuggingFace Inference API (Backup 2)
- **Authentication**: JWT + OAuth2 (Google)
- **Security**: Bcrypt password hashing

### Frontend
- **Framework**: React 19.1.0
- **Build Tool**: Vite 6.3.5
- **Routing**: React Router DOM 7.6.2
- **Styling**: Tailwind CSS 3.4.1
- **Code Editor**: Monaco Editor (@monaco-editor/react)
- **HTTP Client**: Axios
- **Notifications**: React Hot Toast
- **Icons**: Lucide React

### Data Storage
- **Database**: SQLite (`projexcelerate.db`)
- **Dataset**: CSV with 150-200 project entries
- **Models**: Pre-trained embeddings and encoders

---

## 🚀 Getting Started

### Prerequisites

- **Python** 3.8 or higher
- **Node.js** 18.x or higher
- **npm** or **yarn**
- **Git**

### Installation

#### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/ProjeXcelerate.git
cd ProjeXcelerate
```

#### 2. Backend Setup

```bash
# Navigate to backend directory
cd projexcelerate-backend

# Create virtual environment
python -m venv env

# Activate virtual environment
# On Windows:
env\Scripts\activate
# On macOS/Linux:
source env/bin/activate

# Install dependencies
pip install -r requirements.txt

# Install additional AI service packages (if not in requirements.txt)
pip install groq google-generativeai huggingface_hub

# Initialize database
python init_db.py

# Train models (if needed)
python model_training.py
```

#### 3. Frontend Setup

```bash
# Navigate to frontend directory (from project root)
cd projeXcelerate-frontend

# Install dependencies
npm install
```

### Configuration

#### 1. Backend Environment Variables

Create a `.env` file in `projexcelerate-backend/`:

```env
# JWT Secret Key (generate a secure random string)
SECRET_KEY=your-secret-key-here

# Frontend URL
FRONTEND_URL=http://localhost:5173

# Google OAuth (Optional)
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret

# AI Service API Keys (At least one required for roadmap generation)
# Groq (Recommended - FREE with fast responses)
GROQ_API_KEY=your-groq-api-key

# Google Gemini (Backup 1 - FREE)
GOOGLE_API_KEY=your-google-api-key

# HuggingFace (Backup 2 - FREE)
HUGGINGFACE_API_KEY=your-huggingface-api-key
```

**Getting API Keys:**
- **Groq**: Sign up at [console.groq.com](https://console.groq.com) (FREE tier available)
- **Gemini**: Get key from [Google AI Studio](https://makersuite.google.com/app/apikey)
- **HuggingFace**: Create token at [huggingface.co/settings/tokens](https://huggingface.co/settings/tokens)

#### 2. Database Migration

If upgrading from an older version:

```bash
cd projexcelerate-backend
python migrate_database.py
```

### Running the Application

#### 1. Start Backend Server

```bash
cd projexcelerate-backend
# Make sure virtual environment is activated
uvicorn main:app --reload --port 8000
```

The API will be available at `http://localhost:8000`

API documentation: `http://localhost:8000/docs`

#### 2. Start Frontend Server

```bash
cd projeXcelerate-frontend
npm run dev
```

The frontend will be available at `http://localhost:5173`

---

## 📁 Project Structure

```
ProjeXcelerate/
├── projexcelerate-backend/          # Backend API
│   ├── main.py                       # FastAPI application & endpoints
│   ├── database.py                   # SQLModel database models
│   ├── model_training.py             # ML model training & recommendation logic
│   ├── init_db.py                    # Database initialization
│   ├── migrate_database.py           # Database migration script
│   ├── requirements.txt              # Python dependencies
│   ├── .env                          # Environment variables (create this)
│   ├── data/                         # CSV datasets
│   │   └── project_recommendation_dataset_expanded_1.csv
│   ├── models/                       # Pre-trained ML models
│   │   ├── embedding_model.pkl
│   │   ├── project_embeddings.pkl
│   │   └── ...
│   └── projexcelerate.db            # SQLite database
│
├── projeXcelerate-frontend/          # React frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── Dashboard.jsx        # Main dashboard
│   │   │   ├── PremiumProjectCard.jsx # Project card component
│   │   │   ├── ProjectWorkspace.jsx  # Workspace with roadmap & IDE
│   │   │   ├── RoadmapPage.jsx       # Roadmap viewing page
│   │   │   ├── CodeIDE.jsx           # Full-featured code IDE
│   │   │   ├── GamificationDashboard.jsx # XP, badges, streaks
│   │   │   ├── UserForm.jsx          # User preference form
│   │   │   └── ...
│   │   ├── App.jsx                   # Router configuration
│   │   └── main.jsx                  # Entry point
│   ├── package.json
│   └── vite.config.js
│
└── README.md                          # This file
```

---

## 📚 API Documentation

### Key Endpoints

#### Authentication
- `POST /register` - User registration
- `POST /login` - User login (JWT token)
- `GET /auth/google` - Google OAuth login
- `GET /auth/google/callback` - OAuth callback

#### Recommendations
- `POST /recommend` - Get project recommendations
  - Body: User preferences (tech stack, skill level, domain, etc.)
  - Response: Array of recommended projects with scores

#### Roadmaps
- `POST /projects/generate-roadmap` - Generate AI roadmap
- `GET /projects/roadmap/{project_name}` - Get saved roadmap

#### Projects
- `POST /projects/start` - Start tracking project progress
- `GET /projects/{project_name}/progress` - Get project progress
- `POST /projects/save` - Save a project to favorites
- `GET /projects/saved` - Get all saved projects

#### Code & Progress
- `POST /code-snippets` - Save code snippet
- `PUT /milestones/{milestone_id}` - Update milestone completion

#### Gamification
- `GET /user/gamification` - Get user XP, level, badges, streaks

### Interactive API Docs

Visit `http://localhost:8000/docs` for Swagger UI documentation.

---

## 📖 Usage Guide

### 1. Getting Started

1. **Sign Up / Login**
   - Create an account or login with Google OAuth
   - Your progress is automatically saved

2. **Fill Preferences**
   - Select your tech stack
   - Choose interest areas and skill level
   - Set preferred project duration
   - Select domain preference

3. **Choose Section**
   - **Impact Arena**: Resume-worthy, impactful projects
   - **Playground**: Practice and learning projects

### 2. Exploring Projects

- Browse recommended projects with detailed metrics
- View:
  - Uniqueness meter
  - Startup potential
  - Effort estimation
  - Resume weightage
  - MVP breakdown
  - Pitch templates
  - Interview questions

### 3. Generating Roadmaps

1. Click **"Generate Roadmap"** on any project
2. AI generates a detailed week-by-week roadmap
3. Roadmap is automatically saved
4. Access it anytime from the roadmap page

### 4. Starting a Project

1. Click **"Start Building"** on a project card
2. Project workspace opens with:
   - Milestone checklist
   - Progress tracking
   - Integrated code IDE

### 5. Using the Code IDE

- **Multiple Files**: Click "+" to create new files
- **Edit**: Write code with full syntax highlighting
- **Run**: Test your code (simulation mode)
- **Save**: Save code to milestone
- **Themes**: Switch between Light/Dark/High Contrast

### 6. Tracking Progress

- **Milestones**: Check off completed tasks
- **Progress Bar**: See completion percentage
- **XP**: Earn XP for each completed milestone
- **Badges**: Unlock achievements
- **Streaks**: Maintain daily coding streaks

### 7. Viewing Gamification Stats

- Navigate to **"Progress"** in navbar
- View:
  - Total XP and current level
  - Current and longest streak
  - All earned badges
  - Projects completed

---

## 🎮 Gamification System

### XP Points

- **Milestone Completion**: 50-200 XP based on stage and complexity
  - MVP milestones: 50-100 XP
  - Stage 2 milestones: 100-150 XP
  - Stage 3 milestones: 150-200 XP

### Levels

- Level = `floor(Total XP / 100)`
- Starts at Level 1
- Each level requires 100 XP

### Badges

- **🚀 First Project**: Complete your first milestone
- **🔥 Perfect Week**: 7-day coding streak
- **💻 Code Master**: Save 10 code snippets
- **📚 Roadmap Explorer**: Generate 5 roadmaps
- **🏆 Project Champion**: Complete 3 full projects
- **⚡ Speed Runner**: Complete a project in 1 week
- **🎯 MVP Master**: Complete all MVP milestones
- **🌟 Streak King**: 30-day streak

### Streaks

- **Current Streak**: Consecutive days with activity
- **Longest Streak**: Best streak achieved
- Resets if you miss a day

---

## 🗺️ Roadmap Generation

### Features

- **FREE**: Uses free LLM services (no OpenAI costs)
- **Intelligent**: Week-by-week breakdown with tasks
- **Personalized**: Based on your skill level and preferences
- **Resource-Rich**: Includes videos, articles, GitHub repos
- **Portfolio-Ready**: Resume bullets and README guidance

### How It Works

1. Uses **Groq** (primary), **Gemini** (backup 1), or **HuggingFace** (backup 2)
2. Generates structured roadmap with:
   - Week numbers and titles
   - Focus areas
   - Time breakdown (learning/coding/review)
   - Specific tasks with success criteria
   - Tools needed
   - Resources (videos, articles, repos)
   - Mentor tips
   - Portfolio guidance
3. Auto-saved to database
4. Accessible via `/roadmap/{project_name}` route

---

## 🔧 Development

### Training Models

```bash
cd projexcelerate-backend
python model_training.py
```

This will:
- Load and preprocess the dataset
- Train sentence transformers embeddings
- Save models to `models/` directory

### Database Migrations

```bash
cd projexcelerate-backend
python migrate_database.py
```

### Adding New Projects

1. Update CSV dataset in `data/project_recommendation_dataset_expanded_1.csv`
2. Include all required fields:
   - `recommended_project`
   - `description`
   - `tech_stack`
   - `domain_preference`
   - `skill_level`
   - `kind` (Impact Arena or Playground)
3. Retrain models: `python model_training.py`

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Guidelines

- Follow PEP 8 for Python code
- Use ESLint for JavaScript/React code
- Write clear commit messages
- Add comments for complex logic
- Update README if needed

---

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

---

## 🙏 Acknowledgments

- **Sentence Transformers** for semantic similarity
- **Monaco Editor** for the code IDE
- **FastAPI** for the robust backend framework
- **Groq, Google Gemini, HuggingFace** for free LLM services

---

## 📞 Support

- **Issues**: [GitHub Issues](https://github.com/yourusername/ProjeXcelerate/issues)
- **Documentation**: Check `/docs` endpoint for API documentation
- **Email**: your-email@example.com

---

## 🗺️ Roadmap

### Upcoming Features

- [ ] Real code execution (Docker integration)
- [ ] Collaboration features (team projects)
- [ ] Leaderboards
- [ ] Project templates library
- [ ] Export roadmaps as PDF
- [ ] Mobile app
- [ ] AI code review
- [ ] Video tutorials integration

---

## 📊 Statistics

- **Total Projects in Dataset**: 150-200
- **Supported Languages**: JavaScript, Python, Java, HTML, CSS, TypeScript, SQL
- **AI Services**: 3 (Groq, Gemini, HuggingFace)
- **Database**: SQLite with 10+ tables
- **Frontend Routes**: 8+ pages

---

**Made with ❤️ by the ProjeXcelerate Team**

---

## 🚀 Quick Start Commands

```bash
# Backend
cd projexcelerate-backend
python -m venv env
env\Scripts\activate  # Windows
pip install -r requirements.txt
python init_db.py
uvicorn main:app --reload

# Frontend
cd projeXcelerate-frontend
npm install
npm run dev
```

**Happy Coding! 🎉**

