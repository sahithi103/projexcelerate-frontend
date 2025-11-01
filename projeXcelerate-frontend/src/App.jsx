import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import LandingPage from "./components/LandingPage";
import LoginForm from "./components/LoginForm";
import SignupForm from "./components/SignupForm";
import Dashboard from "./components/Dashboard";
import SavedProjects from "./components/SavedProjects";  // ✅ ADDED
import OAuthRedirectHandler from "./components/OAuthCallback";
import UserProfile from "./components/UserProfile";
import ProjectWorkspace from "./components/ProjectWorkspace";
import GamificationDashboard from "./components/GamificationDashboard";
import RoadmapPage from "./components/RoadmapPage";
import NotFound from "./components/NotFound";

function App() {
  return (
    <Router>
      <Toaster position="top-right" />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginForm />} />
        <Route path="/signup" element={<SignupForm />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/saved-projects" element={<SavedProjects />} />  {/* ✅ ADDED */}
        <Route path="/workspace/:projectName" element={<ProjectWorkspace />} />
        <Route path="/roadmap/:projectName" element={<RoadmapPage />} />
        <Route path="/gamification" element={<GamificationDashboard />} />
        <Route path="/auth/callback" element={<OAuthRedirectHandler />} />
        <Route path="/profile" element={<UserProfile />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Router>
  );
}

export default App;