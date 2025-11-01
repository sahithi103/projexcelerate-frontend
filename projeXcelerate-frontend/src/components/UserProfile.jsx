import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "./Navbar";
import toast from "react-hot-toast";
import axios from "axios";

const UserProfile = () => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [searchHistory, setSearchHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const token = localStorage.getItem("token");

  useEffect(() => {
    if (!token) {
      toast.error("Please login first");
      navigate("/login");
      return;
    }
    fetchProfileData();
    fetchSearchHistory();
  }, [token, navigate]);

  const fetchProfileData = async () => {
    setLoading(true);
    try {
      const response = await axios.get("http://localhost:8000/user/profile", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setProfile(response.data);
    } catch (error) {
      if (error.response?.status === 401) {
        toast.error("Session expired. Please login again.");
        navigate("/login");
      } else {
        toast.error("Failed to load profile");
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchSearchHistory = async () => {
    try {
      const response = await axios.get("http://localhost:8000/user/history", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSearchHistory(response.data.history || []);
    } catch (error) {
      console.error("History error:", error);
    }
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen bg-gradient-to-br from-indigo-100 via-purple-100 to-pink-100 flex items-center justify-center">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-purple-600 mb-4"></div>
            <p className="text-2xl text-purple-600 font-medium">Loading profile...</p>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-gradient-to-br from-indigo-100 via-purple-100 to-pink-100 px-4 py-10">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-5xl font-bold text-purple-900 mb-8">👤 My Profile</h1>

          {/* Profile Card */}
          <div className="bg-white rounded-3xl shadow-2xl overflow-hidden mb-8">
            <div className="bg-gradient-to-r from-purple-600 to-indigo-600 p-8">
              <div className="flex items-center gap-6">
                <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center text-4xl font-bold text-purple-600">
                  {profile?.username?.charAt(0).toUpperCase()}
                </div>
                <div className="text-white">
                  <h2 className="text-3xl font-bold">{profile?.username}</h2>
                  <p className="text-purple-200 mt-1">{profile?.email}</p>
                  <div className="flex gap-4 mt-3 text-sm">
                    <span className="bg-white/20 px-3 py-1 rounded-full">
                      📅 Joined {new Date(profile?.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-6 p-8">
              <div className="bg-purple-50 p-6 rounded-xl border-l-4 border-purple-600">
                <p className="text-sm text-gray-600 font-semibold">Saved Projects</p>
                <p className="text-4xl font-bold text-purple-900 mt-2">
                  {profile?.stats?.saved_projects || 0}
                </p>
              </div>
              <div className="bg-blue-50 p-6 rounded-xl border-l-4 border-blue-600">
                <p className="text-sm text-gray-600 font-semibold">Total Searches</p>
                <p className="text-4xl font-bold text-blue-900 mt-2">
                  {profile?.stats?.total_searches || 0}
                </p>
              </div>
              <div className="bg-green-50 p-6 rounded-xl border-l-4 border-green-600">
                <p className="text-sm text-gray-600 font-semibold">Status</p>
                <p className="text-2xl font-bold text-green-900 mt-2">Active ✓</p>
              </div>
            </div>
          </div>

          {/* Search History */}
          <div className="bg-white rounded-3xl shadow-2xl p-8">
            <h3 className="text-2xl font-bold text-gray-800 mb-6">🕐 Recent Searches</h3>
            {searchHistory.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-gray-600">No search history yet</p>
              </div>
            ) : (
              <div className="space-y-4">
                {searchHistory.map((search) => (
                  <div key={search.id} className="border rounded-xl p-6 hover:shadow-md transition">
                    <div className="flex justify-between mb-3">
                      <p className="text-sm text-gray-500">
                        {new Date(search.searched_at).toLocaleString()}
                      </p>
                      <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-semibold">
                        {search.total_results} results
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-3 text-sm">
                      <div>
                        <span className="text-gray-600">Domain:</span>
                        <p className="font-semibold">{search.domain_preference}</p>
                      </div>
                      <div>
                        <span className="text-gray-600">Interest:</span>
                        <p className="font-semibold">{search.interest_area}</p>
                      </div>
                      <div>
                        <span className="text-gray-600">Level:</span>
                        <p className="font-semibold">{search.skill_level}</p>
                      </div>
                      <div>
                        <span className="text-gray-600">Score:</span>
                        <p className="font-semibold">{search.top_match_score.toFixed(2)}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default UserProfile;