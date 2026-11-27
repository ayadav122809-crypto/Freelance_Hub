import React, { useContext, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { userContext } from "../context/UserContext";
import { useAppContext } from "../context/AppContext";

import { BACKEND_URL } from "../config/api";
import socket from "../assets/sockets/socket";
import NotificationBell from "../components/NotificationBell";
import LoadingScreen from "../components/LoadingScreen";
export default function FreelancerProfile() {

    const navigate = useNavigate();
    const { user, projectdata } = useContext(userContext);
    const [reviews, setReviews] = useState([]);
    const [headerSearch, setHeaderSearch] = useState("");

    const currentUserId = user?._id ? String(user._id) : null;

    const myAssignedProjects = (projectdata || []).filter((p) => {
        const aId = p.assignedFreelancer?._id
            ? String(p.assignedFreelancer._id)
            : (p.assignedFreelancer ? String(p.assignedFreelancer) : null);
        return Boolean(currentUserId && aId === currentUserId);
    });

    const completedProjects = myAssignedProjects.filter(
        (p) => (p.status || "").toLowerCase() === "completed" || p.progress === 100
    );
    const ongoingProjects = myAssignedProjects.filter(
        (p) => (p.status || "").toLowerCase() !== "completed" && p.progress !== 100
    );

    const projectSuccessRate = myAssignedProjects.length > 0
        ? `${Math.round((completedProjects.length / myAssignedProjects.length) * 100)}%`
        : "New";

    const avgRating = reviews.length > 0
        ? (reviews.reduce((sum, r) => sum + (Number(r.star) || 0), 0) / reviews.length).toFixed(1)
        : (user?.rating ? Number(user.rating).toFixed(1) : "0.0");

    useEffect(() => {
        if (!currentUserId) return;
        const loadReviews = () => {
            fetch(`${BACKEND_URL}/user/reviews/${currentUserId}`)
                .then((res) => (res.ok ? res.json() : []))
                .then((data) => {
                    if (Array.isArray(data)) setReviews(data);
                })
                .catch((err) => console.error("Error fetching reviews:", err));
        };
        loadReviews();
        const handleFocus = () => {
            if (document.visibilityState === "visible" || !document.hidden) {
                loadReviews();
            }
        };
        socket.on("review-submitted", loadReviews);
        window.addEventListener("focus", handleFocus);
        return () => {
            socket.off("review-submitted", loadReviews);
            window.removeEventListener("focus", handleFocus);
        };
    }, [currentUserId, projectdata?.length]);

    const handleHeaderSearchKeyDown = (e) => {
        if (e.key === "Enter" && headerSearch.trim()) {
            navigate(`/app/findwork?search=${encodeURIComponent(headerSearch.trim())}`);
        }
    };

    return (
        user?._id ? <main className="main-content freelancer-myprofile-page">
            {/* TOP HEADER */}
            <header className="top-header">
                <div className="header-left">
                    <h1>My Profile</h1>
                    <p>Manage your professional profile and showcase your work.</p>
                </div>

                <div className="header-right">
                    <div className="search-box">
                        <i className="fa-solid fa-magnifying-glass"></i>
                        <input
                            type="text"
                            value={headerSearch}
                            onChange={(e) => setHeaderSearch(e.target.value)}
                            onKeyDown={handleHeaderSearchKeyDown}
                            placeholder="Search projects or clients..."
                        />
                    </div>

                    <NotificationBell />
                </div>
            </header>

            {/* PROFILE HEADER CARD */}
            <section className="profile-header-card">
                <div className="profile-main">
                    <div className="profile-avatar">
                        {user?.profileImg ? (
                            <img
                                src={`${BACKEND_URL}/img/${user.profileImg}`}
                                alt="Profile"
                                onError={(e) => console.log("Image failed:", e.target.src)}
                            />
                        ) : (
                            <span>
                                {user?.username
                                    ? user.username
                                        .split(" ")
                                        .slice(0, 2)
                                        .map(name => name[0])
                                        .join("")
                                        .toUpperCase()
                                    : "?"}
                            </span>
                        )}

                        <span className="online-dot"></span>
                    
                        {/* {user.pfp ? <img src={`http://localhost:4000/img/${user.pfp}`} alt="" /> :
                            <span>
                                {user?.username?.slice(0, 1)}


                                {(() => {
                                    if (user?.username) {
                                        const parts = user.username.split(" ");
                                         split by space
                                        if (parts.length > 1) {
                                            If there are at least two words, take first letters of first two
                                            return (parts[0][0] + parts[1][0]).toUpperCase();
                                        } else {
                                            Only one word, take its first letter
                                            return parts[0][0].toUpperCase();
                                        }
                                    } else {
                                        No username at all
                                        return "?";
                                    }
                                })()}
                            </span>
                        }
                        <span>{user?.username?.split(" ")[0][0]}{user?.username?.split(" ")[1][0]}</span>
                        <span className="online-dot"></span> */}
                    </div>

                    <div className="profile-information">
                        <div className="name-row">
                            <h2>{user.username}</h2>
                            <span className="verified-badge">
                                <i className="fa-solid fa-circle-check"></i>
                                Verified Freelancer
                            </span>
                        </div>

                        <h3>{user?.domain || (user?.role && user.role !== 'freelancer' ? `${user.role.charAt(0).toUpperCase() + user.role.slice(1)} • Full Stack Developer` : "Full Stack Developer")}</h3>

                        <p className="profile-intro">
                            {user.description || "Full Stack Developer specializing in modern web applications, MERN stack development and scalable digital solutions."}
                        </p>

                        <div className="profile-meta">
                            <span>
                                <i className="fa-solid fa-location-dot"></i>
                                {user.location || "India"}
                            </span>
                            <span>
                                <i className="fa-regular fa-clock"></i>
                                Available for work
                            </span>
                            <span>
                                <i className="fa-solid fa-language"></i>
                                {user.languages || "English, Hindi"}
                            </span>
                            {user?.phone && (
                                <span>
                                    <i className="fa-solid fa-phone"></i>
                                    {user.phone}
                                </span>
                            )}
                        </div>
                    </div>

                    <Link to="/app/editprofile" className="edit-profile-btn">
                        <i className="fa-solid fa-pen"></i>
                        Edit Profile
                    </Link>
                </div>
            </section>

            {/* PROFILE STATISTICS */}
            <section className="profile-stats">
                <div className="profile-stat-card">
                    <div className="profile-stat-icon rating-icon">
                        <i className="fa-solid fa-star"></i>
                    </div>
                    <div>
                        <span>RATING</span>
                        <strong>{avgRating} / 5</strong>
                        <small>Based on {reviews.length} review{reviews.length === 1 ? "" : "s"}</small>
                    </div>
                </div>

                <div className="profile-stat-card">
                    <div className="profile-stat-icon earnings-icon">
                        <i className="fa-solid fa-indian-rupee-sign"></i>
                    </div>
                    <div>
                        <span>Expected RATE</span>
                        <strong>{user?.hourlyRate ? `₹${Number(user.hourlyRate).toLocaleString('en-IN')}` : "Negotiable"}</strong>
                        <small>Per project / rate</small>
                    </div>
                </div>

                <div className="profile-stat-card">
                    <div className="profile-stat-icon success-icon">
                        <i className="fa-solid fa-chart-line"></i>
                    </div>
                    <div>
                        <span>PROJECT SUCCESS</span>
                        <strong>{projectSuccessRate}</strong>
                        <small>{myAssignedProjects.length > 0 ? `${completedProjects.length} of ${myAssignedProjects.length} completed` : "Ready to deliver"}</small>
                    </div>
                </div>

                <div className="profile-stat-card">
                    <div className="profile-stat-icon project-icon">
                        <i className="fa-solid fa-briefcase"></i>
                    </div>
                    <div>
                        <span>PROJECTS</span>
                        <strong>{myAssignedProjects.length}</strong>
                        <small>{completedProjects.length} completed • {ongoingProjects.length} active</small>
                    </div>
                </div>
            </section>

            {/* PROFILE BODY */}
            <section className="profile-body">
                {/* LEFT COLUMN */}
                <div className="profile-left">
                    {/* ABOUT */}
                    <div className="profile-card about-card">
                        <div className="card-heading">
                            <h2>
                                <i className="fa-regular fa-user"></i>
                                About Me
                            </h2>
                        </div>
                        <p>
                            {user?.description || "I am a passionate Full Stack Developer focused on building clean, reliable and user friendly web applications. I work primarily with JavaScript technologies and enjoy converting ideas into complete digital products."}
                        </p>
                        {user?.experience && (
                            <p style={{ marginTop: "8px", color: "#64748b" }}>
                                <strong>Experience: </strong> {user.experience}
                            </p>
                        )}
                    </div>

                    {/* VERIFIED SKILLS */}
                    <div className="profile-card">
                        <div className="card-heading">
                            <h2>
                                <i className="fa-solid fa-layer-group"></i>
                                Verified Skills
                            </h2>
                            <span className="card-label">
                                {user?.skills && (Array.isArray(user.skills) ? user.skills.length : user.skills.split(",").length) ? (Array.isArray(user.skills) ? user.skills.length : user.skills.split(",").length) : 8} Skills
                            </span>
                        </div>
                        <div className="skill-list">
                            {user?.skills && (Array.isArray(user.skills) ? user.skills.length > 0 : String(user.skills).trim()) ? (
                                (Array.isArray(user.skills) ? user.skills : user.skills.split(",")).map((skill, index) => {
                                    const item = typeof skill === "string" ? skill.trim() : skill;
                                    return item ? <span key={index}>{item}</span> : null;
                                })
                            ) : (
                                <>
                                    <span>HTML5</span>
                                    <span>CSS3</span>
                                    <span>JavaScript</span>
                                    <span>React.js</span>
                                    <span>Node.js</span>
                                    <span>Express.js</span>
                                    <span>MongoDB</span>
                                    <span>REST API</span>
                                </>
                            )}
                        </div>
                    </div>

                    {/* SERVICES I OFFER */}
                    <div className="profile-card">
                        <div className="card-heading">
                            <h2>
                                <i className="fa-solid fa-code"></i>
                                Services I Offer
                            </h2>
                        </div>
                        <div className="service-list">
                            {user?.services && (Array.isArray(user.services) ? user.services.length > 0 : String(user.services).trim()) ? (
                                (Array.isArray(user.services) ? user.services : user.services.split(",")).map((service, index) => {
                                    const item = typeof service === "string" ? service.trim() : service;
                                    if (!item) return null;
                                    return (
                                        <div className="service-item" key={index}>
                                            <div className="service-icon">
                                                <i className="fa-solid fa-code"></i>
                                            </div>
                                            <div>
                                                <strong>{item}</strong>
                                                <span>Professional freelance service</span>
                                            </div>
                                        </div>
                                    );
                                })
                            ) : (
                                <>
                                    <div className="service-item">
                                        <div className="service-icon">
                                            <i className="fa-solid fa-globe"></i>
                                        </div>
                                        <div>
                                            <strong>Web Development</strong>
                                            <span>Modern and functional websites</span>
                                        </div>
                                    </div>

                                    <div className="service-item">
                                        <div className="service-icon">
                                            <i className="fa-solid fa-laptop-code"></i>
                                        </div>
                                        <div>
                                            <strong>Full Stack Development</strong>
                                            <span>Complete frontend and backend solutions</span>
                                        </div>
                                    </div>

                                    <div className="service-item">
                                        <div className="service-icon">
                                            <i className="fa-solid fa-database"></i>
                                        </div>
                                        <div>
                                            <strong>API & Database Development</strong>
                                            <span>Secure APIs and database integration</span>
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>

                {/* RIGHT COLUMN */}
                <div className="profile-right">
                    {/* PORTFOLIO & HIGHLIGHTS */}
                    <div className="profile-card portfolio-card">
                        <div className="card-heading">
                            <div>
                                <h2>
                                    <i className="fa-solid fa-briefcase"></i>
                                    Portfolio & Highlights
                                </h2>
                                <p>Selected work from recent projects</p>
                            </div>
                            <Link to="/app/myprojects" className="view-all">
                                View All
                                <i className="fa-solid fa-arrow-right"></i>
                            </Link>
                        </div>

                        <div className="portfolio-grid">
                            {myAssignedProjects.length > 0 ? (
                                myAssignedProjects.slice(0, 2).map((pj) => (
                                    <div
                                        className="portfolio-item"
                                        key={pj._id}
                                        style={{ cursor: "pointer" }}
                                        onClick={() => navigate(`/app/projectdetails/${pj._id}`)}
                                    >
                                        <div className="portfolio-content" style={{ padding: "18px" }}>
                                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                                                <span style={{ fontSize: "11px", fontWeight: "600", padding: "3px 8px", borderRadius: "10px", background: "#eff6ff", color: "#2563eb" }}>
                                                    {pj.category || "Project"}
                                                </span>
                                                <span style={{ fontSize: "12px", fontWeight: "600", color: (pj.status || "").toLowerCase() === "completed" || pj.progress === 100 ? "#16a34a" : "#d97706" }}>
                                                    {pj.progress !== undefined ? `${pj.progress}%` : (pj.status || "In Progress")}
                                                </span>
                                            </div>
                                            <h3>{pj.name}</h3>
                                            <p>
                                                {pj.description ? (pj.description.length > 100 ? pj.description.slice(0, 100) + "..." : pj.description) : "Assigned client project"}
                                            </p>
                                            <div className="portfolio-tech">
                                                {(Array.isArray(pj.skills) ? pj.skills : []).slice(0, 3).map((sk, sIdx) => (
                                                    <span key={sIdx}>{sk}</span>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div style={{ gridColumn: "1 / -1", padding: "24px", textAlign: "center", color: "#64748b", background: "#f8fafc", borderRadius: "12px" }}>
                                    <i className="fa-solid fa-folder-open" style={{ fontSize: "24px", color: "#94a3b8", marginBottom: "8px", display: "block" }}></i>
                                    <p style={{ margin: "0 0 8px", fontWeight: "500" }}>No portfolio projects yet</p>
                                    <Link to="/app/findwork" style={{ fontSize: "13px", color: "#2563eb", fontWeight: "600", textDecoration: "none" }}>
                                        Browse projects in Find Work →
                                    </Link>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* WORK EXPERIENCE */}
                    <div className="profile-card experience-card">
                        <div className="card-heading">
                            <h2>
                                <i className="fa-solid fa-briefcase"></i>
                                Work Experience
                            </h2>
                        </div>
                        <div className="experience-item">
                            <div className="experience-icon">
                                <i className="fa-solid fa-code"></i>
                            </div>
                            <div className="experience-content">
                                <h3>
                                    {user?.domain || "Full Stack Developer"}
                                </h3>
                                <span className="company">Freelance • Remote</span>
                                <span className="experience-date">{user?.experience || "2022 - Present"}</span>
                                <p>
                                    {user?.description ? (user.description.length > 150 ? user.description.slice(0, 150) + "..." : user.description) : "Developed web applications, REST APIs and database driven platforms for different business requirements."}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* RECENT CLIENT REVIEW */}
                    <div className="profile-card review-card">
                        <div className="card-heading">
                            <h2>
                                <i className="fa-regular fa-star"></i>
                                Recent Client Review
                            </h2>
                        </div>
                        {reviews.length > 0 ? (() => {
                            const latest = reviews[0];
                            const reviewerName = latest.reviewer?.username || "Client";
                            const reviewerInit = reviewerName.split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2) || "CL";
                            const stars = Math.round(Number(latest.star) || 5);
                            return (
                                <>
                                    <div className="review-content">
                                        <div className="review-user">
                                            <div className="review-avatar">{reviewerInit}</div>
                                            <div>
                                                <strong>{reviewerName}</strong>
                                                <span>{latest.project?.name || "Project Client"}</span>
                                            </div>
                                        </div>
                                        <div className="review-rating">
                                            {[1, 2, 3, 4, 5].map((n) => (
                                                <i key={n} className={n <= stars ? "fa-solid fa-star" : "fa-regular fa-star"}></i>
                                            ))}
                                        </div>
                                    </div>
                                    <p className="review-text">
                                        {latest.comment || "Great work and smooth collaboration."}
                                    </p>
                                </>
                            );
                        })() : (
                            <div style={{ padding: "14px 0", color: "#64748b", fontSize: "14px" }}>
                                <p style={{ margin: 0 }}>No client reviews yet. Complete projects to receive feedback from clients.</p>
                            </div>
                        )}
                    </div>

                    {/* AVAILABLE FOR NEW PROJECTS */}
                    <div className="profile-card availability-card">
                        <div className="availability-content">
                            <div className="availability-icon">
                                <i className="fa-regular fa-calendar-check"></i>
                            </div>
                            <div>
                                <h2>Available for New Projects</h2>
                                <p>
                                    Currently accepting new freelance opportunities and long term collaborations.
                                </p>
                            </div>
                            <span className="available-badge">Available</span>
                        </div>
                    </div>
                </div>
            </section>
        </main> : (
            <LoadingScreen
                variant="page"
                title="Loading Your Profile..."
                subtitle="Fetching rating, completed projects and reviews"
            />
        )
    );
}