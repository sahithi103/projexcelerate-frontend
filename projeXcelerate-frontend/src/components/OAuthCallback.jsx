import React, { useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import toast from "react-hot-toast";

const OAuthCallback = () => {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    handleOAuthCallback();
  }, []);

  const handleOAuthCallback = () => {
    try {
      // Log everything for debugging
      console.log("=== OAuth Callback Debug ===");
      console.log("Full URL:", window.location.href);
      console.log("Search:", window.location.search);
      console.log("Hash:", window.location.hash);
      console.log("Location state:", location.state);
      
      const params = new URLSearchParams(window.location.search);
      const token = params.get("token");
      const errorParam = params.get("error");

      console.log("Extracted token:", token);
      console.log("Extracted error:", errorParam);

      if (errorParam) {
        console.error("OAuth failed with error:", errorParam);
        toast.error("Google login failed. Please try again.");
        navigate("/login");
        return;
      }

      if (!token) {
        console.error("❌ No token found in URL params!");
        console.log("Available params:", Array.from(params.entries()));
        toast.error("No authentication token received.");
        navigate("/login");
        return;
      }

      // Store token
      localStorage.setItem("token", token);
      console.log("✅ Token stored successfully");
      
      // Clear any previous form data
      localStorage.removeItem("userForm");

      toast.success("✅ Logged in with Google successfully!");
      
      // Small delay to ensure storage completes
      setTimeout(() => {
        navigate("/dashboard");
      }, 100);
      
    } catch (error) {
      console.error("❌ OAuth callback error:", error);
      toast.error("Failed to complete Google login.");
      navigate("/login");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-100 via-purple-100 to-pink-100 flex items-center justify-center">
      <div className="text-center">
        <div className="inline-block animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-purple-600 mb-4"></div>
        <p className="text-2xl text-purple-600 font-medium">
          Completing Google login...
        </p>
        <p className="text-gray-600 mt-2">Please wait a moment...</p>
      </div>
    </div>
  );
};

export default OAuthCallback;