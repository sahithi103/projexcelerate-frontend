import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

const Navbar = () => {
  const navigate = useNavigate();
  const [showDropdown, setShowDropdown] = useState(false);
  const [user, setUser] = useState({ username: "", email: "" });

  useEffect(() => {
    const username = localStorage.getItem("username");
    const email = localStorage.getItem("email");
    setUser({ username, email });
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("userForm");
    localStorage.removeItem("username");
    localStorage.removeItem("email");

    toast.success("Logged out successfully");
    navigate("/login");
  };

  const displayName =
    user.username?.length > 0
      ? user.username
      : user.email?.split("@")[0] || "User";

  return (
    <nav className="bg-gradient-to-r from-indigo-600 to-purple-600 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          
          {/* Logo */}
          <div className="flex items-center">
            <h1
              className="text-2xl font-bold text-white cursor-pointer hover:text-purple-200 transition"
              onClick={() => navigate("/dashboard")}
            >
              🚀 ProjeXcelerate
            </h1>
          </div>

          {/* Navigation Items */}
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate("/dashboard")}
              className="text-white hover:bg-white/20 px-4 py-2 rounded-lg transition-all font-medium"
            >
              🏠 Dashboard
            </button>

            <button
              onClick={() => navigate("/saved-projects")}
              className="text-white hover:bg-white/20 px-4 py-2 rounded-lg transition-all font-medium"
            >
              ⭐ Saved Projects
            </button>

            <button
              onClick={() => navigate("/gamification")}
              className="text-white hover:bg-white/20 px-4 py-2 rounded-lg transition-all font-medium"
            >
              🏆 Progress
            </button>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowDropdown(!showDropdown)}
                className="flex items-center gap-2 bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-full font-medium transition-all transform hover:scale-105 shadow-md"
              >
                <img
                  src={`https://ui-avatars.com/api/?name=${encodeURIComponent(
                    displayName
                  )}&background=random`}
                  alt="profile"
                  className="w-8 h-8 rounded-full border border-white"
                />
                <span className="hidden sm:block">Hi, {displayName}</span>
              </button>

              {showDropdown && (
                <div className="absolute right-0 mt-2 w-40 bg-white rounded-xl shadow-lg py-2 z-50">
                  <button
                    onClick={() => navigate("/profile")}
                    className="block w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-100"
                  >
                    My Profile
                  </button>
                  <button
                    onClick={handleLogout}
                    className="block w-full text-left px-4 py-2 text-red-600 hover:bg-gray-100"
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
