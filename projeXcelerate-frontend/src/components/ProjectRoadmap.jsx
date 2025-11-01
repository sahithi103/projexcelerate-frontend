import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import API from "../utils/api";

function ProjectRoadmap({ project, onClose }) {
  const [loading, setLoading] = useState(true);
  const [roadmap, setRoadmap] = useState(null);

  useEffect(() => {
    const generate = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) {
          toast.error("Please login again");
          onClose();
          return;
        }

        const techStack = (project.tech_stack || "").split(",").map(t => t.trim()).filter(Boolean);

        const payload = {
          project_name: project.project,
          description: project.description || "",
          domain: project.domain_preference || "General",
          tech_stack: project.tech_stack || "",
          difficulty: project.skill_level || "Intermediate",
          duration: project.preferred_duration || project.time_estimate || "2-3 months",
          match_score: project.score || 0,
          user_profile: {
            skill_level: (project.skill_level || "intermediate").toLowerCase(),
            learning_style: "practical",
            time_commitment: "moderate",
            programming_languages: techStack,
            prior_experience: "",
            learning_goals: "Build and deploy this project",
            strengths: "",
            weaknesses: "",
            deadline: null
          }
        };

        const res = await API.post(
          "/projects/generate-roadmap",
          payload,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        setRoadmap(res.data.roadmap);
      } catch (err) {
        toast.error("Failed to generate roadmap");
        console.error(err);
        onClose();
      } finally {
        setLoading(false);
      }
    };

    generate();
  }, [project, onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose}></div>
      <div className="relative bg-white w-full max-w-4xl max-h-[85vh] overflow-y-auto rounded-2xl shadow-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-bold text-purple-900">Roadmap: {project.project}</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800">✕</button>
        </div>

        {loading && (
          <div className="py-16 text-center">
            <div className="inline-block animate-spin rounded-full h-10 w-10 border-t-4 border-b-4 border-purple-600 mb-3"></div>
            <p className="text-purple-700 font-medium">Generating roadmap...</p>
          </div>
        )}

        {!loading && roadmap && (
          <div className="space-y-6">
            {roadmap.roadmap_summary && (
              <div className="bg-purple-50 p-4 rounded-lg">
                <div className="font-semibold text-purple-800 mb-1">Summary</div>
                <div className="text-sm text-purple-900">
                  <span className="mr-4">Weeks: {roadmap.roadmap_summary.total_weeks}</span>
                  <span>Total Hours: {roadmap.roadmap_summary.total_hours}</span>
                </div>
                {Array.isArray(roadmap.roadmap_summary.key_outcomes) && (
                  <ul className="mt-2 list-disc list-inside text-sm text-purple-900">
                    {roadmap.roadmap_summary.key_outcomes.map((o, i) => (
                      <li key={i}>{o}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {Array.isArray(roadmap.weeks) && roadmap.weeks.map((w, idx) => (
              <div key={idx} className="border rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="font-bold text-gray-900">Week {w.week_number}: {w.title}</div>
                  <div className="text-xs text-gray-500">Focus: {w.focus_area}</div>
                </div>
                {w.time_breakdown && (
                  <div className="text-xs text-gray-600 mb-2">
                    Learning: {w.time_breakdown.learning}h · Coding: {w.time_breakdown.coding}h · Review: {w.time_breakdown.review}h
                  </div>
                )}
                {Array.isArray(w.tasks) && (
                  <div className="space-y-2">
                    {w.tasks.map((t, i) => (
                      <div key={i} className="bg-gray-50 p-3 rounded">
                        <div className="text-sm font-semibold text-gray-800">Task {t.task_number}: {t.description}</div>
                        <div className="text-xs text-gray-600">Est: {t.estimated_hours}h · Difficulty: {t.difficulty}</div>
                        <div className="text-xs text-gray-600">Success: {t.success_criteria}</div>
                        {Array.isArray(t.tools_needed) && (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {t.tools_needed.map((tool, k) => (
                              <span key={k} className="text-[10px] bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">{tool}</span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {w.resources && (
                  <div className="mt-3 grid md:grid-cols-3 gap-3">
                    <div>
                      <div className="text-xs font-semibold text-gray-700 mb-1">Videos</div>
                      <ul className="space-y-1">
                        {Array.isArray(w.resources.videos) && w.resources.videos.map((r, i) => (
                          <li key={i} className="text-xs"><a className="text-blue-600 hover:underline" href={r.url} target="_blank" rel="noreferrer">{r.title}</a></li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-gray-700 mb-1">Articles</div>
                      <ul className="space-y-1">
                        {Array.isArray(w.resources.articles) && w.resources.articles.map((r, i) => (
                          <li key={i} className="text-xs"><a className="text-blue-600 hover:underline" href={r.url} target="_blank" rel="noreferrer">{r.title}</a></li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-gray-700 mb-1">GitHub Repos</div>
                      <ul className="space-y-1">
                        {Array.isArray(w.resources.github_repos) && w.resources.github_repos.map((r, i) => (
                          <li key={i} className="text-xs"><a className="text-blue-600 hover:underline" href={r.url} target="_blank" rel="noreferrer">{r.name}</a></li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {Array.isArray(w.mentor_tips) && (
                  <div className="mt-3 bg-green-50 p-3 rounded text-xs text-green-800">
                    {w.mentor_tips.map((tip, i) => (<div key={i}>• {tip}</div>))}
                  </div>
                )}
              </div>
            ))}

            {roadmap.portfolio_guide && (
              <div className="bg-indigo-50 p-4 rounded-lg">
                <div className="font-semibold text-indigo-800 mb-2">Portfolio Guide</div>
                {Array.isArray(roadmap.portfolio_guide.readme_sections) && (
                  <div className="text-xs text-indigo-900 mb-2">README: {roadmap.portfolio_guide.readme_sections.join(", ")}</div>
                )}
                {Array.isArray(roadmap.portfolio_guide.resume_bullets) && (
                  <ul className="list-disc list-inside text-xs text-indigo-900">
                    {roadmap.portfolio_guide.resume_bullets.map((b, i) => (<li key={i}>{b}</li>))}
                  </ul>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default ProjectRoadmap;


