import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "./Navbar";
import toast from "react-hot-toast";
import axios from "axios";

const SavedProjects = () => {
  const navigate = useNavigate();
  const [savedProjects, setSavedProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingNotes, setEditingNotes] = useState(null);
  const [notesText, setNotesText] = useState("");
  const [sortBy, setSortBy] = useState("saved_at"); // saved_at, match_score, project_name
  const [filterDomain, setFilterDomain] = useState("all");
  const token = localStorage.getItem("token");

  // Fetch saved projects on mount
  useEffect(() => {
    if (!token) {
      toast.error("Please login first");
      navigate("/login");
      return;
    }
    fetchSavedProjects();
  }, [token, navigate]);

  const fetchSavedProjects = async () => {
    setLoading(true);
    try {
      const response = await axios.get("http://localhost:8000/projects/saved", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setSavedProjects(response.data.saved_projects || []);
    } catch (error) {
      if (error.response?.status === 401) {
        toast.error("Session expired. Please login again.");
        navigate("/login");
      } else {
        toast.error("Failed to load saved projects");
      }
      console.error("Error fetching saved projects:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (projectId, projectName) => {
    if (!confirm(`Remove "${projectName}" from saved projects?`)) {
      return;
    }

    try {
      await axios.delete(`http://localhost:8000/projects/saved/${projectId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      
      // Update local state
      setSavedProjects(savedProjects.filter(p => p.id !== projectId));
      toast.success("Project removed from saved list");
    } catch (error) {
      toast.error("Failed to remove project");
      console.error("Delete error:", error);
    }
  };

  const handleEditNotes = (project) => {
    setEditingNotes(project.id);
    setNotesText(project.notes || "");
  };

  const handleSaveNotes = async (projectId) => {
    try {
      await axios.put(
        `http://localhost:8000/projects/saved/${projectId}/notes`,
        { notes: notesText || null },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json"
          }
        }
      );
      
      // Update local state
      setSavedProjects(savedProjects.map(p => 
        p.id === projectId ? { ...p, notes: notesText } : p
      ));
      
      setEditingNotes(null);
      setNotesText("");
      toast.success("Notes saved successfully!");
    } catch (error) {
      toast.error("Failed to save notes");
      console.error("Save notes error:", error);
    }
  };

  const handleCancelEdit = () => {
    setEditingNotes(null);
    setNotesText("");
  };

  // Get unique domains for filter
  const uniqueDomains = [...new Set(savedProjects.map(p => p.domain_preference))];
  
  // Filter and sort projects
  const filteredAndSortedProjects = savedProjects
    .filter(p => filterDomain === "all" || p.domain_preference === filterDomain)
    .sort((a, b) => {
      if (sortBy === "match_score") return b.match_score - a.match_score;
      if (sortBy === "project_name") return a.project_name.localeCompare(b.project_name);
      // Default: saved_at (newest first)
      return new Date(b.saved_at) - new Date(a.saved_at);
    });

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-gradient-to-br from-indigo-100 via-purple-100 to-pink-100 px-4 py-10">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="mb-10">
            <h1 className="text-5xl font-bold text-purple-900 mb-3">
              ⭐ My Saved Projects
            </h1>
            <p className="text-xl text-gray-700">
              Your collection of favorite project ideas
            </p>
          </div>

          {/* Loading State */}
          {loading && (
            <div className="text-center py-20">
              <div className="inline-block animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-purple-600 mb-4"></div>
              <p className="text-2xl text-purple-600 font-medium">
                Loading your saved projects...
              </p>
            </div>
          )}

          {/* Empty State */}
          {!loading && savedProjects.length === 0 && (
            <div className="text-center py-20 bg-white rounded-3xl shadow-xl">
              <div className="text-8xl mb-6">📂</div>
              <h3 className="text-3xl font-bold text-gray-700 mb-3">
                No Saved Projects Yet
              </h3>
              <p className="text-gray-600 text-lg mb-6">
                Start exploring and save projects that interest you!
              </p>
              <button
                onClick={() => navigate("/dashboard")}
                className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-8 py-4 rounded-xl font-bold text-lg hover:shadow-xl transition-all transform hover:scale-105"
              >
                🚀 Discover Projects
              </button>
            </div>
          )}

          {/* Saved Projects Grid */}
          {!loading && savedProjects.length > 0 && (
            <>
              <div className="mb-6 bg-white p-4 rounded-xl shadow-md">
                <div className="flex items-center justify-between mb-4">
                  <p className="text-gray-700 font-medium">
                    Total Saved: <span className="text-purple-600 font-bold">{savedProjects.length}</span> projects
                  </p>
                  <button
                    onClick={() => navigate("/dashboard")}
                    className="text-purple-600 hover:text-purple-800 font-semibold underline"
                  >
                    + Add More Projects
                  </button>
                </div>
                
                {/* Filters */}
                <div className="flex gap-4 items-center flex-wrap">
                  <div className="flex items-center gap-2">
                    <label className="text-sm font-semibold text-gray-700">Sort by:</label>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    >
                      <option value="saved_at">Newest First</option>
                      <option value="match_score">Match Score (High to Low)</option>
                      <option value="project_name">Project Name (A-Z)</option>
                    </select>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <label className="text-sm font-semibold text-gray-700">Filter:</label>
                    <select
                      value={filterDomain}
                      onChange={(e) => setFilterDomain(e.target.value)}
                      className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    >
                      <option value="all">All Domains</option>
                      {uniqueDomains.map(domain => (
                        <option key={domain} value={domain}>{domain}</option>
                      ))}
                    </select>
                  </div>
                  
                  {filterDomain !== "all" && (
                    <span className="text-sm text-gray-600">
                      Showing {filteredAndSortedProjects.length} of {savedProjects.length}
                    </span>
                  )}
                </div>
              </div>

              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredAndSortedProjects.map((project) => (
                  <div
                    key={project.id}
                    className="bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden hover:shadow-2xl transition-all duration-300"
                  >
                    {/* Card Header */}
                    <div className="bg-gradient-to-r from-purple-600 to-indigo-600 p-4 text-white">
                      <h3 className="text-lg font-bold">
                        {project.project_name}
                      </h3>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="bg-yellow-400 text-purple-900 px-2 py-1 rounded-full text-xs font-bold">
                          Score: {project.match_score.toFixed(2)}
                        </span>
                        <span className="bg-white/20 px-2 py-1 rounded-full text-xs font-bold">
                          {project.uniqueness}% Unique
                        </span>
                      </div>
                    </div>

                    {/* Card Body */}
                    <div className="p-4 space-y-3">
                      <p className="text-sm text-gray-700 leading-relaxed">
                        {project.description}
                      </p>

                      {/* Stats */}
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="bg-purple-50 p-2 rounded">
                          <div className="text-purple-600 font-semibold">Domain</div>
                          <div className="text-gray-800">{project.domain_preference}</div>
                        </div>
                        <div className="bg-blue-50 p-2 rounded">
                          <div className="text-blue-600 font-semibold">Level</div>
                          <div className="text-gray-800">{project.skill_level}</div>
                        </div>
                      </div>

                      {/* Tech Stack */}
                      <div>
                        <div className="text-xs font-semibold text-gray-600 mb-1">Tech Stack</div>
                        <div className="flex flex-wrap gap-1">
                          {project.tech_stack.split(',').slice(0, 3).map((tech, idx) => (
                            <span
                              key={idx}
                              className="bg-gradient-to-r from-purple-500 to-indigo-500 text-white px-2 py-0.5 rounded-full text-xs"
                            >
                              {tech.trim()}
                            </span>
                          ))}
                          {project.tech_stack.split(',').length > 3 && (
                            <span className="text-xs text-gray-500">
                              +{project.tech_stack.split(',').length - 3} more
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Notes Section */}
                      <div className="pt-2 border-t">
                        {editingNotes === project.id ? (
                          <div className="space-y-2">
                            <textarea
                              value={notesText}
                              onChange={(e) => setNotesText(e.target.value)}
                              placeholder="Add your notes here..."
                              className="w-full p-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
                              rows="3"
                            />
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleSaveNotes(project.id)}
                                className="flex-1 bg-purple-600 hover:bg-purple-700 text-white py-1.5 rounded-lg text-sm font-semibold transition-all"
                              >
                                💾 Save
                              </button>
                              <button
                                onClick={handleCancelEdit}
                                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-700 py-1.5 rounded-lg text-sm font-semibold transition-all"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div>
                            {project.notes ? (
                              <div className="bg-yellow-50 p-2 rounded text-xs text-gray-700 mb-2">
                                <strong>📝 Notes:</strong> {project.notes}
                              </div>
                            ) : (
                              <button
                                onClick={() => handleEditNotes(project)}
                                className="text-xs text-purple-600 hover:text-purple-800 font-semibold"
                              >
                                + Add Notes
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Saved Date */}
                      <div className="text-xs text-gray-500 pt-2">
                        Saved on {new Date(project.saved_at).toLocaleDateString()}
                      </div>

                      {/* Action Buttons */}
                      <div className="flex gap-2 pt-2">
                        <button
                          onClick={() => {
                            const details = `Project: ${project.project_name}\n\nDescription: ${project.description}\n\nTech Stack: ${project.tech_stack}\n\nDomain: ${project.domain_preference}`;
                            navigator.clipboard.writeText(details);
                            toast.success("Project details copied!");
                          }}
                          className="flex-1 bg-purple-100 hover:bg-purple-200 text-purple-700 py-2 rounded-lg text-sm font-semibold transition-all"
                        >
                          📋 Copy
                        </button>
                        {editingNotes !== project.id && (
                          <button
                            onClick={() => handleEditNotes(project)}
                            className="px-4 bg-yellow-100 hover:bg-yellow-200 text-yellow-700 py-2 rounded-lg text-sm font-semibold transition-all"
                            title="Edit Notes"
                          >
                            📝
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(project.id, project.project_name)}
                          className="px-4 bg-red-100 hover:bg-red-200 text-red-700 py-2 rounded-lg text-sm font-semibold transition-all"
                        >
                          🗑️
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
};

export default SavedProjects;