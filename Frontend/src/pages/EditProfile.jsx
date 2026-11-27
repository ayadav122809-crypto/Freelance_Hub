import React, { useContext, useEffect, useState } from "react";
import { data, useNavigate } from "react-router-dom";
import { Logo } from "../assets";
import { userContext } from "../context/UserContext";
import { useAppContext } from "../context/AppContext";

import { BACKEND_URL } from "../config/api";
import LoadingScreen from "../components/LoadingScreen";
export default function EditProfile() {
    const navigate = useNavigate();

    const { user, setUser, setUpdate, fetchUser, fetchFreelancers } = useContext(userContext);

    // const {setUserUpdated}=useAppContext();




    // if (user.role === "client") {
    //     return (
    //         <>
    //             <div className="form-group">
    //                 <label htmlFor="fullName">Full Name</label>
    //                 <div className="input-box">
    //                     <span className="input-icon">
    //                         <i className="fa-regular fa-user"></i>
    //                     </span>
    //                     <input
    //                         type="text"
    //                         id="fullName"
    //                         name="username"
    //                         // value={formData?.username}
    //                         onChange={handleChange}
    //                         required
    //                     />
    //                 </div>
    //             </div>

    //             <div className="form-group">
    //                 <label htmlFor="email">Email Address</label>
    //                 <div className="input-box">
    //                     <span className="input-icon">
    //                         <i className="fa-regular fa-envelope"></i>
    //                     </span>
    //                     <input
    //                         type="email"
    //                         id="email"
    //                         name="email"
    //                         // value={formData?.email}
    //                         onChange={handleChange}
    //                         placeholder="Enter your email address"
    //                     />
    //                 </div>
    //             </div>

    //             <div className="form-group">
    //                 <label htmlFor="jobTitle">Professional Title</label>
    //                 <div className="input-box">
    //                     <span className="input-icon">
    //                         <i className="fa-solid fa-briefcase"></i>
    //                     </span>
    //                     <input
    //                         type="text"
    //                         id="jobTitle"
    //                         name="domain"
    //                         value={formData?.userdomain}
    //                         onChange={handleChange}
    //                         required
    //                     />
    //                 </div>
    //             </div>

    //             <div className="form-group">
    //                 <label htmlFor="location">Location</label>
    //                 <div className="input-box">
    //                     <span className="input-icon">
    //                         <i className="fa-solid fa-location-dot"></i>
    //                     </span>
    //                     <input
    //                         type="text"
    //                         id="location"
    //                         name="location"
    //                         value={formData?.userlocation}
    //                         onChange={handleChange}
    //                         required
    //                     />
    //                 </div>
    //             </div>

    //             <div className="form-group">
    //                 <label htmlFor="languages">Languages</label>
    //                 <div className="input-box">
    //                     <span className="input-icon">
    //                         <i className="fa-solid fa-language"></i>
    //                     </span>
    //                     <input
    //                         type="text"
    //                         id="languages"
    //                         name="languages"
    //                         value={formData.languages}
    //                         onChange={handleChange}
    //                         required
    //                     />
    //                 </div>
    //             </div>


    //             <div className="form-group">
    //                 <label htmlFor="about">About Me</label>
    //                 <div className="textarea-box about-box">
    //                     <span className="textarea-icon">
    //                         <i className="fa-regular fa-file-lines"></i>
    //                     </span>
    //                     <textarea
    //                         id="about"
    //                         name="about"
    //                         value={formData?.userdescription}
    //                         onChange={handleChange}
    //                         rows={3}
    //                         required
    //                     ></textarea>
    //                 </div>
    //             </div>

    //         </>
    //     );
    // } else {
    //     return (
    //         <>
    //             <div className="form-group">
    //                 <label htmlFor="fullName">Full Name</label>
    //                 <div className="input-box">
    //                     <span className="input-icon">
    //                         <i className="fa-regular fa-user"></i>
    //                     </span>
    //                     <input
    //                         type="text"
    //                         id="fullName"
    //                         name="username"
    //                         value={formData?.username}
    //                         onChange={handleChange}
    //                         required
    //                     />
    //                 </div>
    //             </div>

    //             <div className="form-group">
    //                 <label htmlFor="email">Email Address</label>
    //                 <div className="input-box">
    //                     <span className="input-icon">
    //                         <i className="fa-regular fa-envelope"></i>
    //                     </span>
    //                     <input
    //                         type="email"
    //                         id="email"
    //                         name="email"
    //                         value={formData?.email}
    //                         onChange={handleChange}
    //                         placeholder="Enter your email address"
    //                     />
    //                 </div>
    //             </div>

    //             <div className="form-group">
    //                 <label htmlFor="jobTitle">Professional Title</label>
    //                 <div className="input-box">
    //                     <span className="input-icon">
    //                         <i className="fa-solid fa-briefcase"></i>
    //                     </span>
    //                     <input
    //                         type="text"
    //                         id="jobTitle"
    //                         name="domain"
    //                         value={formData?.userdomain}
    //                         onChange={handleChange}
    //                         required
    //                     />
    //                 </div>
    //             </div>

    //             <div className="form-group">
    //                 <label htmlFor="location">Location</label>
    //                 <div className="input-box">
    //                     <span className="input-icon">
    //                         <i className="fa-solid fa-location-dot"></i>
    //                     </span>
    //                     <input
    //                         type="text"
    //                         id="location"
    //                         name="location"
    //                         value={formData?.userlocation}
    //                         onChange={handleChange}
    //                         required
    //                     />
    //                 </div>
    //             </div>

    //             <div className="form-group">
    //                 <label htmlFor="languages">Languages</label>
    //                 <div className="input-box">
    //                     <span className="input-icon">
    //                         <i className="fa-solid fa-language"></i>
    //                     </span>
    //                     <input
    //                         type="text"
    //                         id="languages"
    //                         name="languages"
    //                         value={formData.languages}
    //                         onChange={handleChange}
    //                         required
    //                     />
    //                 </div>
    //             </div>

    //             <div className="form-group">
    //                 <label htmlFor="skills">Skills</label>
    //                 <div className="input-box">
    //                     <span className="input-icon">
    //                         <i className="fa-solid fa-code"></i>
    //                     </span>
    //                     <input
    //                         type="text"
    //                         id="skills"
    //                         name="skills"
    //                         value={formData?.userskills}
    //                         onChange={handleChange}
    //                         required
    //                     />
    //                 </div>
    //             </div>


    //             <div className="form-group">
    //                 <label htmlFor="about">About Me</label>
    //                 <div className="textarea-box about-box">
    //                     <span className="textarea-icon">
    //                         <i className="fa-regular fa-file-lines"></i>
    //                     </span>
    //                     <textarea
    //                         id="about"
    //                         name="about"
    //                         value={formData?.userdescription}
    //                         onChange={handleChange}
    //                         rows={3}
    //                         required
    //                     ></textarea>
    //                 </div>
    //             </div>

    //             <div className="form-group">
    //                 <label htmlFor="skills">Experience</label>
    //                 <div className="input-box">
    //                     <span className="input-icon">
    //                         <i className="fa-solid fa-briefcase"></i>

    //                     </span>
    //                     <input
    //                         type="text"
    //                         id="skills"
    //                         name="skills"
    //                         value={formData?.userskills}
    //                         onChange={handleChange}
    //                         required
    //                     />
    //                 </div>
    //             </div>

    //             <div className="form-group">
    //                 <label htmlFor="skills">Services</label>
    //                 <div className="input-box">
    //                     <span className="input-icon">
    //                         <i className="fa-solid fa-briefcase"></i>

    //                     </span>
    //                     <input
    //                         type="text"
    //                         id="skills"
    //                         name="skills"
    //                         value={formData?.userskills}
    //                         onChange={handleChange}
    //                         required
    //                     />
    //                 </div>
    //             </div>

    //         </>
    //     );
    // }


    // const [user, setUser] = useState({});
    // useEffect(() => {
    //     let userid = localStorage.getItem("userid");

    //         fetch(`http://localhost:4000/users/${userid}`)
    //         .then(res => res.json())
    //         .then(data => {setUser(data[0]); //console.log(data);
    //         })
    //         .catch(err => console.log(err)
    //         )


    //     }, [])

    //     useEffect(()=>{},[user])
    // console.log(user);

    // Form state initialized with exact values from screenshot
    // const [formData, setFormData] = useState({
    //     fullName: user? user.username:'test',
    //     email: user? user.email:'',
    //     accountType: user?user.role:"", // 'client' | 'freelancer'
    //     jobTitle: user?user.domain:'',
    //     location: user?user.location:'',
    //     fixedBudget: "45000",
    //     languages: "English, Hindi",
    //     skills: user?user.skills:'',
    //     about: user?user.description:'',
    //     newPassword:user?user.experience:'',
    //     confirmPassword: user?user.profileImg:''
    // });

    const [formData, setFormData] = useState({
        username: "",
        email: "",
        domain: "",
        location: "",
        languages: "",
        description: "",
        skills: "",
        services: "",
        experience: "",
        hourlyRate: "",
        phone: "",
        company: "",
        website: "",
        role: "freelancer",
        _id: ""
    });

    useEffect(() => {
        if (user && Object.keys(user).length > 0) {
            setFormData({
                ...user,
                username: user.username || "",
                email: user.email || "",
                domain: user.domain || "",
                location: user.location || "",
                languages: user.languages || "",
                description: user.description || "",
                experience: user.experience || "",
                hourlyRate: user.hourlyRate !== undefined && user.hourlyRate !== null ? user.hourlyRate : "",
                phone: user.phone || "",
                company: user.company || "",
                website: user.website || "",
                role: user.role || "freelancer",
                _id: user._id || "",
                skills: Array.isArray(user.skills) ? user.skills.join(", ") : (user.skills || ""),
                services: Array.isArray(user.services) ? user.services.join(", ") : (user.services || "")
            });
        }
    }, [user]);

    const [profile, setProfile] = useState(null);
    const [toastMessage, setToastMessage] = useState("");
    const [isSaving, setIsSaving] = useState(false);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    const handleRoleSelect = (role) => {
        setFormData((prev) => ({
            ...prev,
            role: role,
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (formData.newPassword && formData.newPassword !== formData.confirmPassword) {
            setToastMessage("Passwords do not match!");
            setTimeout(() => setToastMessage(""), 3000);
            return;
        }

        const userData = new FormData();
        const targetId = formData?._id || user?._id;
        if (targetId) userData.append('_id', targetId);
        if (formData?.username) userData.append('username', formData.username);
        if (formData?.email) userData.append('email', formData.email);
        if (formData?.password) userData.append('password', formData.password);
        if (formData?.role) userData.append('role', formData.role);
        if (formData?.domain !== undefined) userData.append('domain', formData.domain);
        if (formData?.location !== undefined) userData.append('location', formData.location);
        if (formData?.languages !== undefined) userData.append('languages', formData.languages);
        if (formData?.description !== undefined) userData.append('description', formData.description);
        if (formData?.experience !== undefined) userData.append('experience', formData.experience);
        if (formData?.hourlyRate !== undefined && formData?.hourlyRate !== "") userData.append('hourlyRate', formData.hourlyRate);
        if (formData?.phone !== undefined) userData.append('phone', formData.phone);
        if (formData?.company !== undefined) userData.append('company', formData.company);
        if (formData?.website !== undefined) userData.append('website', formData.website);
        if (formData?.skills !== undefined) userData.append('skills', formData.skills);
        if (formData?.services !== undefined) userData.append('services', formData.services);
        if (profile) userData.append('pfp', profile);

        console.log("Submitting user data:", formData);

        setIsSaving(true);
        try {
            const activeToken = localStorage.getItem("userid") || localStorage.getItem("token");
            const res = await fetch(`${BACKEND_URL}/users/update`, {
                method: "POST",
                headers: activeToken ? { Authorization: `Bearer ${activeToken}` } : {},
                body: userData
            });
            const data = await res.json();
            console.log("Update response:", data);

            if (res.ok && data?.updateUser) {
                setUser(data.updateUser);
                if (data.tkn) {
                    localStorage.setItem("userid", data.tkn);
                    localStorage.setItem("token", data.tkn);
                }
                setUpdate("user updated " + Date.now());
                if (fetchUser) fetchUser(data.tkn);
                if (fetchFreelancers) fetchFreelancers();

                setToastMessage("Profile updated successfully!");
                setTimeout(() => {
                    setToastMessage("");
                    navigate(user?.role === "client" ? "/app/clientprofile" : "/app/freelancerprofile");
                }, 1200);
            } else {
                setToastMessage(data?.message || "Failed to update profile");
                setTimeout(() => setToastMessage(""), 3000);
            }
        } catch(err) {
            console.error("Profile update error:", err);
            setToastMessage("Error updating profile. Please try again.");
            setTimeout(() => setToastMessage(""), 3000);
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <main className="main-content">
            {toastMessage && (
                <div className="edit-profile-toast">
                    <i className="fa-solid fa-circle-check"></i>
                    <span>{toastMessage}</span>
                </div>
            )}

            {/* PAGE HEADER */}
            <div className="edit-profile-page-header">
                <h1>Edit Profile</h1>
                <p>Update your professional profile and account information.</p>
            </div>

            {/* EDIT PROFILE CARD */}
            <div className="edit-profile-card">
                {/* LEFT BRANDING */}
                <div className="branding-section">
                    <img src={Logo} alt="Freelance Hub" className="brand-logo" />

                    <h2>
                        FREELANCE <span>HUB</span>
                    </h2>

                    <p className="tagline">
                        WORK FREELY. GROW LIMITLESS.
                    </p>

                    <div className="brand-line"></div>

                    <p className="brand-description">
                        Keep your professional profile updated and showcase
                        your skills, experience and expertise to potential
                        clients on Freelance Hub.
                    </p>
                </div>

                {/* RIGHT FORM */}
                <div className="form-section">
                    <div className="form-wrapper">
                        <div className="form-heading">
                            <h2>Update Profile</h2>
                            <p>Edit your information below and save your changes.</p>
                        </div>

                        <form onSubmit={handleSubmit}>
                            {/* BASIC INFORMATION */}
                            <div className="form-section-title">
                                <i className="fa-regular fa-user"></i>
                                <span>Basic Information</span>
                            </div>

                            <div className="two-column">
                                {/* FULL NAME */}
                                <div className="form-group">
                                    <label htmlFor="fullName">Full Name</label>
                                    <div className="input-box">
                                        <span className="input-icon">
                                            <i className="fa-regular fa-user"></i>
                                        </span>
                                        <input
                                            type="text"
                                            id="fullName"
                                            name="username"
                                            value={formData?.username || ""}
                                            onChange={handleChange}
                                            required
                                        />
                                    </div>
                                </div>

                                {/* EMAIL */}
                                <div className="form-group">
                                    <label htmlFor="email">Email Address</label>
                                    <div className="input-box">
                                        <span className="input-icon">
                                            <i className="fa-regular fa-envelope"></i>
                                        </span>
                                        <input
                                            type="email"
                                            id="email"
                                            name="email"
                                            value={formData?.email || ""}
                                            onChange={handleChange}
                                            placeholder="Enter your email address"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="two-column">
                                {/* PHONE NUMBER */}
                                <div className="form-group">
                                    <label htmlFor="phone">Phone Number</label>
                                    <div className="input-box">
                                        <span className="input-icon">
                                            <i className="fa-solid fa-phone"></i>
                                        </span>
                                        <input
                                            type="tel"
                                            id="phone"
                                            name="phone"
                                            value={formData?.phone || ""}
                                            onChange={handleChange}
                                            placeholder="Enter your phone number"
                                        />
                                    </div>
                                </div>

                                {/* HOURLY RATE (FREELANCERS ONLY) */}
                                {user?.role !== "client" && (
                                    <div className="form-group">
                                        <label htmlFor="hourlyRate">Hourly / Project Rate (₹)</label>
                                        <div className="input-box">
                                            <span className="input-icon">
                                                <i className="fa-solid fa-indian-rupee-sign"></i>
                                            </span>
                                            <input
                                                type="number"
                                                id="hourlyRate"
                                                name="hourlyRate"
                                                value={formData?.hourlyRate !== undefined ? formData.hourlyRate : ""}
                                                onChange={handleChange}
                                                placeholder="e.g. 45000"
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* ACCOUNT TYPE */}
                            {/* <div className="form-group account-type-group">
                                <label className="role-title">Account Type</label>
                                <div className="role-options"> */}
                                    {/* CLIENT */}
                                    {/* <div
                                        className={`role-option ${formData.role === "client" ? "active" : ""}`}
                                        onClick={() => handleRoleSelect("client")} */}
                                    {/* // `role-option ${formData.role === "client" ? "active" : ""}`
                                    > */}
                                        {/* <div className="role-icon-indicator">
                                            {formData.accountType === "client" ? (
                                                <svg width="12" height="15" viewBox="0 0 12 15" fill="none" className="role-diamond-active">
                                                    <ellipse cx="6" cy="7.5" rx="4.5" ry="2" fill="#cbd5e1" opacity="0.65" />
                                                    <path d="M6 0.5 L10.5 7.5 L6 14.5 L1.5 7.5 Z" fill="#0066f6" />
                                                </svg>
                                            ) : (
                                                <span className="role-pill-inactive"></span>
                                            )}
                                        </div>
                                        <div className="role-text">
                                            <strong>Client</strong>
                                            <small>Hire freelancers</small>
                                        </div>
                                    </div> */}

                                    {/* FREELANCER */}
                                    {/* <div
                                        className={`role-option ${formData.role === "freelancer" ? "active" : ""}`}
                                        onClick={() => handleRoleSelect("freelancer")}
                                    >
                                        <div className="role-icon-indicator">
                                            {formData.accountType === "freelancer" ? (
                                                <svg width="12" height="15" viewBox="0 0 12 15" fill="none" className="role-diamond-active">
                                                    <ellipse cx="6" cy="7.5" rx="4.5" ry="2" fill="#cbd5e1" opacity="0.65" />
                                                    <path d="M6 0.5 L10.5 7.5 L6 14.5 L1.5 7.5 Z" fill="#0066f6" />
                                                </svg>
                                            ) : (
                                                <span className="role-pill-inactive"></span>
                                            )}
                                        </div>
                                        <div className="role-text">
                                            <strong>Freelancer</strong>
                                            <small>Offer your services</small>
                                        </div>
                                    </div>
                                </div>
                            </div> */}

                            {/* PROFESSIONAL INFORMATION */}
                            <div className="form-section-title professional-title">
                                <i className="fa-solid fa-briefcase"></i>
                                <span>Professional Information</span>
                            </div>

                            <div className="two-column">
                                {/* PROFESSIONAL TITLE */}
                                <div className="form-group">
                                    <label htmlFor="jobTitle">Professional Title</label>
                                    <div className="input-box">
                                        <span className="input-icon">
                                            <i className="fa-solid fa-briefcase"></i>
                                        </span>
                                        <input
                                            type="text"
                                            id="jobTitle"
                                            name="domain"
                                            value={formData?.domain || ""}
                                            onChange={handleChange}
                                            placeholder={user?.role === "client" ? "e.g. Product Manager / Startup Founder" : "e.g. Full Stack Developer"}
                                        />
                                    </div>
                                </div>

                                {/* LOCATION */}
                                <div className="form-group">
                                    <label htmlFor="location">Location</label>
                                    <div className="input-box">
                                        <span className="input-icon">
                                            <i className="fa-solid fa-location-dot"></i>
                                        </span>
                                        <input
                                            type="text"
                                            id="location"
                                            name="location"
                                            value={formData?.location || ""}
                                            onChange={handleChange}
                                            placeholder="e.g. Gujarat, India"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="two-column">
                                {/* LANGUAGES */}
                                <div className="form-group">
                                    <label htmlFor="languages">Languages</label>
                                    <div className="input-box">
                                        <span className="input-icon">
                                            <i className="fa-solid fa-language"></i>
                                        </span>
                                        <input
                                            type="text"
                                            id="languages"
                                            name="languages"
                                            value={formData?.languages || ""}
                                            onChange={handleChange}
                                            placeholder="e.g. English, Hindi"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* ABOUT ME */}
                            <div className="form-group">
                                <label htmlFor="about">About Me</label>
                                <div className="textarea-box about-box">
                                    <span className="textarea-icon">
                                        <i className="fa-regular fa-file-lines"></i>
                                    </span>
                                    <textarea
                                        id="about"
                                        name="description"
                                        value={formData?.description || ""}
                                        onChange={handleChange}
                                        rows={3}
                                        placeholder="Tell others about your background, goals, and key strengths..."
                                    ></textarea>
                                </div>
                            </div>

                            {user?.role === "client" && (
                                <>
                                    <div className="two-column">
                                        <div className="form-group">
                                            <label htmlFor="company">Company / Organization</label>
                                            <div className="input-box">
                                                <span className="input-icon">
                                                    <i className="fa-solid fa-building"></i>
                                                </span>
                                                <input
                                                    type="text"
                                                    id="company"
                                                    name="company"
                                                    value={formData?.company || ""}
                                                    onChange={handleChange}
                                                    placeholder="e.g. TechStore India Pvt Ltd"
                                                />
                                            </div>
                                        </div>

                                        <div className="form-group">
                                            <label htmlFor="website">Website / LinkedIn</label>
                                            <div className="input-box">
                                                <span className="input-icon">
                                                    <i className="fa-solid fa-globe"></i>
                                                </span>
                                                <input
                                                    type="text"
                                                    id="website"
                                                    name="website"
                                                    value={formData?.website || ""}
                                                    onChange={handleChange}
                                                    placeholder="e.g. https://yourcompany.com"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="skills">Preferred Project Categories (comma separated)</label>
                                        <div className="input-box">
                                            <span className="input-icon">
                                                <i className="fa-solid fa-layer-group"></i>
                                            </span>
                                            <input
                                                type="text"
                                                id="skills"
                                                name="skills"
                                                value={typeof formData?.skills === "string" ? formData.skills : (formData?.skills?.join ? formData.skills.join(", ") : "")}
                                                onChange={handleChange}
                                                placeholder="e.g. Web Development, UI/UX Design, Mobile Apps"
                                            />
                                        </div>
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="services">Hiring Preferences (comma separated)</label>
                                        <div className="input-box">
                                            <span className="input-icon">
                                                <i className="fa-solid fa-user-check"></i>
                                            </span>
                                            <input
                                                type="text"
                                                id="services"
                                                name="services"
                                                value={typeof formData?.services === "string" ? formData.services : (formData?.services?.join ? formData.services.join(", ") : "")}
                                                onChange={handleChange}
                                                placeholder="e.g. Clear Communication, Timely Delivery, Quality Work"
                                            />
                                        </div>
                                    </div>
                                </>
                            )}

                            {user?.role === "freelancer" && (
                                <>
                                    <div className="form-group">
                                        <label htmlFor="skills">Skills (comma separated)</label>
                                        <div className="input-box">
                                            <span className="input-icon">
                                                <i className="fa-solid fa-code"></i>
                                            </span>
                                            <input
                                                type="text"
                                                id="skills"
                                                name="skills"
                                                value={typeof formData?.skills === "string" ? formData.skills : (formData?.skills?.join ? formData.skills.join(", ") : "")}
                                                onChange={handleChange}
                                                placeholder="e.g. React.js, Node.js, Express.js, MongoDB"
                                            />
                                        </div>
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="experience">Experience</label>
                                        <div className="input-box">
                                            <span className="input-icon">
                                                <i className="fa-solid fa-briefcase"></i>
                                            </span>
                                            <input
                                                type="text"
                                                id="experience"
                                                name="experience"
                                                value={formData?.experience || ""}
                                                onChange={handleChange}
                                                placeholder="e.g. 3+ Years / 2022 - Present"
                                            />
                                        </div>
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="services">Services (comma separated)</label>
                                        <div className="input-box">
                                            <span className="input-icon">
                                                <i className="fa-solid fa-cogs"></i>
                                            </span>
                                            <input
                                                type="text"
                                                id="services"
                                                name="services"
                                                value={typeof formData?.services === "string" ? formData.services : (formData?.services?.join ? formData.services.join(", ") : "")}
                                                onChange={handleChange}
                                                placeholder="e.g. Web Development, Full Stack Development, API & Database"
                                            />
                                        </div>
                                    </div>
                                </>
                            )}

                            <div className="form-group">
                                <label htmlFor="pfp">Profile Picture</label>
                                <div style={{ display: "flex", alignItems: "center", gap: "15px", marginBottom: "8px" }}>
                                    {profile ? (
                                        <img
                                            src={URL.createObjectURL(profile)}
                                            alt="Preview"
                                            style={{ width: "52px", height: "52px", borderRadius: "50%", objectFit: "cover", border: "2px solid #0066f6" }}
                                        />
                                    ) : formData?.profileImg ? (
                                        <img
                                            src={`${BACKEND_URL}/img/${formData.profileImg}`}
                                            alt="Current Avatar"
                                            style={{ width: "52px", height: "52px", borderRadius: "50%", objectFit: "cover", border: "2px solid #e2e8f0" }}
                                        />
                                    ) : (
                                        <div style={{ width: "52px", height: "52px", borderRadius: "50%", background: "#e0e7ff", color: "#3730a3", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "bold", fontSize: "18px" }}>
                                            {formData?.username ? formData.username.charAt(0).toUpperCase() : "?"}
                                        </div>
                                    )}
                                    <div className="input-box" style={{ flex: 1 }}>
                                        <span className="input-icon">
                                            <i className="fa-solid fa-image"></i>
                                        </span>
                                        <input
                                            type="file"
                                            id="pfp"
                                            name="pfp"
                                            accept="image/*"
                                            onChange={(e) => {
                                                if (e.target.files && e.target.files[0]) {
                                                    setProfile(e.target.files[0]);
                                                }
                                            }}
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* BUTTONS */}
                            <div className="form-buttons">
                                <button
                                    type="button"
                                    className="cancel-btn"
                                    onClick={() => navigate(user?.role === "client" ? "/app/clientprofile" : "/app/freelancerprofile")}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="save-btn"
                                    disabled={isSaving}
                                >
                                    <i className={isSaving ? "fa-solid fa-spinner fa-spin" : "fa-solid fa-check"}></i>
                                    {isSaving ? "Saving..." : "Save Changes"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
            {isSaving && (
                <LoadingScreen
                    variant="overlay"
                    title="Updating Profile..."
                    subtitle="Saving your profile changes"
                />
            )}
        </main>
    );
}