import { useState } from "react";

function UserForm({ onSubmit, loading }) {
  // Initial empty state
  const initialFormData = {
    tech_stack: "",
    interest_area: "",
    skill_level: "",
    domain_preference: "",
    preferred_duration: "",
    goal_of_project: "",
    collaboration_type: ""
  };

  // Load from localStorage ONLY if it exists (for convenience during same session)
  const storedData = localStorage.getItem("userForm");
  const [formData, setFormData] = useState(
    storedData ? JSON.parse(storedData) : initialFormData
  );

  const handleChange = (e) => {
    const updatedForm = { ...formData, [e.target.name]: e.target.value };
    setFormData(updatedForm);
    // Save to localStorage for convenience (survives page refresh)
    localStorage.setItem("userForm", JSON.stringify(updatedForm));
  };

  const handleClear = () => {
    setFormData(initialFormData);
    localStorage.removeItem("userForm");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Prepare payload
    const payload = {
      tech_stack: formData.tech_stack.split(",").map((t) => t.trim()).filter(t => t),
      interest_area: formData.interest_area,
      skill_level: formData.skill_level,
      preferred_duration: formData.preferred_duration,
      collaboration_type: formData.collaboration_type,
      goal_of_project: formData.goal_of_project,
      domain_preference: formData.domain_preference
    };

    // Call the parent's submit handler (from Dashboard)
    if (onSubmit) {
      await onSubmit(payload);
    }
  };

  return (
    <div className="space-y-6">
      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block font-medium text-gray-700 mb-1">
            Tech Stack <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            name="tech_stack"
            value={formData.tech_stack}
            onChange={handleChange}
            placeholder="e.g. React, Python, Node.js"
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition"
            required
          />
          <p className="text-xs text-gray-500 mt-1">Separate multiple technologies with commas</p>
        </div>

        <div>
          <label className="block font-medium text-gray-700 mb-1">
            Interest Area <span className="text-red-500">*</span>
          </label>
          <select
            name="interest_area"
            value={formData.interest_area}
            onChange={handleChange}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition"
            required
          >
            <option value="">--Select--</option>
            <option value="AI/ML">AI/ML</option>
            <option value="Web Development">Web Development</option>
            <option value="Cybersecurity">Cybersecurity</option>
            <option value="IoT">IoT</option>
            <option value="Blockchain">Blockchain</option>
            <option value="AR/VR">AR/VR</option>
            <option value="Data Science">Data Science</option>
            <option value="Mobile Development">Mobile Development</option>
          </select>
        </div>

        <div>
          <label className="block font-medium text-gray-700 mb-1">
            Skill Level <span className="text-red-500">*</span>
          </label>
          <select
            name="skill_level"
            value={formData.skill_level}
            onChange={handleChange}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition"
            required
          >
            <option value="">--Select--</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
        </div>

        <div>
          <label className="block font-medium text-gray-700 mb-1">
            Domain Preference <span className="text-red-500">*</span>
          </label>
          <select
            name="domain_preference"
            value={formData.domain_preference}
            onChange={handleChange}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition"
            required
          >
            <option value="">--Select--</option>
            <option value="Healthcare">Healthcare</option>
            <option value="Finance">Finance</option>
            <option value="Education">Education</option>
            <option value="E-commerce">E-commerce</option>
            <option value="Agriculture">Agriculture</option>
            <option value="Environment">Environment</option>
            <option value="CareerTech">CareerTech</option>
            <option value="Logistics">Logistics</option>
            <option value="Energy">Energy</option>
            <option value="Social Media">Social Media</option>
            <option value="Government">Government</option>
            <option value="Entertainment">Entertainment</option>
          </select>
        </div>

        <div>
          <label className="block font-medium text-gray-700 mb-1">
            Preferred Duration <span className="text-red-500">*</span>
          </label>
          <select
            name="preferred_duration"
            value={formData.preferred_duration}
            onChange={handleChange}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition"
            required
          >
            <option value="">--Select--</option>
            <option value="1 month">1 month</option>
            <option value="1.5 months">1.5 months</option>
            <option value="2 months">2 months</option>
            <option value="2.5 months">2.5 months</option>
            <option value="3 months">3 months</option>
            <option value="3.5 months">3.5 months</option>
          </select>
        </div>

        <div>
          <label className="block font-medium text-gray-700 mb-1">
            Goal of Project <span className="text-red-500">*</span>
          </label>
          <select
            name="goal_of_project"
            value={formData.goal_of_project}
            onChange={handleChange}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition"
            required
          >
            <option value="">--Select--</option>
            <option value="Portfolio">Portfolio</option>
            <option value="Resume Project">Resume Project</option>
            <option value="Learning">Learning</option>
            <option value="Startup">Startup Idea</option>
            <option value="Research">Research</option>
            <option value="Social Impact">Social Impact</option>
          </select>
        </div>

        <div>
          <label className="block font-medium text-gray-700 mb-1">
            Collaboration Type <span className="text-red-500">*</span>
          </label>
          <select
            name="collaboration_type"
            value={formData.collaboration_type}
            onChange={handleChange}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition"
            required
          >
            <option value="">--Select--</option>
            <option value="Solo">Solo</option>
            <option value="Team">Team</option>
          </select>
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            disabled={loading}
            className={`flex-1 ${
              loading
                ? "bg-gray-400 cursor-not-allowed"
                : "bg-indigo-600 hover:bg-indigo-700"
            } text-white px-6 py-3 rounded-lg font-semibold transition-all transform hover:scale-105 shadow-md`}
          >
            {loading ? "🔮 Generating Ideas..." : "✨ Generate Project Ideas"}
          </button>
          
          <button
            type="button"
            onClick={handleClear}
            disabled={loading}
            className="px-6 py-3 bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            🗑️ Clear
          </button>
        </div>
      </form>
    </div>
  );
}

export default UserForm;