import { useState, useContext } from "react";
import { Logo } from "../assets";
import { useNavigate } from "react-router-dom";
import { userContext } from "../context/UserContext";

import { BACKEND_URL } from "../config/api";
import LoadingScreen from "../components/LoadingScreen";
export default function Register(){

    const [name,setName]=useState('');
    const [email,setEmail]=useState('');
    const [password,setPassword]=useState('');
    const [confirmPassword,setConPass]=useState('');
    const [role, setRole]= useState('');
    const [errorMsg, setErrorMsg] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const navigate = useNavigate();
    const { setUser, fetchUser, loginUser } = useContext(userContext) || {};

    const handleSubmit=async(e)=>{
        if (e && e.preventDefault) e.preventDefault();

        if(!name || !name.trim()){
            setErrorMsg("Please enter your full name.");
            alert("Please enter your full name.");
            return;
        }

        // Email regex verification
        const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        if(!email || !email.trim()){
            setErrorMsg("Please enter your email address.");
            alert("Please enter your email address.");
            return;
        }

        if(!emailRegex.test(email.trim())){
            setErrorMsg("Invalid email format. Please enter a valid email address (e.g. user@example.com).");
            alert("Invalid email format. Please enter a valid email address (e.g. user@example.com).");
            return;
        }

        // Password length: minimum 4, maximum 8
        if(!password){
            setErrorMsg("Please enter a password.");
            alert("Please enter a password.");
            return;
        }

        if(password.length < 4 || password.length > 8){
            setErrorMsg("Password must be between 4 and 8 characters long.");
            alert("Password must be between 4 and 8 characters long.");
            return;
        }

        if(password !== confirmPassword){
            setErrorMsg("Passwords do not match. Please verify and try again.");
            alert("Passwords do not match. Please verify and try again.");
            return;
        }

        if(!role){
            setErrorMsg("Please select whether you want to register as a Client or Freelancer.");
            alert("Please select whether you want to register as a Client or Freelancer.");
            return;
        }

        setErrorMsg("");
        setIsLoading(true);

        try {
            const res = await fetch(`${BACKEND_URL}/register/user`,{
                method:'POST',
                headers:{'content-type':'application/json'},
                body:JSON.stringify({
                    username: name.trim(),
                    email: email.trim(),
                    password: password,
                    role: role,
                })
            });

            const data = await res.json();

            if(res.ok) {
                const token = data.tkn || data.token;
                // Clear any data from previous accounts
                localStorage.clear();
                sessionStorage.clear();

                const registeredUser = (Array.isArray(data.user) ? data.user[0] : data.user) || data;

                if (loginUser && token) {
                    await loginUser(token, registeredUser);
                } else {
                    if (token) {
                        localStorage.setItem("userid", token);
                        localStorage.setItem("token", token);
                    }
                    if (setUser) {
                        setUser(registeredUser);
                    }
                    if (fetchUser) {
                        fetchUser(token);
                    }
                }

                alert("🎉 Account created successfully! Redirecting directly to your dashboard...");

                // Directly move to the dashboard based on role
                const userRole = (registeredUser?.role || role || "").toLowerCase();
                if (userRole === "client") {
                    navigate('/app/clientdashboard');
                } else {
                    navigate('/app');
                }
            } else {
                const message = data?.message || "Registration failed. Please try again.";
                setErrorMsg(message);
                alert(message);
            }
        } catch (err) {
            console.error("Registration error:", err);
            setErrorMsg("Network error during registration. Please try again.");
            alert("Network error during registration. Please try again.");
        } finally {
            setIsLoading(false);
        }
    }

    return(
        <div class="registration-page">
        {isLoading && (
            <LoadingScreen
                variant="overlay"
                title="Creating your account..."
                subtitle="Setting up your Freelance Hub workspace"
            />
        )}

        <div class="registration-container">

            {/* <!-- Left Branding Section --> */}
            <div class="branding-section">

                {/* <img src="../src/assets/Logo.jpeg" alt="Freelance Hub Logo" class="brand-logo"/> */}
                <img src={Logo} alt="Freelance Hub Logo" class="brand-logo"/>

                <h1>FREELANCE <span>HUB</span></h1>

                <p class="tagline">
                    WORK FREELY. GROW LIMITLESS.
                </p>

                <div class="brand-line"></div>

                <p class="brand-description">
                    Connect with talented freelancers, discover exciting
                    opportunities, and grow your career with Freelance Hub.
                </p>

            </div>


            {/* <!-- Registration Form --> */}
            <div class="form-section">

                <div class="form-wrapper">

                    <div class="form-heading">
                        <h2>Create Account</h2>
                        <p>Join Freelance Hub and start your journey today.</p>
                    </div>

                    <form>

                        {/* <!-- Full Name --> */}
                        <div className="form-group">

                            <label htmlFor="fullName">
                                Full Name
                            </label>

                            <div className="input-box">
                                <span className="input-icon">👤</span>

                                <input
                                    type="text"
                                    value={name}
                                    onChange={(e)=>setName(e.target.value)}
                                    id="fullName"
                                    name="fullName"
                                    placeholder="Enter your full name"
                                    required
                                />
                            </div>

                        </div>


                        {/* <!-- Email --> */}
                        <div className="form-group">

                            <label htmlFor="email">
                                Email Address
                            </label>

                            <div className="input-box">
                                <span className="input-icon">
                                    <i className="fa-regular fa-envelope"></i>
                                </span>

                                <input
                                    type="email"
                                    id="email"
                                    value={email}
                                    onChange={(e)=>setEmail(e.target.value)}
                                    name="email"
                                    placeholder="Enter your email address"
                                    required
                                />
                            </div>

                        </div>


                        {/* <!-- Password --> */}
                        <div className="form-group">

                            <label htmlFor="password">
                                Password (4-8 characters)
                            </label>

                            <div className="input-box">
                                <span className="input-icon">🔒</span>

                                <input
                                    type="password"
                                    id="password"
                                    value={password}
                                    onChange={(e)=>setPassword(e.target.value)}
                                    name="password"
                                    placeholder="Create a password (4-8 characters)"
                                    required
                                    minLength="4"
                                    maxLength="8"
                                />
                            </div>

                        </div>


                        {/* <!-- Confirm Password --> */}
                        <div className="form-group">

                            <label htmlFor="confirmPassword">
                                Confirm Password
                            </label>

                            <div className="input-box">
                                <span className="input-icon">🔒</span>

                                <input
                                    type="password"
                                    id="confirmPassword"
                                    name="confirmPassword"
                                    value={confirmPassword}
                                    onChange={(e)=>setConPass(e.target.value)}
                                    placeholder="Confirm your password (4-8 characters)"
                                    required
                                    minLength="4"
                                    maxLength="8"
                                />
                            </div>

                        </div>


                        {/* <!-- Register As --> */}
                        <div class="role-section">

                            <label class="role-title">
                                Register As
                            </label>

                            <div class="role-options">

                                <label class="role-option">

                                    <input
                                        type="radio"
                                        name="role"
                                        
                                        onChange={(e)=>setRole(e.target.value)}
                                        value="client"
                                        required
                                    />

                                    <span class="custom-radio"></span>

                                    <span class="role-text">
                                        Client
                                    </span>

                                </label>


                                <label class="role-option">

                                    <input
                                        type="radio"
                                        name="role"
                                        value="freelancer"
                                        onChange={(e)=>setRole(e.target.value)}
                                    />

                                    <span class="custom-radio"></span>

                                    <span class="role-text">
                                        Freelancer
                                    </span>

                                </label>

                            </div>

                        </div>

                        {/* <!-- Inline Error Display --> */}
                        {errorMsg && (
                            <div style={{ color: "#ef4444", fontSize: "12px", marginBottom: "14px", background: "#fef2f2", padding: "8px 12px", borderRadius: "6px", border: "1px solid #fecaca", display: "flex", alignItems: "center", gap: "6px" }}>
                                <i className="fa-solid fa-triangle-exclamation"></i>
                                <span>{errorMsg}</span>
                            </div>
                        )}

                        {/* <!-- Register Button --> */}
                        <button type="button" onClick={handleSubmit} disabled={isLoading} class="register-btn">
                            {isLoading ? "Creating Account..." : <>Create Account <span>→</span></>}
                        </button>


                        {/* <!-- Login --> */}
                        <div class="login-text">
                            Already have an account?
                            <span class='login-eff'  onClick={() => navigate('/login')}>Login</span>
                        </div>

                    </form>

                </div>

            </div>

        </div>

    </div>
    )
}