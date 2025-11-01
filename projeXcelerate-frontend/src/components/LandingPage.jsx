import { Link } from "react-router-dom";

const LandingPage = () => {
  return (
    <div className="min-h-screen bg-softBg flex flex-col items-center justify-center px-4">
      <h1 className="text-4xl md:text-5xl font-bold text-primary mb-4 text-center">
        Welcome to ProjeXcelerate 🚀
      </h1>
      <p className="text-lg md:text-xl text-gray-700 mb-8 max-w-xl text-center">
        Your personalized project idea generator and career companion — powered by AI + MLOps.
      </p>

      <div className="flex space-x-4">
        <Link to="/login">
          <button className="bg-primary hover:bg-indigo-700 text-white font-semibold py-2 px-6 rounded-xl transition">
            Log In
          </button>
        </Link>
        <Link to="/signup">
          <button className="bg-accent hover:bg-fuchsia-700 text-white font-semibold py-2 px-6 rounded-xl transition">
            Sign Up
          </button>
        </Link>
      </div>
    </div>
  );
};

export default LandingPage;
