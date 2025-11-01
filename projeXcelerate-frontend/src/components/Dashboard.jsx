import React, { useState, useEffect } from "react";
import { jwtDecode } from "jwt-decode";
import { useNavigate } from "react-router-dom";
import Navbar from "./Navbar";
import toast from "react-hot-toast";
import { Typewriter } from "react-simple-typewriter";
import axios from "axios";
import UserForm from "./UserForm";
import PremiumProjectCard from "./PremiumProjectCard";

const Dashboard = () => {
  const navigate = useNavigate();
  const [username, setUsername] = useState("User");
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeSection, setActiveSection] = useState("impact_arena"); // "impact_arena" or "playground"
  const token = localStorage.getItem("token");

  // Check token validity on component mount
  useEffect(() => {
    if (!token) {
      toast.error("Please login first");
      navigate("/login");
      return;
    }
    try {
      const decoded = jwtDecode(token);
      const exp = decoded?.exp;
      const currentTime = Math.floor(Date.now() / 1000);

      if (exp && exp < currentTime) {
        toast.error("Session expired. Please log in again.");
        localStorage.removeItem("token");
        navigate("/login");
      } else {
        setUsername(decoded?.sub || "User");
      }
    } catch (error) {
      toast.error("Invalid token. Please log in again.");
      localStorage.removeItem("token");
      navigate("/login");
    }
  }, [token, navigate]);

  // Fetch recommendations from backend
  const fetchRecommendations = async (payload) => {
    if (!payload || !payload.tech_stack || payload.tech_stack.length === 0) {
      toast.error("Please fill all the required fields");
      return;
    }

    // Add section filter to payload
    payload.section = activeSection;

    setRecommendations([]);
    setLoading(true);

    try {
      const response = await axios.post(
        "http://localhost:8000/recommend",
        payload,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (response.data.recommendations && response.data.recommendations.length > 0) {
        setRecommendations(response.data.recommendations);
        toast.success(`✨ ${response.data.recommendations.length} project ideas generated!`);
      } else {
        toast.error("No recommendations found. Try different criteria.");
      }
    } catch (error) {
      toast.error("Failed to fetch project ideas. Check if backend is running.");
      console.error("Error fetching project ideas:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = () => {
    if (recommendations.length === 0) {
      toast.error("No recommendations to export");
      return;
    }

    // Create CSV content
    const headers = ["Project Name", "Description", "Score", "Domain", "Tech Stack", "Time Estimate", "Uniqueness"];
    const rows = recommendations.map(rec => [
      rec.project,
      rec.description,
      rec.score.toFixed(2),
      rec.domain_preference || "General",
      rec.tech_stack || "N/A",
      rec.time_estimate || rec.preferred_duration || "N/A",
      (rec.uniqueness || 75) + "%"
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(","))
    ].join("\n");

    // Download CSV
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `project-recommendations-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);

    toast.success("📥 Recommendations exported!");
  };

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-gradient-to-br from-indigo-100 via-purple-100 to-pink-100 px-4 py-10">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="text-center mb-10">
            <h2 className="text-5xl font-bold text-purple-900 mb-4">
              <Typewriter
                words={[
                  `Welcome back, ${username} 👋`,
                  "Let's build something amazing 💡",
                  "Your next big project awaits! 🚀",
                ]}
                loop={true}
                cursor
                cursorStyle="|"
                typeSpeed={70}
                deleteSpeed={50}
                delaySpeed={2000}
              />
            </h2>
            <p className="text-xl text-gray-700 mb-6">
              Fill in your preferences to generate personalized AI-powered project ideas!
            </p>
            
            {/* Section Tabs */}
            <div className="flex justify-center gap-4 mb-6">
              <button
                onClick={() => {
                  setActiveSection("impact_arena");
                  setRecommendations([]);
                }}
                className={`px-8 py-3 rounded-xl font-bold text-lg transition-all transform hover:scale-105 shadow-lg ${
                  activeSection === "impact_arena"
                    ? "bg-gradient-to-r from-emerald-500 to-teal-600 text-white scale-105"
                    : "bg-white text-gray-700 hover:bg-gray-50"
                }`}
              >
                🚀 Impact Arena
              </button>
              <button
                onClick={() => {
                  setActiveSection("playground");
                  setRecommendations([]);
                }}
                className={`px-8 py-3 rounded-xl font-bold text-lg transition-all transform hover:scale-105 shadow-lg ${
                  activeSection === "playground"
                    ? "bg-gradient-to-r from-orange-500 to-amber-600 text-white scale-105"
                    : "bg-white text-gray-700 hover:bg-gray-50"
                }`}
              >
                🎮 Playground
              </button>
            </div>
            
            {/* Section Description */}
            {activeSection === "impact_arena" ? (
              <div className="max-w-3xl mx-auto bg-gradient-to-r from-emerald-50 to-teal-50 p-6 rounded-xl border-2 border-emerald-200 mb-6">
                <h3 className="text-2xl font-bold text-emerald-800 mb-2">🚀 Impact Arena</h3>
                <p className="text-gray-700 text-lg">
                  <strong>Resume-weight projects</strong> designed for real-world impact. Build deployable, 
                  portfolio-ready projects that showcase your skills to recruiters. These projects are 
                  perfect for your resume and demonstrate production-level capabilities.
                </p>
              </div>
            ) : (
              <div className="max-w-3xl mx-auto bg-gradient-to-r from-orange-50 to-amber-50 p-6 rounded-xl border-2 border-orange-200 mb-6">
                <h3 className="text-2xl font-bold text-orange-800 mb-2">🎮 Playground</h3>
                <p className="text-gray-700 text-lg">
                  <strong>Practice & warm-up projects</strong> to build skills and confidence. Perfect for 
                  learning new technologies, experimenting with ideas, and preparing yourself for 
                  Impact Arena projects. Start here to level up!
                </p>
                <div className="mt-3 text-sm text-orange-700 font-semibold">
                  💡 Tip: Complete Playground projects to build your skills, then graduate to Impact Arena for resume-ready projects!
                </div>
              </div>
            )}
          </div>

          {/* User Form */}
          <div className="bg-white p-8 rounded-3xl shadow-2xl mb-10">
            <UserForm onSubmit={fetchRecommendations} loading={loading} />
          </div>

          {/* Loading State */}
          {loading && (
            <div className="text-center py-20">
              <div className="inline-block animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-purple-600 mb-4"></div>
              <p className="text-2xl text-purple-600 font-medium animate-pulse">
                🤖 AI is analyzing your preferences...
              </p>
              <p className="text-gray-600 mt-2">
                Generating personalized recommendations just for you!
              </p>
            </div>
          )}

          {/* Recommendations Grid */}
          {!loading && recommendations.length > 0 && (
            <div>
              {/* Results Header */}
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h3 className="text-3xl font-bold text-purple-900">
                    🎯 Your Personalized Recommendations
                  </h3>
                  <p className="text-gray-600 mt-1">
                    Found {recommendations.length} perfect projects for you
                  </p>
                </div>
                <button
                  onClick={handleExport}
                  className="bg-white text-purple-600 px-6 py-3 rounded-xl font-bold shadow-lg hover:shadow-xl transition-all inline-flex items-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  Export CSV
                </button>
              </div>

              {/* Cards Grid */}
              <div className="grid gap-8 md:grid-cols-1 lg:grid-cols-2">
                {recommendations.map((rec, idx) => (
                  <PremiumProjectCard key={idx} project={rec} index={idx} />
                ))}
              </div>

              {/* Reset Button */}
              <div className="mt-10 text-center">
                <button
                  onClick={() => setRecommendations([])}
                  className="text-purple-600 hover:text-purple-800 font-medium underline text-lg"
                >
                  🔄 Generate New Recommendations
                </button>
              </div>
            </div>
          )}

          {/* Empty State */}
          {!loading && recommendations.length === 0 && (
            <div className="text-center py-20">
              <div className="text-8xl mb-6">🚀</div>
              <h3 className="text-2xl font-bold text-gray-700 mb-3">
                Ready to Discover Your Next Project?
              </h3>
              <p className="text-gray-600 text-lg">
                Fill out the form above to get AI-powered project recommendations
                <br />
                tailored specifically to your skills and interests!
              </p>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default Dashboard;