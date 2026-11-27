import React, { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Logo } from "../assets";
import { useAppContext } from "../context/AppContext";
import { userContext } from "../context/UserContext";

import { BACKEND_URL } from "../config/api";
import LoadingScreen from "../components/LoadingScreen";
export default function Login() {
    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [errorMsg, setErrorMsg] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const { dispatch } = useAppContext() || {};
    const { setUser, fetchUser, loginUser } = useContext(userContext) || {};

    const handleSubmit = async (e) => {
        if (e && e.preventDefault) e.preventDefault();

        // Email regex verification
        const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

        if (!email || !email.trim()) {
            setErrorMsg("Please enter your email address.");
            alert("Please enter your email address.");
            return;
        }

        if (!emailRegex.test(email.trim())) {
            setErrorMsg("Invalid email format. Please enter a valid email address (e.g. user@example.com).");
            alert("Invalid email format. Please enter a valid email address (e.g. user@example.com).");
            return;
        }

        if (!password) {
            setErrorMsg("Please enter your password.");
            alert("Please enter your password.");
            return;
        }

        // Password length: minimum 4, maximum 8
        if (password.length < 4 || password.length > 8) {
            setErrorMsg("Password must be between 4 and 8 characters long.");
            alert("Password must be between 4 and 8 characters long.");
            return;
        }

        setErrorMsg("");
        setIsLoading(true);

        try {
            const login = await fetch(`${BACKEND_URL}/user/login`, {
                method: 'post',
                headers: { "content-type": "application/json" },
                body: JSON.stringify({
                    email: email.trim().toLowerCase(),
                    password: password,
                })
            });

            const status = login?.status;
            const res = await login.json();

            if (status === 200) {
                // Ensure all previous account data from storage is completely clean
                localStorage.clear();
                sessionStorage.clear();

                const token = res.tkn;
                const loggedInUser = (Array.isArray(res.user) ? res.user[0] : res.user) || {};

                if (loginUser) {
                    await loginUser(token, loggedInUser);
                } else {
                    localStorage.setItem("userid", token);
                    localStorage.setItem("token", token);
                    if (setUser) setUser(loggedInUser);
                    if (fetchUser) await fetchUser(token);
                }

                if (dispatch) {
                    dispatch({
                        type: "LOGIN_SUCCESS",
                        payload: { token: token, user: loggedInUser }
                    });
                }

                // Redirect to the appropriate role-based dashboard
                const role = (loggedInUser?.role || "").toLowerCase();
                if (role === "client") {
                    navigate('/app/clientdashboard');
                } else {
                    navigate('/app');
                }
            } else {
                const message = res?.message || "Login unsuccessful. Please check your credentials.";
                setErrorMsg(message);
                alert(message);
            }
        } catch (err) {
            console.error("Login request error:", err);
            setErrorMsg("Network error during login. Please try again.");
            alert("Network error during login. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };



    return (
        <div className="login-page">
            {isLoading && (
                <LoadingScreen
                    variant="overlay"
                    title="Signing you in..."
                    subtitle="Authenticating your Freelance Hub account"
                />
            )}
            {/* LEFT BRANDING SECTION */}
            <div className="left-section">
                <div className="brand-content">
                    <img src={Logo} alt="Freelance Hub Logo" className="logo" />

                    <h1>
                        FREELANCE <span>HUB</span>
                    </h1>

                    <div className="tagline">
                        WORK FREELY. &nbsp;GROW LIMITLESS.
                    </div>

                    <div className="blue-line"></div>

                    <p>
                        Connect with talented freelancers, discover exciting
                        opportunities, and grow your career with Freelance Hub.
                    </p>
                </div>
            </div>

            {/* RIGHT FORM SECTION */}
            <div className="right-section">
                <div className="login-form">
                    <h2>Welcome Back</h2>
                    <p className="subtitle">
                        Login to your Freelance Hub account
                    </p>

                    <form >
                        {/* EMAIL */}
                        <div className="form-group">
                            <label htmlFor="email">Email Address</label>
                            <div className="input-box">
                                <span className="input-icon email-icon">
                                    <i className="fa-regular fa-envelope"></i>
                                </span>
                                <input
                                    type="email"
                                    id="email"
                                    name="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="Enter your email address"
                                    required
                                />
                            </div>
                        </div>

                        {/* PASSWORD */}
                        <div className="form-group">
                            <label htmlFor="password">Password</label>
                            <div className="input-box">
                                <span className="input-icon password-icon">🔒</span>
                                <input
                                    type="password"
                                    id="password"
                                    name="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Enter your password (4-8 chars)"
                                    required
                                    minLength="4"
                                    maxLength="8"
                                />
                            </div>
                        </div>

                        {/* INLINE ERROR FEEDBACK */}
                        {errorMsg && (
                            <div style={{ color: "#ef4444", fontSize: "12px", marginBottom: "12px", background: "#fef2f2", padding: "8px 12px", borderRadius: "6px", border: "1px solid #fecaca", display: "flex", alignItems: "center", gap: "6px" }}>
                                <i className="fa-solid fa-triangle-exclamation"></i>
                                <span>{errorMsg}</span>
                            </div>
                        )}

                        {/* FORGOT PASSWORD */}
                        <div className="forgot-password">
                            <a href="#forgot">Forgot Password?</a>
                        </div>

                        {/* LOGIN BUTTON */}
                        <button
                            onClick={handleSubmit}
                            type="button"
                            disabled={isLoading}
                            className="login-btn">
                            {isLoading ? "Logging in..." : <>Login <span>→</span></>}
                        </button>

                        {/* CREATE ACCOUNT */}
                        <div className="register-link">
                            Don't have an account?{" "}
                            <span
                                onClick={() => navigate('/registration')}
                                className="create-account-btn"
                            >
                                Create Account
                            </span>
                        </div>

                        {/* ADMIN PORTAL ACCESS */}
                        {/* <div style={{ marginTop: "16px", textAlign: "center", fontSize: "12px", color: "#94a3b8" }}>
                            Are you an administrator?{" "}
                            <span
                                onClick={() => navigate('/admin/login')}
                                style={{ color: "#0284c7", fontWeight: 600, cursor: "pointer", textDecoration: "underline" }}
                            >
                                Admin Login
                            </span>
                        </div> */}
                    </form>
                </div>
            </div>
        </div>
    );
}