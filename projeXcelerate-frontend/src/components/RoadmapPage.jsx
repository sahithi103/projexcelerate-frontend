import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import Navbar from "./Navbar";

const RoadmapPage = () => {
  const { projectName } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [roadmap, setRoadmap] = useState(null);
  const [project, setProject] = useState(null);
  const token = localStorage.getItem("token");

  useEffect(() => {
    if (!token) {
      toast.error("Please login first");
      navigate("/login");
      return;
    }
    loadRoadmap();
  }, [projectName, token]);

  const loadRoadmap = async () => {
    try {
      // First try to get saved roadmap
      const encodedName = encodeURIComponent(projectName);
      try {
        const response = await axios.get(
          `http://localhost:8000/projects/roadmap/${encodedName}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        setRoadmap(response.data.roadmap);
        setLoading(false);
        toast.success("📋 Loaded saved roadmap!");
      } catch (error) {
        if (error.response?.status === 404) {
          // No roadmap exists, need to generate
          // Try to get project details from saved projects or generate from name
          await generateRoadmap();
        } else {
          throw error;
        }
      }
    } catch (error) {
      console.error("Error loading roadmap:", error);
      toast.error("Failed to load roadmap. You can generate one below.");
      setLoading(false);
    }
  };

  const generateRoadmap = async () => {
    setGenerating(true);
    try {
      // Get project details - try to fetch from saved projects first
      let projectData = null;
      try {
        const savedResponse = await axios.get(
          `http://localhost:8000/projects/saved`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        projectData = savedResponse.data.projects.find(
          (p) => p.project_name === projectName
        );
      } catch (e) {
        console.log("Could not fetch saved project:", e);
      }

      // If not found in saved projects, create a default structure
      if (!projectData) {
        projectData = {
          project_name: projectName,
          description: `Build ${projectName} - A comprehensive project to enhance your skills`,
          domain_preference: "General",
          tech_stack: "React, Node.js",
          skill_level: "Intermediate",
          preferred_duration: "2-3 months",
          match_score: 2.0,
        };
      }

      const techStack = (projectData.tech_stack || "React, Node.js")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const payload = {
        project_name: projectData.project_name,
        description: projectData.description || `Build ${projectName}`,
        domain: projectData.domain_preference || "General",
        tech_stack: projectData.tech_stack || "React, Node.js",
        difficulty: projectData.skill_level || "Intermediate",
        duration: projectData.preferred_duration || "2-3 months",
        match_score: projectData.match_score || 2.0,
        user_profile: {
          skill_level: (projectData.skill_level || "intermediate").toLowerCase(),
          learning_style: "practical",
          time_commitment: "moderate",
          programming_languages: techStack,
          prior_experience: "",
          learning_goals: "Build and deploy this project",
          strengths: "",
          weaknesses: "",
          deadline: null,
        },
      };

      const response = await axios.post(
        "http://localhost:8000/projects/generate-roadmap",
        payload,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      setRoadmap(response.data.roadmap);
      toast.success("🚀 Roadmap generated and saved!");
      setProject(projectData);
    } catch (error) {
      console.error("Error generating roadmap:", error);
      if (error.response?.status === 503) {
        toast.error(
          "AI service not configured. Please contact support or use the manual roadmap."
        );
      } else {
        toast.error("Failed to generate roadmap. Please try again.");
      }
    } finally {
      setGenerating(false);
      setLoading(false);
    }
  };

  if (loading || generating) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen bg-gradient-to-br from-indigo-100 via-purple-100 to-pink-100 flex items-center justify-center">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-purple-600 mb-4"></div>
            <p className="text-xl text-purple-600 font-semibold">
              {generating ? "🚀 Generating your roadmap..." : "Loading roadmap..."}
            </p>
            {generating && (
              <p className="text-sm text-gray-600 mt-2">
                This may take a few moments...
              </p>
            )}
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-gradient-to-br from-indigo-100 via-purple-100 to-pink-100 px-4 py-8">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="bg-white rounded-2xl shadow-xl p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h1 className="text-3xl font-bold text-gray-800 mb-2">
                  🗺️ Roadmap: {projectName}
                </h1>
                <button
                  onClick={() => navigate("/dashboard")}
                  className="text-purple-600 hover:text-purple-800 font-semibold text-sm flex items-center gap-1"
                >
                  ← Back to Dashboard
                </button>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={generateRoadmap}
                  disabled={generating}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg font-semibold hover:bg-purple-700 transition-all disabled:bg-gray-400"
                >
                  🔄 Regenerate
                </button>
                <button
                  onClick={() => navigate(`/workspace/${encodeURIComponent(projectName)}`)}
                  className="px-4 py-2 bg-emerald-600 text-white rounded-lg font-semibold hover:bg-emerald-700 transition-all"
                >
                  🚀 Start Building
                </button>
              </div>
            </div>
          </div>

          {/* Roadmap Content */}
          {roadmap ? (
            <div className="space-y-6">
              {/* Summary */}
              {roadmap.roadmap_summary && (
                <div className="bg-gradient-to-r from-purple-50 to-indigo-50 rounded-xl shadow-lg p-6 border-2 border-purple-200">
                  <div className="text-xl font-bold text-purple-900 mb-3">
                    📊 Roadmap Summary
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                    <div className="bg-white rounded-lg p-3 text-center">
                      <div className="text-2xl font-bold text-purple-600">
                        {roadmap.roadmap_summary.total_weeks || "N/A"}
                      </div>
                      <div className="text-xs text-gray-600 font-semibold">
                        Total Weeks
                      </div>
                    </div>
                    <div className="bg-white rounded-lg p-3 text-center">
                      <div className="text-2xl font-bold text-blue-600">
                        {roadmap.roadmap_summary.total_hours || "N/A"}
                      </div>
                      <div className="text-xs text-gray-600 font-semibold">
                        Total Hours
                      </div>
                    </div>
                  </div>
                  {Array.isArray(roadmap.roadmap_summary.key_outcomes) &&
                    roadmap.roadmap_summary.key_outcomes.length > 0 && (
                      <div>
                        <div className="text-sm font-semibold text-purple-800 mb-2">
                          Key Outcomes:
                        </div>
                        <ul className="list-disc list-inside text-sm text-purple-900 space-y-1">
                          {roadmap.roadmap_summary.key_outcomes.map((outcome, i) => (
                            <li key={i}>{outcome}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                </div>
              )}

              {/* Weekly Breakdown */}
              {Array.isArray(roadmap.weeks) &&
                roadmap.weeks.map((week, idx) => (
                  <div
                    key={idx}
                    className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-purple-500"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h2 className="text-2xl font-bold text-gray-900">
                          Week {week.week_number}: {week.title}
                        </h2>
                        <div className="text-sm text-gray-600 mt-1">
                          Focus: {week.focus_area}
                        </div>
                      </div>
                      {week.time_breakdown && (
                        <div className="text-right">
                          <div className="text-xs text-gray-600 mb-1">
                            Time Breakdown
                          </div>
                          <div className="text-sm font-semibold text-gray-800">
                            Learning: {week.time_breakdown.learning}h · Coding:{" "}
                            {week.time_breakdown.coding}h · Review:{" "}
                            {week.time_breakdown.review}h
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Tasks */}
                    {Array.isArray(week.tasks) && week.tasks.length > 0 && (
                      <div className="space-y-3 mb-4">
                        <div className="text-sm font-semibold text-gray-700 mb-2">
                          Tasks:
                        </div>
                        {week.tasks.map((task, taskIdx) => (
                          <div
                            key={taskIdx}
                            className="bg-gray-50 rounded-lg p-4 border border-gray-200"
                          >
                            <div className="flex items-start justify-between mb-2">
                              <div className="flex-1">
                                <div className="font-semibold text-gray-800 mb-1">
                                  Task {task.task_number}: {task.description}
                                </div>
                                <div className="text-xs text-gray-600 mb-2">
                                  Est: {task.estimated_hours}h · Difficulty:{" "}
                                  {task.difficulty}
                                </div>
                                <div className="text-xs text-gray-700 italic">
                                  Success: {task.success_criteria}
                                </div>
                              </div>
                            </div>
                            {Array.isArray(task.tools_needed) &&
                              task.tools_needed.length > 0 && (
                                <div className="mt-2 flex flex-wrap gap-2">
                                  {task.tools_needed.map((tool, toolIdx) => (
                                    <span
                                      key={toolIdx}
                                      className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded-full font-medium"
                                    >
                                      {tool}
                                    </span>
                                  ))}
                                </div>
                              )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Resources */}
                    {week.resources && (
                      <div className="grid md:grid-cols-3 gap-4 mb-4">
                        <div className="bg-blue-50 rounded-lg p-4">
                          <div className="text-sm font-semibold text-blue-800 mb-2">
                            📹 Videos
                          </div>
                          <ul className="space-y-1">
                            {Array.isArray(week.resources.videos) &&
                              week.resources.videos.map((video, i) => (
                                <li key={i} className="text-xs">
                                  <a
                                    href={video.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-blue-600 hover:underline"
                                  >
                                    {video.title}
                                  </a>
                                </li>
                              ))}
                          </ul>
                        </div>
                        <div className="bg-green-50 rounded-lg p-4">
                          <div className="text-sm font-semibold text-green-800 mb-2">
                            📄 Articles
                          </div>
                          <ul className="space-y-1">
                            {Array.isArray(week.resources.articles) &&
                              week.resources.articles.map((article, i) => (
                                <li key={i} className="text-xs">
                                  <a
                                    href={article.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-green-600 hover:underline"
                                  >
                                    {article.title}
                                  </a>
                                </li>
                              ))}
                          </ul>
                        </div>
                        <div className="bg-orange-50 rounded-lg p-4">
                          <div className="text-sm font-semibold text-orange-800 mb-2">
                            💻 GitHub Repos
                          </div>
                          <ul className="space-y-1">
                            {Array.isArray(week.resources.github_repos) &&
                              week.resources.github_repos.map((repo, i) => (
                                <li key={i} className="text-xs">
                                  <a
                                    href={repo.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-orange-600 hover:underline"
                                  >
                                    {repo.name}
                                  </a>
                                </li>
                              ))}
                          </ul>
                        </div>
                      </div>
                    )}

                    {/* Mentor Tips */}
                    {Array.isArray(week.mentor_tips) &&
                      week.mentor_tips.length > 0 && (
                        <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg p-4 border-l-4 border-green-500">
                          <div className="text-sm font-semibold text-green-800 mb-2">
                            💡 Mentor Tips
                          </div>
                          <ul className="space-y-1 text-xs text-green-900">
                            {week.mentor_tips.map((tip, tipIdx) => (
                              <li key={tipIdx}>• {tip}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                  </div>
                ))}

              {/* Portfolio Guide */}
              {roadmap.portfolio_guide && (
                <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl shadow-lg p-6 border-2 border-indigo-200">
                  <div className="text-xl font-bold text-indigo-900 mb-3">
                    📚 Portfolio Guide
                  </div>
                  {Array.isArray(roadmap.portfolio_guide.readme_sections) && (
                    <div className="mb-4">
                      <div className="text-sm font-semibold text-indigo-800 mb-2">
                        README Sections:
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {roadmap.portfolio_guide.readme_sections.map(
                          (section, i) => (
                            <span
                              key={i}
                              className="text-xs bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full font-medium"
                            >
                              {section}
                            </span>
                          )
                        )}
                      </div>
                    </div>
                  )}
                  {Array.isArray(roadmap.portfolio_guide.resume_bullets) && (
                    <div>
                      <div className="text-sm font-semibold text-indigo-800 mb-2">
                        Resume Bullets:
                      </div>
                      <ul className="list-disc list-inside text-sm text-indigo-900 space-y-1">
                        {roadmap.portfolio_guide.resume_bullets.map(
                          (bullet, i) => (
                            <li key={i}>{bullet}</li>
                          )
                        )}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-xl shadow-lg p-12 text-center">
              <div className="text-6xl mb-4">🗺️</div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">
                No Roadmap Found
              </h3>
              <p className="text-gray-600 mb-6">
                Generate a roadmap to get started with this project!
              </p>
              <button
                onClick={generateRoadmap}
                disabled={generating}
                className="px-6 py-3 bg-purple-600 text-white rounded-lg font-semibold hover:bg-purple-700 transition-all disabled:bg-gray-400"
              >
                {generating ? "Generating..." : "🚀 Generate Roadmap"}
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default RoadmapPage;

