import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import axios from "axios";

function PremiumProjectCard({ project, index, onProjectSaved }) {
  const navigate = useNavigate();
  const [isExpanded, setIsExpanded] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  
  // Check if project is already saved on mount
  useEffect(() => {
    checkSavedStatus();
  }, [project.project]);
  
  const checkSavedStatus = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;
      
      const encodedProjectName = encodeURIComponent(project.project);
      const response = await axios.get(
        `http://localhost:8000/projects/saved/check/${encodedProjectName}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );
      
      setIsSaved(response.data.is_saved);
    } catch (error) {
      // Silently fail if check fails
      console.error("Error checking saved status:", error);
    }
  };

  // Calculate resume weight stars based on match score
  const getResumeWeight = (score) => {
    if (score > 2.5) return { stars: 5, label: 'Exceptional' };
    if (score > 2.0) return { stars: 4, label: 'High' };
    if (score > 1.5) return { stars: 3, label: 'Good' };
    if (score > 1.0) return { stars: 2, label: 'Moderate' };
    return { stars: 1, label: 'Basic' };
  };

  const resumeWeight = getResumeWeight(project.score);

  // Copy resume bullet to clipboard
  const copyResumeBullet = () => {
    const bullet = project.resume_bullet || 
      `Built ${project.project} using ${project.tech_stack}, demonstrating expertise in ${project.domain_preference}.`;
    
    navigator.clipboard.writeText(bullet);
    toast.success("📋 Resume bullet copied to clipboard!");
  };

  // Handle save project - NOW SAVES TO BACKEND
  const handleSave = async () => {
    setIsSaving(true);
    
    try {
      const token = localStorage.getItem("token");
      
      const response = await axios.post(
        "http://localhost:8000/projects/save",
        {
          project_name: project.project,
          description: project.description,
          domain_preference: project.domain_preference || "General",
          tech_stack: project.tech_stack || "N/A",
          skill_level: project.skill_level || "Intermediate",
          preferred_duration: project.preferred_duration || "2-3 months",
          match_score: project.score,
          uniqueness: project.uniqueness || 75,
          notes: null
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json"
          }
        }
      );
      
      toast.success("⭐ Project saved successfully!");
      setIsSaved(true);
      
      // Callback to parent component if provided
      if (onProjectSaved) {
        onProjectSaved(project);
      }
      
    } catch (error) {
      if (error.response?.status === 400) {
        toast.error("Project already saved!");
      } else if (error.response?.status === 401) {
        toast.error("Session expired. Please login again.");
      } else {
        toast.error("Failed to save project. Please try again.");
      }
      console.error("Save project error:", error);
    } finally {
      setIsSaving(false);
    }
  };

  // Handle share
  const handleShare = () => {
    const shareText = `Check out this project idea: ${project.project}\n\n${project.description}\n\nTech Stack: ${project.tech_stack}`;
    
    if (navigator.share) {
      navigator.share({
        title: project.project,
        text: shareText,
      }).catch(() => {
        // Fallback to copy
        navigator.clipboard.writeText(shareText);
        toast.success("🔗 Project details copied to clipboard!");
      });
    } else {
      navigator.clipboard.writeText(shareText);
      toast.success("🔗 Project details copied to clipboard!");
    }
  };

  // Handle start building
  const handleStartBuilding = async () => {
    setIsStarting(true);
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        toast.error("Please login first");
        navigate("/login");
        return;
      }

      console.log("Starting project:", project.project);

      // Prepare roadmap from project data
      let roadmap = [];
      
      if (project.roadmap && Array.isArray(project.roadmap)) {
        // Convert roadmap stages to milestones format
        roadmap = project.roadmap.map((stage, idx) => ({
          stage: stage.stage || (idx === 0 ? "MVP" : idx === 1 ? "Stage 2" : "Stage 3"),
          milestones: [
            {
              title: stage.stage || `Milestone ${idx + 1}`,
              description: stage.description || stage.deliverable || "Complete this milestone",
              duration: stage.duration || project.mvp_breakdown?.mvp?.duration || "1-2 weeks"
            }
          ]
        }));
      } else if (project.mvp_breakdown) {
        // Build roadmap from MVP breakdown
        roadmap = [
          {
            stage: "MVP",
            milestones: [
              {
                title: "Build MVP Core Features",
                description: project.mvp_breakdown.mvp?.deliverable || "Implement core functionality",
                duration: project.mvp_breakdown.mvp?.duration || "2-3 weeks"
              },
              ...(project.mvp_breakdown.mvp?.features || []).slice(0, 2).map((feature, idx) => ({
                title: feature || `MVP Feature ${idx + 1}`,
                description: `Implement ${feature}`,
                duration: "3-5 days"
              }))
            ]
          },
          {
            stage: "Stage 2",
            milestones: [
              {
                title: "Add Enhanced Features",
                description: "Implement additional functionality and optimizations",
                duration: "2-3 weeks"
              },
              ...(project.mvp_breakdown.full_product?.additional_features || []).slice(0, 2).map((feature, idx) => ({
                title: feature || `Feature ${idx + 1}`,
                description: `Add ${feature}`,
                duration: "1 week"
              }))
            ]
          },
          {
            stage: "Stage 3",
            milestones: [
              {
                title: "Polish & Deploy",
                description: "Finalize UI, add documentation, and deploy project",
                duration: "1-2 weeks"
              }
            ]
          }
        ];
      } else {
        // Default roadmap
        roadmap = [
          {
            stage: "MVP",
            milestones: [
              {
                title: "Project Setup",
                description: "Initialize project structure and basic configuration",
                duration: "3-5 days"
              },
              {
                title: "Core Functionality",
                description: "Implement main features and logic",
                duration: "1-2 weeks"
              }
            ]
          },
          {
            stage: "Stage 2",
            milestones: [
              {
                title: "Enhanced Features",
                description: "Add advanced features and optimizations",
                duration: "1-2 weeks"
              }
            ]
          },
          {
            stage: "Stage 3",
            milestones: [
              {
                title: "Testing & Deployment",
                description: "Test thoroughly and deploy to production",
                duration: "1 week"
              }
            ]
          }
        ];
      }

      // Start project tracking
      try {
        await axios.post(
          "http://localhost:8000/projects/start",
          {
            project_name: project.project,
            roadmap: roadmap
          },
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }
        );
        console.log("Project started successfully");
      } catch (startError) {
        // If project already started, that's fine - continue to workspace
        if (startError.response?.status === 409 || 
            startError.response?.data?.message?.includes("already")) {
          console.log("Project already started, continuing...");
        } else {
          console.warn("Error starting project (continuing anyway):", startError);
          // Still navigate even if start fails - workspace will handle it
        }
      }

      // Navigate to workspace
      const encodedName = encodeURIComponent(project.project);
      console.log("Navigating to workspace:", encodedName);
      navigate(`/workspace/${encodedName}`);
      toast.success("🚀 Project workspace opened!");
    } catch (error) {
      console.error("Error in handleStartBuilding:", error);
      toast.error(error.response?.data?.detail || "Failed to start project. Please try again.");
    } finally {
      setIsStarting(false);
    }
  };

  // Handle generate roadmap - navigate to roadmap page
  const handleGenerateRoadmap = () => {
    const encodedName = encodeURIComponent(project.project);
    navigate(`/roadmap/${encodedName}`);
  };

  return (
    <div className="bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden hover:shadow-2xl transition-all duration-300">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-indigo-600 p-5 text-white">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <span className="bg-white/20 px-3 py-1 rounded-full text-xs font-bold">
                Project {index + 1}
              </span>
              <span className={`${
                project.score > 2.5 ? 'bg-yellow-400 text-purple-900' : 'bg-purple-400 text-white'
              } px-3 py-1 rounded-full text-xs font-bold`}>
                {project.score > 2.5 ? '🔥 Top Pick' : '✨ Recommended'}
              </span>
              {project.startup_potential > 70 && (
                <span className="bg-emerald-400 text-white px-3 py-1 rounded-full text-xs font-bold">
                  🚀 Startup Potential
                </span>
              )}
              {project.feasibility && (
                <span className="bg-white/10 text-white/90 px-2 py-1 rounded-full text-xs">
                  ✅ Feasible
                </span>
              )}
              {project.kind && (
                <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                  project.kind.toLowerCase() === 'impact arena'
                    ? 'bg-emerald-400 text-white'
                    : 'bg-orange-400 text-white'
                }`}>
                  {project.kind}
                </span>
              )}
            </div>
            <h3 className="text-xl font-bold leading-tight">
              {project.project}
            </h3>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-6 space-y-4">
        {/* Quick Stats Grid */}
        <div className="grid grid-cols-2 gap-3">
          {/* Domain */}
          <div className="bg-purple-50 p-3 rounded-lg">
            <div className="text-xs text-purple-600 font-semibold mb-1">DOMAIN</div>
            <div className="text-sm font-bold text-purple-900">
              {project.domain_preference || "General"}
            </div>
          </div>

          {/* Difficulty */}
          <div className="bg-blue-50 p-3 rounded-lg">
            <div className="text-xs text-blue-600 font-semibold mb-1">DIFFICULTY</div>
            <div className="text-sm font-bold text-blue-900">
              {project.skill_level || "Intermediate"}
            </div>
          </div>

          {/* Time Estimate */}
          <div className="bg-green-50 p-3 rounded-lg">
            <div className="text-xs text-green-600 font-semibold mb-1">TIME ESTIMATE</div>
            <div className="text-sm font-bold text-green-900">
              {project.time_estimate || project.preferred_duration || "2-3 weeks"}
            </div>
          </div>

          {/* Resume Weight */}
          <div className="bg-yellow-50 p-3 rounded-lg">
            <div className="text-xs text-yellow-600 font-semibold mb-1">RESUME WEIGHT</div>
            <div className="flex items-center gap-1 flex-wrap">
              {[...Array(5)].map((_, i) => (
                <span key={i} className="text-sm">
                  {i < resumeWeight.stars ? '⭐' : '☆'}
                </span>
              ))}
              <span className="text-xs text-yellow-900 font-bold ml-1">
                {resumeWeight.label}
              </span>
            </div>
          </div>
        </div>

        {/* Startup Potential & Effort Meter */}
        <div className="grid grid-cols-2 gap-3">
          {/* Startup Potential */}
          {project.startup_potential !== undefined && (
            <div className="bg-gradient-to-r from-emerald-50 to-teal-50 p-3 rounded-lg border-l-4 border-emerald-500">
              <div className="text-xs font-semibold text-emerald-700 mb-1">🚀 STARTUP POTENTIAL</div>
              <div className="flex items-center gap-2">
                <div className="flex-1 bg-emerald-200 rounded-full h-2">
                  <div 
                    className="bg-gradient-to-r from-emerald-500 to-teal-500 h-2 rounded-full transition-all"
                    style={{ width: `${project.startup_potential}%` }}
                  ></div>
                </div>
                <span className="text-xs font-bold text-emerald-900">
                  {project.startup_potential}%
                </span>
              </div>
              <div className="text-xs text-emerald-700 mt-1 font-semibold">
                {project.startup_potential_label || "Emerging"}
              </div>
            </div>
          )}

          {/* Effort Meter */}
          {project.effort_score !== undefined && (
            <div className="bg-gradient-to-r from-orange-50 to-amber-50 p-3 rounded-lg border-l-4 border-orange-500">
              <div className="text-xs font-semibold text-orange-700 mb-1">⚡ EFFORT METER</div>
              <div className="flex items-center gap-1 mb-1">
                {[...Array(5)].map((_, i) => (
                  <span key={i} className="text-sm">
                    {i < project.effort_score ? '⚡' : '○'}
                  </span>
                ))}
              </div>
              <div className="text-xs text-orange-700 font-semibold">
                {project.effort_label || "Moderate"}
              </div>
            </div>
          )}
        </div>

        {/* Metrics Display */}
        {project.metrics && (
          <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
            <div className="text-xs font-semibold text-gray-700 mb-2">📊 RECOMMENDATION METRICS</div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="text-center">
                <div className="font-bold text-purple-600">{project.metrics.recommendation_accuracy}%</div>
                <div className="text-gray-600">Accuracy</div>
              </div>
              <div className="text-center">
                <div className="font-bold text-blue-600">{project.metrics.recall_score}%</div>
                <div className="text-gray-600">Recall</div>
              </div>
              <div className="text-center">
                <div className="font-bold text-green-600">{project.metrics.business_impact}</div>
                <div className="text-gray-600">Impact</div>
              </div>
            </div>
          </div>
        )}

        {/* Uniqueness Meter */}
        <div className="bg-gradient-to-r from-pink-50 to-purple-50 p-4 rounded-lg">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-purple-700">UNIQUENESS METER</span>
            <span className="text-sm font-bold text-purple-900">
              {project.uniqueness || Math.floor(70 + (project.score * 10))}%
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2.5">
            <div 
              className="bg-gradient-to-r from-purple-600 to-pink-600 h-2.5 rounded-full transition-all duration-500"
              style={{ width: `${project.uniqueness || Math.floor(70 + (project.score * 10))}%` }}
            ></div>
          </div>
          <p className="text-xs text-gray-600 mt-2">
            {(project.uniqueness || 75) > 75 
              ? '🎯 Highly unique vs common GitHub projects' 
              : '✨ Good differentiation from standard projects'}
          </p>
        </div>

        {/* Why it Works */}
        <div className="bg-indigo-50 p-4 rounded-lg">
          <div className="text-xs font-semibold text-indigo-700 mb-2">💡 WHY IT WORKS FOR YOU</div>
          <p className="text-sm text-gray-700 leading-relaxed">
            {project.description || "Demonstrates practical application of modern technologies while solving real-world problems."}
          </p>
        </div>

        {/* Tech Stack */}
        <div>
          <div className="text-xs font-semibold text-gray-700 mb-2">🛠️ TECH STACK</div>
          <div className="flex flex-wrap gap-2">
            {(project.tech_stack || "React, Node.js, Python").split(',').map((tech, idx) => (
              <span
                key={idx}
                className="bg-gradient-to-r from-purple-500 to-indigo-500 text-white px-3 py-1 rounded-full text-xs font-medium"
              >
                {tech.trim()}
              </span>
            ))}
          </div>
        </div>

        {/* Expandable Section */}
        <div className="border-t pt-4">
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="w-full flex items-center justify-between text-purple-600 hover:text-purple-800 font-semibold transition-colors"
          >
            <span className="text-sm">
              {isExpanded ? '📖 Hide Details' : '📖 View Full Details (MVP, Pitch, Interview Qs, Deployment)'}
            </span>
            <svg 
              className={`w-5 h-5 transform transition-transform ${isExpanded ? 'rotate-180' : ''}`}
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {isExpanded && (
            <div className="mt-4 space-y-4" style={{
              animation: 'fadeIn 0.3s ease-out'
            }}>
              {/* MVP vs Full Product Breakdown */}
              {project.mvp_breakdown && (
                <div className="bg-blue-50 p-4 rounded-lg border-l-4 border-blue-500">
                  <div className="text-xs font-semibold text-blue-700 mb-3">🎯 MVP VS FULL PRODUCT</div>
                  <div className="space-y-3">
                    <div>
                      <div className="font-semibold text-sm text-blue-900 mb-1">
                        MVP ({project.mvp_breakdown.mvp.duration})
                      </div>
                      <ul className="text-xs text-gray-700 space-y-1 ml-4 list-disc">
                        {project.mvp_breakdown.mvp.features.map((feat, idx) => (
                          <li key={idx}>{feat}</li>
                        ))}
                      </ul>
                      <div className="text-xs text-blue-700 mt-1 italic">
                        {project.mvp_breakdown.mvp.deliverable}
                      </div>
                    </div>
                    <div className="border-t border-blue-200 pt-2">
                      <div className="font-semibold text-sm text-blue-900 mb-1">
                        Full Product ({project.mvp_breakdown.full_product.duration})
                      </div>
                      <ul className="text-xs text-gray-700 space-y-1 ml-4 list-disc">
                        {project.mvp_breakdown.full_product.additional_features.map((feat, idx) => (
                          <li key={idx}>{feat}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {/* Roadmap */}
              <div>
                <div className="text-xs font-semibold text-gray-700 mb-3">🗺️ PROJECT ROADMAP</div>
                <div className="space-y-2">
                  {(project.roadmap || [
                    { stage: "MVP", description: "Build core functionality with basic features" },
                    { stage: "Stage 2", description: "Add enhanced features and optimizations" },
                    { stage: "Stage 3", description: "Polish UI, add documentation, and deploy" }
                  ]).map((stage, idx) => (
                    <div key={idx} className="flex gap-3">
                      <div className="flex-shrink-0 w-8 h-8 bg-purple-100 text-purple-600 rounded-full flex items-center justify-center font-bold text-sm">
                        {idx + 1}
                      </div>
                      <div className="flex-1">
                        <div className="font-semibold text-sm text-gray-800">
                          {stage.stage} {stage.duration && `(${stage.duration})`}
                        </div>
                        <div className="text-xs text-gray-600">{stage.description}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* What Recruiters See */}
              {project.recruiter_preview && (
                <div className="bg-indigo-50 p-4 rounded-lg border-l-4 border-indigo-500">
                  <div className="text-xs font-semibold text-indigo-700 mb-2">👔 WHAT RECRUITERS SEE</div>
                  <div className="space-y-2 text-xs">
                    <div>
                      <span className="font-semibold text-gray-700">Tech Stack: </span>
                      <span className="text-gray-600">
                        {project.recruiter_preview.tech_stack_highlights.join(', ')}
                      </span>
                    </div>
                    <div>
                      <span className="font-semibold text-gray-700">Domain: </span>
                      <span className="text-gray-600">{project.recruiter_preview.domain_relevance}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-gray-700">Skill Level: </span>
                      <span className="text-gray-600">{project.recruiter_preview.skill_demonstration}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-gray-700">Resume Value: </span>
                      <span className={`font-bold ${
                        project.recruiter_preview.resume_value === 'High' ? 'text-green-600' :
                        project.recruiter_preview.resume_value === 'Medium' ? 'text-blue-600' : 'text-gray-600'
                      }`}>
                        {project.recruiter_preview.resume_value}
                      </span>
                    </div>
                    <div className="text-gray-700 italic mt-2">
                      {project.recruiter_preview.impact}
                    </div>
                  </div>
                </div>
              )}

              {/* Startup Pitch Template */}
              {project.pitch_template && project.startup_potential > 50 && (
                <div className="bg-emerald-50 p-4 rounded-lg border-l-4 border-emerald-500">
                  <div className="text-xs font-semibold text-emerald-700 mb-2">💼 STARTUP PITCH ANGLE</div>
                  <div className="space-y-2 text-xs">
                    <div>
                      <span className="font-semibold text-gray-700">Problem: </span>
                      <span className="text-gray-600">{project.pitch_template.problem}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-gray-700">Solution: </span>
                      <span className="text-gray-600">{project.pitch_template.solution}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-gray-700">Target: </span>
                      <span className="text-gray-600">{project.pitch_template.target_audience}</span>
                    </div>
                    <div className="mt-2">
                      <span className="font-semibold text-gray-700">Market: </span>
                      <span className="text-gray-600">{project.pitch_template.market_opportunity}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Interview Questions */}
              {project.interview_questions && (
                <div className="bg-yellow-50 p-4 rounded-lg border-l-4 border-yellow-500">
                  <div className="text-xs font-semibold text-yellow-700 mb-2">🎤 COMMON INTERVIEW QUESTIONS</div>
                  <ul className="space-y-1.5 text-xs text-gray-700">
                    {project.interview_questions.slice(0, 5).map((q, idx) => (
                      <li key={idx} className="flex gap-2">
                        <span className="text-yellow-600 font-bold">Q{idx + 1}:</span>
                        <span>{q}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Deployment Guidance */}
              {project.deployment_guidance && (
                <div className="bg-cyan-50 p-4 rounded-lg border-l-4 border-cyan-500">
                  <div className="text-xs font-semibold text-cyan-700 mb-2">🚀 DEPLOYMENT GUIDANCE</div>
                  <div className="space-y-2 text-xs">
                    <div>
                      <span className="font-semibold text-gray-700">Recommended: </span>
                      <span className="text-gray-600">
                        {project.deployment_guidance.recommended.platform} 
                        ({project.deployment_guidance.recommended.difficulty}, {project.deployment_guidance.recommended.cost})
                      </span>
                    </div>
                    {project.deployment_guidance.alternatives.length > 0 && (
                      <div>
                        <span className="font-semibold text-gray-700">Alternatives: </span>
                        <span className="text-gray-600">
                          {project.deployment_guidance.alternatives.map(a => a.platform).join(', ')}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Sample Resume Bullet */}
              <div className="bg-green-50 p-4 rounded-lg border-l-4 border-green-500">
                <div className="text-xs font-semibold text-green-700 mb-2">✍️ SAMPLE RESUME BULLET</div>
                <p className="text-sm text-gray-700 leading-relaxed italic">
                  "{project.resume_bullet || 
                    `Built ${project.project} using ${project.tech_stack || 'modern tech stack'}, demonstrating expertise in ${project.domain_preference || 'software development'}.`}"
                </p>
                <button 
                  onClick={copyResumeBullet}
                  className="mt-2 text-xs text-green-600 hover:text-green-800 font-semibold flex items-center gap-1 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                  Copy to clipboard
                </button>
              </div>

              {/* Dataset Sources */}
              {project.dataset_sources && (
                <div className="bg-gray-50 p-3 rounded-lg text-xs">
                  <span className="font-semibold text-gray-700">📚 Data Source: </span>
                  <span className="text-gray-600">{project.dataset_sources}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2 pt-2 flex-wrap">
          <button 
            onClick={handleStartBuilding}
            disabled={isStarting}
            className={`flex-1 ${
              isStarting 
                ? 'bg-gray-400 cursor-not-allowed' 
                : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:shadow-lg transform hover:scale-105'
            } text-white py-3 rounded-lg font-semibold transition-all`}
          >
            {isStarting ? '⏳ Starting...' : '🚀 Start Building'}
          </button>
          <button 
            onClick={handleSave}
            disabled={isSaving || isSaved}
            className={`flex-1 ${
              isSaving || isSaved 
                ? 'bg-gray-400 cursor-not-allowed' 
                : 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:shadow-lg transform hover:scale-105'
            } text-white py-3 rounded-lg font-semibold transition-all`}
          >
            {isSaving ? '⏳ Saving...' : isSaved ? '✅ Already Saved' : '⭐ Save Project'}
          </button>
          <button 
            onClick={handleGenerateRoadmap}
            className="flex-1 bg-white text-purple-600 border border-purple-200 hover:bg-purple-50 py-3 rounded-lg font-semibold transition-all"
          >
            🗺️ Generate Roadmap
          </button>
          <button 
            onClick={handleShare}
            className="px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 py-3 rounded-lg font-semibold transition-all"
          >
            🔗
          </button>
        </div>
      </div>

      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
}

export default PremiumProjectCard;