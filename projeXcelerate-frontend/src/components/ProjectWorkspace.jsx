import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import Navbar from "./Navbar";
import CodeIDE from "./CodeIDE";

const ProjectWorkspace = () => {
  const { projectName } = useParams();
  const navigate = useNavigate();
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedMilestone, setSelectedMilestone] = useState(null);
  const [activeTab, setActiveTab] = useState("roadmap"); // "roadmap" or "playground"
  const token = localStorage.getItem("token");

  useEffect(() => {
    if (!token) {
      toast.error("Please login first");
      navigate("/login");
      return;
    }
    fetchProgress();
  }, [projectName, token]);

  const fetchProgress = async () => {
    try {
      const encodedName = encodeURIComponent(projectName);
      const response = await axios.get(
        `http://localhost:8000/projects/${encodedName}/progress`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setProgress(response.data);
      
      // Auto-select first incomplete milestone
      if (!selectedMilestone) {
        const firstIncomplete = response.data.milestones.find(m => !m.is_completed);
        if (firstIncomplete) {
          setSelectedMilestone(firstIncomplete);
        } else if (response.data.milestones.length > 0) {
          setSelectedMilestone(response.data.milestones[0]);
        }
      }
    } catch (error) {
      if (error.response?.status === 404) {
        // Project not started - show option to start
        toast.error("Project not started yet. Starting now...");
        // Try to get project details and auto-start
        try {
          await autoStartProject();
        } catch (autoStartError) {
          toast.error("Please start the project from the dashboard first.");
          setTimeout(() => navigate("/dashboard"), 2000);
        }
      } else {
        toast.error("Failed to load project progress");
        console.error("Error:", error);
      }
    } finally {
      setLoading(false);
    }
  };

  const autoStartProject = async () => {
    // Create a default roadmap if project not started
    const defaultRoadmap = [
      {
        stage: "MVP",
        milestones: [
          {
            title: "Project Setup & Planning",
            description: "Set up project structure, install dependencies, and plan architecture",
            duration: "3-5 days"
          },
          {
            title: "Core Features Implementation",
            description: "Build the main functionality and core features",
            duration: "1-2 weeks"
          },
          {
            title: "Testing & Bug Fixes",
            description: "Test core functionality and fix any issues",
            duration: "3-5 days"
          }
        ]
      },
      {
        stage: "Stage 2",
        milestones: [
          {
            title: "Enhanced Features",
            description: "Add advanced features and improvements",
            duration: "1-2 weeks"
          },
          {
            title: "UI/UX Polish",
            description: "Improve user interface and experience",
            duration: "1 week"
          }
        ]
      },
      {
        stage: "Stage 3",
        milestones: [
          {
            title: "Final Testing",
            description: "Comprehensive testing and optimization",
            duration: "3-5 days"
          },
          {
            title: "Deployment",
            description: "Deploy project to production",
            duration: "2-3 days"
          }
        ]
      }
    ];

    await axios.post(
      "http://localhost:8000/projects/start",
      {
        project_name: projectName,
        roadmap: defaultRoadmap
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      }
    );

    // Refresh progress
    await fetchProgress();
    toast.success("🚀 Project workspace initialized!");
  };

  const handleMilestoneToggle = async (milestone) => {
    try {
      const response = await axios.put(
        `http://localhost:8000/milestones/${milestone.id}`,
        {
          milestone_id: milestone.id,
          is_completed: !milestone.is_completed,
          code_snippets: milestone.code_snippets.map(s => ({
            language: s.language,
            code: s.code_content,
            filename: s.filename
          }))
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (response.data.xp_gained > 0) {
        toast.success(
          `🎉 Milestone completed! +${response.data.xp_gained} XP (Level ${response.data.user_level})`
        );
      }

      // Refresh progress
      await fetchProgress();
    } catch (error) {
      toast.error("Failed to update milestone");
      console.error("Error:", error);
    }
  };

  const getLanguageFromTechStack = () => {
    // Try to detect from milestone description or default to javascript
    if (selectedMilestone?.description) {
      const desc = selectedMilestone.description.toLowerCase();
      if (desc.includes("python") || desc.includes("django") || desc.includes("flask")) return "python";
      if (desc.includes("react") || desc.includes("javascript") || desc.includes("node")) return "javascript";
      if (desc.includes("html")) return "html";
      if (desc.includes("css")) return "css";
      if (desc.includes("java") && !desc.includes("javascript")) return "java";
    }
    // Default to javascript for web projects
    return "javascript";
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen bg-gradient-to-br from-indigo-100 via-purple-100 to-pink-100 flex items-center justify-center">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-purple-600 mb-4"></div>
            <p className="text-xl text-purple-600 font-semibold">Loading workspace...</p>
          </div>
        </div>
      </>
    );
  }

  if (!progress) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen bg-gradient-to-br from-indigo-100 via-purple-100 to-pink-100 flex items-center justify-center">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-purple-600 mb-4"></div>
            <p className="text-xl text-purple-600 font-semibold">Setting up workspace...</p>
          </div>
        </div>
      </>
    );
  }

  const groupedMilestones = (progress.milestones || []).reduce((acc, milestone) => {
    if (!acc[milestone.stage]) {
      acc[milestone.stage] = [];
    }
    acc[milestone.stage].push(milestone);
    return acc;
  }, {});

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-gradient-to-br from-indigo-100 via-purple-100 to-pink-100 px-4 py-8">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="bg-white rounded-2xl shadow-xl p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h1 className="text-3xl font-bold text-gray-800 mb-2">{progress.project_name}</h1>
                <button
                  onClick={() => navigate("/dashboard")}
                  className="text-purple-600 hover:text-purple-800 font-semibold text-sm flex items-center gap-1"
                >
                  ← Back to Dashboard
                </button>
              </div>
              <div className="text-right">
                <div className="text-4xl font-bold text-purple-600">{progress.completion_percentage}%</div>
                <div className="text-sm text-gray-600">Complete</div>
              </div>
            </div>

            {/* Progress Bar with Details */}
            <div className="mb-4">
              <div className="flex justify-between text-sm mb-2">
                <span className="font-semibold text-gray-700">
                  {progress.completed_milestones} of {progress.total_milestones} milestones completed
                </span>
                <span className="text-gray-600">
                  {progress.total_milestones - progress.completed_milestones} remaining
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-6 overflow-hidden relative">
                <div
                  className="bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 h-full rounded-full transition-all duration-500 flex items-center justify-end pr-2"
                  style={{ width: `${progress.completion_percentage}%` }}
                >
                  {progress.completion_percentage > 10 && (
                    <span className="text-xs font-bold text-white">
                      {progress.completion_percentage}%
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-4 gap-4">
              <div className="bg-purple-50 rounded-lg p-3 text-center border-2 border-purple-200">
                <div className="text-2xl font-bold text-purple-600">{progress.completed_milestones}</div>
                <div className="text-xs text-gray-600 font-semibold">✅ Done</div>
              </div>
              <div className="bg-orange-50 rounded-lg p-3 text-center border-2 border-orange-200">
                <div className="text-2xl font-bold text-orange-600">
                  {progress.total_milestones - progress.completed_milestones}
                </div>
                <div className="text-xs text-gray-600 font-semibold">📋 Remaining</div>
              </div>
              <div className="bg-blue-50 rounded-lg p-3 text-center border-2 border-blue-200">
                <div className="text-2xl font-bold text-blue-600">{progress.current_stage}</div>
                <div className="text-xs text-gray-600 font-semibold">📍 Current</div>
              </div>
              <div className="bg-green-50 rounded-lg p-3 text-center border-2 border-green-200">
                <div className="text-2xl font-bold text-green-600">{progress.total_milestones}</div>
                <div className="text-xs text-gray-600 font-semibold">🎯 Total</div>
              </div>
            </div>

            {/* Progress Timeline */}
            <div className="mt-4 pt-4 border-t border-gray-200">
              <div className="flex items-center gap-2 text-sm">
                <span className="font-semibold text-gray-700">Timeline:</span>
                <span className="text-gray-600">
                  Started {new Date(progress.started_at).toLocaleDateString()}
                </span>
                {progress.last_updated && (
                  <>
                    <span className="text-gray-400">•</span>
                    <span className="text-gray-600">
                      Last updated {new Date(progress.last_updated).toLocaleDateString()}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 mb-6">
            <button
              onClick={() => setActiveTab("roadmap")}
              className={`px-6 py-3 rounded-lg font-semibold transition-all ${
                activeTab === "roadmap"
                  ? "bg-purple-600 text-white shadow-lg"
                  : "bg-white text-gray-700 hover:bg-gray-50"
              }`}
            >
              🗺️ Roadmap
            </button>
            <button
              onClick={() => setActiveTab("playground")}
              disabled={!selectedMilestone}
              className={`px-6 py-3 rounded-lg font-semibold transition-all ${
                activeTab === "playground" && selectedMilestone
                  ? "bg-purple-600 text-white shadow-lg"
                  : selectedMilestone
                  ? "bg-white text-gray-700 hover:bg-gray-50"
                  : "bg-gray-200 text-gray-400 cursor-not-allowed"
              }`}
            >
              💻 Code Playground
            </button>
          </div>

          {/* Content */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Roadmap Panel */}
            {activeTab === "roadmap" && (
              <div className="lg:col-span-2">
                <div className="bg-white rounded-xl shadow-lg p-6 space-y-6">
                  {progress.milestones.length === 0 ? (
                    <div className="text-center py-12">
                      <div className="text-6xl mb-4">🚀</div>
                      <h3 className="text-xl font-bold text-gray-800 mb-2">Ready to Start Building!</h3>
                      <p className="text-gray-600 mb-4">Your milestones will appear here once you begin working.</p>
                    </div>
                  ) : (
                    Object.entries(groupedMilestones).map(([stage, milestones]) => {
                      const stageCompleted = milestones.filter(m => m.is_completed).length;
                      const stageTotal = milestones.length;
                      const stageProgress = (stageCompleted / stageTotal) * 100;
                      
                      return (
                        <div key={stage} className="border-l-4 border-purple-500 pl-4">
                          <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                              <span className="bg-purple-100 text-purple-600 px-3 py-1 rounded-full text-sm font-bold">
                                {stage}
                              </span>
                              <span className="text-sm text-gray-600 font-medium">
                                {stageCompleted}/{stageTotal} tasks completed
                              </span>
                            </div>
                            <div className="text-right">
                              <div className="text-sm font-bold text-purple-600">
                                {Math.round(stageProgress)}%
                              </div>
                              <div className="w-24 bg-gray-200 rounded-full h-2 mt-1">
                                <div
                                  className="bg-purple-600 h-2 rounded-full transition-all"
                                  style={{ width: `${stageProgress}%` }}
                                ></div>
                              </div>
                            </div>
                          </div>
                          <div className="space-y-3">
                            {milestones.map((milestone, idx) => (
                              <div
                                key={milestone.id}
                                className={`bg-gray-50 rounded-lg p-4 border-2 transition-all cursor-pointer hover:shadow-md ${
                                  milestone.is_completed
                                    ? "border-green-400 bg-green-50"
                                    : "border-gray-200 hover:border-purple-300"
                                } ${
                                  selectedMilestone?.id === milestone.id
                                    ? "ring-2 ring-purple-500 border-purple-500"
                                    : ""
                                }`}
                                onClick={() => {
                                  setSelectedMilestone(milestone);
                                  setActiveTab("playground");
                                }}
                              >
                                <div className="flex items-start justify-between">
                                  <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-2">
                                      <div className="relative">
                                        <input
                                          type="checkbox"
                                          checked={milestone.is_completed}
                                          onChange={() => handleMilestoneToggle(milestone)}
                                          onClick={(e) => e.stopPropagation()}
                                          className="w-6 h-6 text-purple-600 rounded focus:ring-purple-500 cursor-pointer"
                                        />
                                        {milestone.is_completed && (
                                          <span className="absolute inset-0 flex items-center justify-center text-white pointer-events-none">
                                            ✓
                                          </span>
                                        )}
                                      </div>
                                      <div className="flex-1">
                                        <h4 className="font-bold text-gray-800 flex items-center gap-2">
                                          <span className="text-purple-600">#{milestone.milestone_number}</span>
                                          {milestone.title}
                                          {milestone.is_completed && (
                                            <span className="text-green-600 text-lg">✓</span>
                                          )}
                                        </h4>
                                      </div>
                                      {milestone.code_snippets.length > 0 && (
                                        <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded font-semibold">
                                          💾 {milestone.code_snippets.length}
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-sm text-gray-600 ml-9 mb-2">{milestone.description}</p>
                                    <div className="flex items-center gap-4 ml-9 text-xs">
                                      <span className="bg-gray-200 text-gray-700 px-2 py-1 rounded font-medium">
                                        ⏱️ {milestone.duration}
                                      </span>
                                      {milestone.is_completed && milestone.completed_at && (
                                        <span className="bg-green-100 text-green-700 px-2 py-1 rounded font-medium">
                                          ✅ {new Date(milestone.completed_at).toLocaleDateString()}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedMilestone(milestone);
                                      setActiveTab("playground");
                                    }}
                                    className="px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-semibold hover:bg-purple-700 transition-all shadow-md hover:shadow-lg"
                                  >
                                    💻 Code
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* Code IDE Panel */}
            {activeTab === "playground" && selectedMilestone && (
              <div className="lg:col-span-2 h-[calc(100vh-300px)]">
                <div className="bg-white rounded-xl shadow-lg p-4 mb-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xl font-bold text-gray-800 mb-1">
                        {selectedMilestone.title}
                      </h3>
                      <p className="text-gray-600 text-sm">{selectedMilestone.description}</p>
                    </div>
                    <button
                      onClick={() => setActiveTab("roadmap")}
                      className="text-purple-600 hover:text-purple-800 text-sm font-semibold px-4 py-2 bg-purple-50 rounded-lg hover:bg-purple-100 transition-all"
                    >
                      ← Back to Roadmap
                    </button>
                  </div>
                </div>
                <div className="h-[calc(100vh-400px)] min-h-[600px]">
                  <CodeIDE
                    milestoneId={selectedMilestone.id}
                    language={getLanguageFromTechStack()}
                    initialCode={
                      selectedMilestone.code_snippets && selectedMilestone.code_snippets.length > 0
                        ? selectedMilestone.code_snippets[0].code_content
                        : ""
                    }
                    onSave={() => {
                      fetchProgress();
                      toast.success("💾 Code saved to milestone!");
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default ProjectWorkspace;

