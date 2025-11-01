import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import Navbar from "./Navbar";

const GamificationDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const token = localStorage.getItem("token");

  useEffect(() => {
    fetchGamificationStats();
  }, []);

  const fetchGamificationStats = async () => {
    try {
      const response = await axios.get("http://localhost:8000/user/gamification", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setStats(response.data);
    } catch (error) {
      toast.error("Failed to load gamification stats");
      console.error("Error:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-8 text-center">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-t-4 border-b-4 border-purple-600"></div>
        <p className="mt-4 text-gray-600">Loading your stats...</p>
      </div>
    );
  }

  if (!stats) return null;

  const xpNeeded = stats.xp_for_next_level;
  const progressPercent = stats.xp_progress_percentage;

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-gradient-to-br from-indigo-100 via-purple-100 to-pink-100 px-4 py-8">
        <div className="max-w-6xl mx-auto">
          <div className="mb-6">
            <h1 className="text-4xl font-bold text-purple-900 mb-2">🏆 Your Progress</h1>
            <p className="text-gray-700 text-lg">Track your achievements and level up your coding skills!</p>
          </div>

          <div className="space-y-6">
            {/* Main Stats Card */}
            <div className="bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 rounded-2xl shadow-xl p-6 text-white">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-bold mb-2">Your Progress</h2>
                  <p className="text-purple-100">Keep building to level up!</p>
                </div>
                <div className="text-right">
                  <div className="text-4xl font-bold">{stats.level}</div>
                  <div className="text-sm text-purple-200">Level</div>
                </div>
              </div>

              {/* XP Bar */}
              <div className="mb-4">
                <div className="flex justify-between text-sm mb-2">
                  <span className="font-semibold">{stats.total_xp} XP</span>
                  <span className="text-purple-200">
                    {xpNeeded} XP to Level {stats.level + 1}
                  </span>
                </div>
                <div className="w-full bg-white/20 rounded-full h-4 overflow-hidden">
                  <div
                    className="bg-white h-full rounded-full transition-all duration-500 ease-out flex items-center justify-end pr-2"
                    style={{ width: `${progressPercent}%` }}
                  >
                    {progressPercent > 15 && (
                      <span className="text-xs font-bold text-purple-600">
                        {Math.round(progressPercent)}%
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* XP Card */}
              <div className="bg-white rounded-xl shadow-lg p-5 border-l-4 border-yellow-400">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Total XP</p>
                    <p className="text-3xl font-bold text-gray-800">{stats.total_xp}</p>
                  </div>
                  <div className="text-4xl">⭐</div>
                </div>
              </div>

              {/* Streak Card */}
              <div className="bg-white rounded-xl shadow-lg p-5 border-l-4 border-orange-400">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Current Streak</p>
                    <p className="text-3xl font-bold text-gray-800">{stats.current_streak} days</p>
                    <p className="text-xs text-gray-500 mt-1">Best: {stats.longest_streak} days</p>
                  </div>
                  <div className="text-4xl">🔥</div>
                </div>
              </div>

              {/* Projects Card */}
              <div className="bg-white rounded-xl shadow-lg p-5 border-l-4 border-green-400">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Projects</p>
                    <p className="text-3xl font-bold text-gray-800">
                      {stats.completed_projects}/{stats.total_projects}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">Completed</p>
                  </div>
                  <div className="text-4xl">🎯</div>
                </div>
              </div>
            </div>

            {/* Badges Section */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <span>🏆</span> Your Badges
              </h3>
              {stats.badges.length > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {stats.badges.map((badge, idx) => (
                    <div
                      key={idx}
                      className="bg-gradient-to-br from-purple-50 to-indigo-50 rounded-lg p-4 border-2 border-purple-200 hover:border-purple-400 transition-all transform hover:scale-105"
                    >
                      <div className="text-4xl mb-2 text-center">{badge.badge_icon}</div>
                      <div className="text-sm font-bold text-gray-800 text-center mb-1">
                        {badge.badge_name}
                      </div>
                      <div className="text-xs text-gray-600 text-center mb-2">
                        {badge.badge_description}
                      </div>
                      <div className="text-xs text-purple-600 font-semibold text-center">
                        +{badge.xp_reward} XP
                      </div>
                      <div className="text-xs text-gray-500 text-center mt-2">
                        {new Date(badge.earned_at).toLocaleDateString()}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <div className="text-4xl mb-2">🎁</div>
                  <p className="font-semibold">No badges yet!</p>
                  <p className="text-sm">Complete milestones to earn your first badge!</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default GamificationDashboard;
