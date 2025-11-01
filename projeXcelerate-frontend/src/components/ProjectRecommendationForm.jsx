import React, { useState } from "react";

function ProjectRecommendationForm() {
  const [formData, setFormData] = useState({
    tech_stack: [],
    interest_area: "",
    skill_level: "",
    preferred_duration: "",
    collaboration_type: "",
    goal_of_project: "",
    domain_preference: ""
  });

  const [recommendations, setRecommendations] = useState([]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleTechStack = (e) => {
    setFormData({ ...formData, tech_stack: e.target.value.split(",") });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch("http://127.0.0.1:8000/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!response.ok) throw new Error("API error");

      const data = await response.json();
      setRecommendations(data.recommendations || []);
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="p-4 rounded-xl shadow bg-white">
      <h2 className="text-xl font-bold mb-4">Project Recommendation Form</h2>
      <form onSubmit={handleSubmit} className="grid gap-3">
        <input className="border p-2 rounded" name="interest_area" placeholder="Interest Area" onChange={handleChange} />
        <input className="border p-2 rounded" name="skill_level" placeholder="Skill Level" onChange={handleChange} />
        <input className="border p-2 rounded" name="preferred_duration" placeholder="Preferred Duration" onChange={handleChange} />
        <input className="border p-2 rounded" name="collaboration_type" placeholder="Collaboration Type" onChange={handleChange} />
        <input className="border p-2 rounded" name="goal_of_project" placeholder="Goal of Project" onChange={handleChange} />
        <input className="border p-2 rounded" name="domain_preference" placeholder="Domain Preference" onChange={handleChange} />
        <input className="border p-2 rounded" placeholder="Tech Stack (comma separated)" onChange={handleTechStack} />
        <button type="submit" className="bg-blue-600 text-white py-2 px-4 rounded">Get Recommendations</button>
      </form>

      {recommendations.length > 0 && (
        <div className="mt-6">
          <h3 className="text-lg font-semibold mb-2">Top Recommendations:</h3>
          <ul className="list-disc pl-6">
            {recommendations.map((rec, idx) => (
              <li key={idx}>
                {rec[0]} <span className="text-gray-500">(Confidence: {rec[1].toFixed(2)})</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default ProjectRecommendationForm;
