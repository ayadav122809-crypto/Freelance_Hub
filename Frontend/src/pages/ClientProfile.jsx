import React, { useContext, useEffect, useMemo, useState } from "react";
import "./ClientProfile.css";
import { Link, useNavigate } from "react-router-dom";
import { userContext } from "../context/UserContext";
import { BACKEND_URL } from "../config/api";
import socket from "../assets/sockets/socket";

import NotificationBell from "../components/NotificationBell";
import LoadingScreen from "../components/LoadingScreen";
export default function ClientProfile() {

    const navigate = useNavigate();
    const { user, projectdata } = useContext(userContext);
    const [payments, setPayments] = useState([]);
    const [reviews, setReviews] = useState([]);
    const [headerSearch, setHeaderSearch] = useState("");

    const currentUserId = user?._id ? String(user._id) : null;

    useEffect(() => {
        if (!currentUserId) return;

        const loadProfileExtras = () => {
            fetch(`${BACKEND_URL}/user/payments`)
                .then((res) => (res.ok ? res.json() : []))
                .then((data) => {
                    if (!Array.isArray(data)) return;
                    const myPays = data.filter((p) => {
                        const cid = p.client?._id ? String(p.client._id) : (p.client ? String(p.client) : null);
                        const pCid = p.project?.client?._id ? String(p.project.client._id) : (p.project?.client ? String(p.project.client) : null);
                        return cid === currentUserId || pCid === currentUserId;
                    });
                    setPayments(myPays);
                })
                .catch((err) => console.error("Error fetching client payments:", err));

            fetch(`${BACKEND_URL}/user/reviews/${currentUserId}`)
                .then((res) => (res.ok ? res.json() : []))
                .then((data) => {
                    if (Array.isArray(data)) setReviews(data);
                })
                .catch((err) => console.error("Error fetching client reviews:", err));
        };

        loadProfileExtras();
        const handleFocus = () => {
            if (document.visibilityState === "visible" || !document.hidden) {
                loadProfileExtras();
            }
        };
        socket.on("payment-completed", loadProfileExtras);
        socket.on("review-submitted", loadProfileExtras);
        window.addEventListener("focus", handleFocus);
        return () => {
            socket.off("payment-completed", loadProfileExtras);
            socket.off("review-submitted", loadProfileExtras);
            window.removeEventListener("focus", handleFocus);
        };
    }, [currentUserId, projectdata?.length]);

    const clientProjects = useMemo(() => {
        return (projectdata || []).filter((pj) => {
            const cId = pj?.client?._id ? String(pj.client._id) : (pj?.client ? String(pj.client) : null);
            return Boolean(currentUserId && cId === currentUserId);
        });
    }, [projectdata, currentUserId]);

    const hiredProjects = useMemo(() => {
        return clientProjects.filter((pj) => Boolean(pj.assignedFreelancer));
    }, [clientProjects]);

    const uniqueHiredFreelancersCount = useMemo(() => {
        const set = new Set();
        hiredProjects.forEach((pj) => {
            const fid = pj.assignedFreelancer?._id ? String(pj.assignedFreelancer._id) : String(pj.assignedFreelancer);
            if (fid) set.add(fid);
        });
        return set.size;
    }, [hiredProjects]);

    const totalSpent = useMemo(() => {
        return payments
            .filter((p) => (p.status || "Completed") === "Completed")
            .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    }, [payments]);

    const activeProjects = useMemo(() => {
        return clientProjects.filter((pj) => (pj.status || "open").toLowerCase() !== "completed" && pj.progress !== 100);
    }, [clientProjects]);

    const completedProjects = useMemo(() => {
        return clientProjects.filter((pj) => (pj.status || "").toLowerCase() === "completed" || pj.progress === 100);
    }, [clientProjects]);

    const categoriesList = useMemo(() => {
        const fromProfile = Array.isArray(user?.skills)
            ? user.skills.flatMap((s) => String(s).split(",").map((i) => i.trim())).filter(Boolean)
            : (typeof user?.skills === "string" ? user.skills.split(",").map((i) => i.trim()).filter(Boolean) : []);
        if (fromProfile.length > 0) return fromProfile;

        const fromProjects = Array.from(new Set(clientProjects.map((p) => p.category).filter(Boolean)));
        return fromProjects;
    }, [user?.skills, clientProjects]);

    const preferencesList = useMemo(() => {
        if (Array.isArray(user?.services) && user.services.length > 0) {
            return user.services.flatMap((s) => String(s).split(",").map((i) => i.trim())).filter(Boolean);
        }
        if (typeof user?.services === "string" && user.services.trim()) {
            return user.services.split(",").map((i) => i.trim()).filter(Boolean);
        }
        return [];
    }, [user?.services]);

    const handleSearchKeyDown = (e) => {
        if (e.key === "Enter" && headerSearch.trim()) {
            navigate(`/app/findfreelancers?search=${encodeURIComponent(headerSearch.trim())}`);
        }
    };

    return (
        user?._id ? <main className="main-content client-profile-page">
            {/* <!-- =====================================================
                 TOP HEADER
            ====================================================== --> */}
            <header className="top-header">
                <div className="header-title">
                    <h1>My Profile</h1>
                    <p>Manage your client profile and hiring preferences.</p>
                </div>

                <div className="header-right">
                    <div className="search-box">
                        <i className="fa-solid fa-magnifying-glass"></i>
                        <input
                            type="text"
                            value={headerSearch}
                            onChange={(e) => setHeaderSearch(e.target.value)}
                            onKeyDown={handleSearchKeyDown}
                            placeholder="Search freelancers or projects..."
                        />
                    </div>

                    <NotificationBell />
                </div>
            </header>

            {/* <!-- =====================================================
                 CLIENT PROFILE HEADER
            ====================================================== --> */}
            <section className="profile-header-card">
                <div className="profile-main">
                    <div className="profile-avatar">
                        {user?.profileImg ? (
                            <img
                                src={`${BACKEND_URL}/img/${user.profileImg}`}
                                alt={user.username || "Profile"}
                                style={{ width: "100%", height: "100%", borderRadius: "50%", objectFit: "cover" }}
                                onError={(e) => { e.target.style.display = "none"; }}
                            />
                        ) : (
                            <span>
                                {user?.username
                                    ? user.username
                                        .trim()
                                        .split(/\s+/)
                                        .slice(0, 2)
                                        .map(name => name[0])
                                        .join("")
                                        .toUpperCase()
                                    : "?"
                                }
                            </span>
                        )}
                        <div className="online-dot"></div>
                    </div>

                    <div className="profile-information">
                        <div className="name-row">
                            <h2 className="fhclient">
                                {user.username}
                            </h2>
                            <span className="verified-badge">
                                <i className="fa-solid fa-circle-check"></i>
                                Verified Client
                            </span>
                        </div>

                        <h3 className="profile-role">
                            {user?.domain || "Project Client"}{user?.company ? ` • ${user.company}` : ""}
                        </h3>

                        <p className="profile-intro">
                            {user.description || "Client looking for skilled freelancers to build reliable digital products and scalable solutions."}
                        </p>

                        <div className="profile-meta">
                            <span>
                                <i className="fa-solid fa-location-dot"></i>
                                {user.location || "India"}
                            </span>

                            <span>
                                <i className="fa-solid fa-clock"></i>
                                Available for hiring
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

            {/* <!-- =====================================================
                 CLIENT STATISTICS (4 CARDS)
            ====================================================== --> */}
            <section className="profile-stats">
                {/* 1. Projects Posted */}
                <div className="profile-stat-card">
                    <div className="profile-stat-icon stat-folder">
                        <i className="fa-solid fa-folder-open"></i>
                    </div>
                    <div className="profile-stat-info">
                        <span>PROJECTS POSTED</span>
                        <strong>{clientProjects.length}</strong>
                        <small>Projects posted</small>
                    </div>
                </div>

                {/* 2. Total Spent */}
                <div className="profile-stat-card">
                    <div className="profile-stat-icon stat-rupee">
                        <i className="fa-solid fa-indian-rupee-sign"></i>
                    </div>
                    <div className="profile-stat-info">
                        <span>TOTAL SPENT</span>
                        <strong>₹{totalSpent.toLocaleString("en-IN")}</strong>
                        <small>Total project spending</small>
                    </div>
                </div>

                {/* 3. Active Projects */}
                <div className="profile-stat-card">
                    <div className="profile-stat-icon stat-success">
                        <i className="fa-solid fa-spinner"></i>
                    </div>
                    <div className="profile-stat-info">
                        <span>ACTIVE PROJECTS</span>
                        <strong>{activeProjects.length}</strong>
                        <small>{completedProjects.length} completed</small>
                    </div>
                </div>

                {/* 4. Freelancers Hired */}
                <div className="profile-stat-card">
                    <div className="profile-stat-icon stat-users">
                        <i className="fa-solid fa-users"></i>
                    </div>
                    <div className="profile-stat-info">
                        <span>FREELANCERS HIRED</span>
                        <strong>{uniqueHiredFreelancersCount}</strong>
                        <small>Professionals hired</small>
                    </div>
                </div>
            </section>

            {/* <!-- =====================================================
                 PROFILE BODY (TWO COLUMNS)
            ====================================================== --> */}
            <section className="profile-body">
                {/* =====================================================
                     LEFT COLUMN
                ====================================================== */}
                <div className="profile-left">
                    {/* About Me */}
                    <div className="profile-card about-card">
                        <div className="card-heading">
                            <h2>
                                <i className="fa-regular fa-user"></i>
                                About Me
                            </h2>
                        </div>
                        <p>
                            {user?.description || "I am a project-focused client interested in working with talented freelancers to develop modern and reliable digital solutions."}
                        </p>
                        {user?.company && (
                            <p style={{ marginTop: "8px", color: "#475569" }}>
                                <strong>Organization:</strong> {user.company}
                            </p>
                        )}
                        {user?.website && (
                            <p style={{ marginTop: "6px", color: "#475569" }}>
                                <strong>Website:</strong> {user.website}
                            </p>
                        )}
                    </div>

                    {/* Project Categories */}
                    <div className="profile-card">
                        <div className="card-heading">
                            <h2>
                                <i className="fa-solid fa-layer-group"></i>
                                Project Categories
                            </h2>
                            <span className="card-label">{categoriesList.length} Categories</span>
                        </div>

                        <div className="skill-list">
                            {categoriesList.length > 0 ? (
                                categoriesList.map((item, idx) => (
                                    <span key={idx}>{item}</span>
                                ))
                            ) : (
                                <p style={{ color: "#64748b", fontSize: "14px", margin: 0 }}>
                                    No project categories added yet. Click Edit Profile to customize your categories.
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Hiring Preferences */}
                    <div className="profile-card">
                        <div className="card-heading">
                            <h2>
                                <i className="fa-solid fa-user-check"></i>
                                Hiring Preferences
                            </h2>
                        </div>

                        <div className="service-list">
                            {preferencesList.length > 0 ? (
                                preferencesList.map((pref, idx) => (
                                    <div className="service-item" key={idx}>
                                        <div className="service-icon">
                                            <i className="fa-solid fa-check"></i>
                                        </div>
                                        <div className="service-text">
                                            <strong>{pref}</strong>
                                            <span>Preferred collaboration standard</span>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <>
                                    <div className="service-item">
                                        <div className="service-icon">
                                            <i className="fa-solid fa-comments"></i>
                                        </div>
                                        <div className="service-text">
                                            <strong>Clear Communication</strong>
                                            <span>Prefer regular project communication</span>
                                        </div>
                                    </div>

                                    <div className="service-item">
                                        <div className="service-icon">
                                            <i className="fa-regular fa-clock"></i>
                                        </div>
                                        <div className="service-text">
                                            <strong>Timely Delivery</strong>
                                            <span>Focus on meeting project deadlines</span>
                                        </div>
                                    </div>

                                    <div className="service-item">
                                        <div className="service-icon">
                                            <i className="fa-solid fa-star"></i>
                                        </div>
                                        <div className="service-text">
                                            <strong>Quality Work</strong>
                                            <span>Looking for skilled professionals</span>
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>

                {/* =====================================================
                     RIGHT COLUMN
                ====================================================== */}
                <div className="profile-right">
                    {/* Recent Projects */}
                    <div className="profile-card portfolio-card">
                        <div className="card-heading">
                            <div>
                                <h2>
                                    <i className="fa-solid fa-briefcase"></i>
                                    Recent Projects
                                </h2>
                                <p>Projects posted recently</p>
                            </div>

                            <Link to="/app/clientmyprojects" className="view-all">
                                View All
                                <i className="fa-solid fa-arrow-right"></i>
                            </Link>
                        </div>

                        <div className="portfolio-grid">
                            {clientProjects.length > 0 ? (
                                clientProjects.slice(0, 2).map((pj) => (
                                    <div
                                        className="portfolio-item"
                                        key={pj._id}
                                        style={{ cursor: "pointer" }}
                                        onClick={() => navigate(`/app/clientprojectdetails/${pj._id}`)}
                                    >
                                        <div className="portfolio-content" style={{ padding: "18px" }}>
                                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                                                <span style={{ fontSize: "11px", fontWeight: "600", padding: "3px 8px", borderRadius: "10px", background: "#eff6ff", color: "#2563eb" }}>
                                                    {pj.category || "Project"}
                                                </span>
                                                <strong style={{ fontSize: "13px", color: "#0f172a" }}>
                                                    ₹{Number(pj.budget || 0).toLocaleString("en-IN")}
                                                </strong>
                                            </div>
                                            <h3>{pj.name}</h3>
                                            <p>
                                                {pj.description ? (pj.description.length > 100 ? pj.description.slice(0, 100) + "..." : pj.description) : "Client project"}
                                            </p>
                                            <div className="portfolio-tech">
                                                {(Array.isArray(pj.skills) ? pj.skills : []).slice(0, 3).map((sk, idx) => (
                                                    <span key={idx}>{sk}</span>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div style={{ gridColumn: "1 / -1", padding: "24px", textAlign: "center", color: "#64748b", background: "#f8fafc", borderRadius: "12px" }}>
                                    <p style={{ margin: "0 0 8px", fontWeight: "500" }}>No projects posted yet</p>
                                    <Link to="/app/postprojects" style={{ fontSize: "13px", color: "#2563eb", fontWeight: "600", textDecoration: "none" }}>
                                        Post your first project →
                                    </Link>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Recent Payments */}
                    <div className="profile-card experience-card">
                        <div className="card-heading">
                            <h2>
                                <i className="fa-solid fa-receipt"></i>
                                Recent Payments
                            </h2>
                            <Link to="/app/payments" className="view-all">
                                View All
                                <i className="fa-solid fa-arrow-right"></i>
                            </Link>
                        </div>

                        {payments.length > 0 ? (
                            payments.slice(0, 3).map((pay) => (
                                <div className="experience-item" key={pay._id} style={{ marginBottom: "14px" }}>
                                    <div className="experience-icon">
                                        <i className="fa-solid fa-indian-rupee-sign"></i>
                                    </div>
                                    <div className="experience-content">
                                        <h3>₹{Number(pay.amount || 0).toLocaleString("en-IN")}</h3>
                                        <div>
                                            <span className="company">{pay.freelancerName || "Freelancer"}</span>
                                            <span className="experience-date">
                                                {pay.paymentDate ? new Date(pay.paymentDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "Completed"}
                                            </span>
                                        </div>
                                        <p>
                                            {pay.projectName || "Project Payment"} • {pay.paymentType || "Completed"}
                                        </p>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div style={{ padding: "12px 0", color: "#64748b", fontSize: "14px" }}>
                                <p style={{ margin: 0 }}>No payments disbursed yet. Hire a freelancer and pay milestones securely via Razorpay.</p>
                            </div>
                        )}
                    </div>

                    {/* Recent Freelancer Review */}
                    <div className="profile-card review-card">
                        <div className="card-heading">
                            <h2>
                                <i className="fa-regular fa-star"></i>
                                Recent Freelancer Review
                            </h2>
                        </div>

                        {reviews.length > 0 ? (() => {
                            const latest = reviews[0];
                            const reviewerName = latest.reviewer?.username || "Freelancer";
                            const init = reviewerName.split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2) || "FL";
                            const stars = Math.round(Number(latest.star) || 5);
                            return (
                                <>
                                    <div className="review-content">
                                        <div className="review-user">
                                            <div className="review-avatar">{init}</div>
                                            <div>
                                                <strong>{reviewerName}</strong>
                                                <span>{latest.project?.name || "Freelancer"}</span>
                                            </div>
                                        </div>

                                        <div className="review-rating">
                                            {[1, 2, 3, 4, 5].map((n) => (
                                                <i key={n} className={n <= stars ? "fa-solid fa-star" : "fa-regular fa-star"}></i>
                                            ))}
                                        </div>
                                    </div>

                                    <p className="review-text">
                                        {latest.comment || "Great client with clear requirements and excellent communication."}
                                    </p>
                                </>
                            );
                        })() : (
                            <div style={{ padding: "12px 0", color: "#64748b", fontSize: "14px" }}>
                                <p style={{ margin: 0 }}>No freelancer reviews received yet.</p>
                            </div>
                        )}
                    </div>

                    {/* Currently Hiring */}
                    <div className="profile-card availability-card">
                        <div className="availability-content">
                            <div className="availability-icon">
                                <i className="fa-solid fa-user-plus"></i>
                            </div>
                            <div className="availability-info">
                                <h2>Currently Hiring</h2>
                                <p>Open to working with skilled freelancers for upcoming projects.</p>
                            </div>
                            <span className="available-badge">Hiring</span>
                        </div>
                    </div>
                </div>
            </section>
        </main> : (
            <LoadingScreen
                variant="page"
                title="Loading Client Profile..."
                subtitle="Fetching company stats, spending and freelancer reviews"
            />
        )
    );
}
