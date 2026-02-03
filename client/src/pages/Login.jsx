import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "../Login.css";

const Login = () => {
  const navigate = useNavigate();
  const [loginType, setLoginType] = useState("household");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = () => {
    // TODO: API validation
    if (loginType === "household") {
      navigate("/household");
    } else {
      navigate("/municipal");
    }
  };

  return (
    <div className="login-container">
      {/* Icon */}
      <div className="login-icon">🗑️</div>

      {/* Header */}
      <div className="login-header">
        <h1>Smart Bin Monitor</h1>
        <p className="login-subtitle">Intelligent Waste Management System</p>
      </div>

      {/* Login Card */}
      <div className="login-card">
        {/* Sign In Title */}
        <h2 style={{ margin: "0 0 24px 0", fontSize: "20px", fontWeight: "600", color: "#1a1a1a" }}>
          Sign In
        </h2>

        {/* Login Type Toggle */}
        <label className="form-section-title">Login As</label>
        <div className="login-type-toggle">
          <button
            className={`toggle-btn ${loginType === "household" ? "active" : ""}`}
            onClick={() => setLoginType("household")}
          >
            Household
          </button>
          <button
            className={`toggle-btn ${loginType === "municipal" ? "active" : ""}`}
            onClick={() => setLoginType("municipal")}
          >
            Municipal
          </button>
        </div>

        {/* Email Input */}
        <div className="form-group">
          <label>Email Address</label>
          <div className="input-wrapper">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="2" y="4" width="20" height="16" rx="2" />
              <path d="m22 7-10 5L2 7" />
            </svg>
            <input
              type="email"
              placeholder="your.email@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
        </div>

        {/* Password Input */}
        <div className="form-group">
          <label>Password</label>
          <div className="input-wrapper">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        </div>

        {/* Sign In Button */}
        <button className="signin-btn" onClick={handleLogin}>
          Sign In
        </button>

      </div>
      

      {/* Footer */}
      <footer className="login-footer">
        Powered by Smart Waste Solutions © 2026
      </footer>
    </div>
  );
};

export default Login;
