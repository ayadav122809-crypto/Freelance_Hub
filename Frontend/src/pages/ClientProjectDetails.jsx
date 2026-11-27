import React, { useContext, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { userContext } from "../context/UserContext";
import socket from "../assets/sockets/socket";

const DEFAULT_PROJECT_STAGES = [
  { id: 1, title: "Project Planning", description: "Requirements and project scope were finalized.", completed: false },
  { id: 2, title: "UI/UX Design", description: "Website interface and user experience design approved.", completed: false },
  { id: 3, title: "Frontend Development", description: "Product pages, shopping cart and checkout interface are being developed.", completed: false },
  { id: 4, title: "Backend & API Integration", description: "Server-side functionality and APIs will be integrated.", completed: false },
  { id: 5, title: "Testing & Deployment", description: "Final testing and production deployment.", completed: false }
];

export default function ClientProjectDetails() {

    const { id } = useParams();

    const { projectdata, fetchProjects } = useContext(userContext);

    const [projects, setProjects] = useState(null);
    const [applications, setApplications] = useState([]);
    const [loadingApps, setLoadingApps] = useState(true);
    const [hiringId, setHiringId] = useState(null);

    const stages = (projects?.stages && projects.stages.length === 5)
        ? projects.stages
        : DEFAULT_PROJECT_STAGES;
    const completedCount = stages.filter(s => s.completed).length;
    const currentProgress = projects?.progress !== undefined ? projects.progress : (completedCount * 20);

    useEffect(() => {
        const handleProgressUpdate = (data) => {
            if (data.projectId === id) {
                setProjects(prev => prev ? {
                    ...prev,
                    progress: data.progress,
                    stages: data.stages,
                    status: data.status
                } : prev);
            }
        };

        socket.on("project-progress-updated", handleProgressUpdate);
        return () => {
            socket.off("project-progress-updated", handleProgressUpdate);
        };
    }, [id]);

    const loadProject = async () => {
        if (!id) return;
        try {
            const res = await fetch(`http://localhost:4000/pjs/${id}`);
            const data = await res.json();
            if (Array.isArray(data) && data.length > 0) {
                setProjects(data[0]);
            }
        } catch (err) {
            console.error("Error fetching project:", err);
        }
    };

    const loadApplications = async () => {
        if (!id) return;
        setLoadingApps(true);
        try {
            const res = await fetch(`http://localhost:4000/projects/applications/${id}`);
            const data = await res.json();
            if (Array.isArray(data)) {
                const populated = await Promise.all(
                    data.map(async (app) => {
                        const fl = app.freelancer;
                        if (typeof fl === "string" || !fl?.username) {
                            const flId = typeof fl === "string" ? fl : fl?._id;
                            if (flId) {
                                try {
                                    const r = await fetch(`http://localhost:4000/users/${flId}`);
                                    const u = await r.json();
                                    const uObj = Array.isArray(u) ? u[0] : u;
                                    if (uObj && (uObj.username || uObj.name)) {
                                        return { ...app, freelancer: uObj };
                                    }
                                } catch (e) {
                                    console.error("Error resolving freelancer:", e);
                                }
                            }
                        }
                        return app;
                    })
                );
                setApplications(populated);
            }
        } catch (err) {
            console.error("Error fetching applications:", err);
        } finally {
            setLoadingApps(false);
        }
    };

    useEffect(() => {
        if (projectdata && projectdata.length > 0) {
            const pj = projectdata.find((p) => p._id === id);
            if (pj) setProjects(pj);
        }
        loadProject();
        loadApplications();
    }, [id]);

    const handleHire = async (freelancerId, freelancerName) => {
        if (!window.confirm(`Are you sure you want to hire ${freelancerName} for this project?`)) {
            return;
        }

        setHiringId(freelancerId);
        try {
            const res = await fetch(`http://localhost:4000/projects/hire/${id}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ freelancerId })
            });
            const data = await res.json().catch(() => ({}));
            if (res.ok) {
                alert(`🎉 Congratulations! ${freelancerName} has been successfully hired for this project.`);
                if (data.project) {
                    setProjects(data.project);
                } else {
                    loadProject();
                }
                loadApplications();
                if (fetchProjects) fetchProjects();
            } else {
                alert(data.message || `Failed to hire freelancer (HTTP Status: ${res.status}). Please restart your backend server if newly added endpoints are pending.`);
            }
        } catch (err) {
            console.error("Error hiring freelancer:", err);
            alert("Network error connecting to backend (http://localhost:4000). Please check if your backend terminal (node server.js) is running and restart it.");
        } finally {
            setHiringId(null);
        }
    };

    // console.log(projects);
    

    return (
       !projects? 
       <div>loading...</div>:
       
       <main className="main-content client-project-details-page">
            {/* =====================================================
                 PAGE HEADER
            ====================================================== */}
            <header className="page-header">
                <div className="header-left">
                    <h1>Project Details</h1>
                    <p>View project progress, freelancer details and project information.</p>
                </div>

                <div className="header-right">
                    {/* Search */}
                    <div className="search-box">
                        <i className="fa-solid fa-magnifying-glass"></i>
                        <input
                            type="text"
                            placeholder="Search projects or freelancers..."
                        />
                    </div>

                    {/* Notification */}
                    <div className="notification">
                        <i className="fa-regular fa-bell"></i>
                        <span className="notification-dot"></span>
                    </div>
                </div>
            </header>

            {/* =====================================================
                 PROJECT TITLE CARD
            ====================================================== */}
            <section className="project-heading-card">
                <div className="project-heading-left">
                    <div className="project-category">
                        {/* Web Development */}
                        {projects?.category}
                    </div>

                    <h2>
                        {/* E-commerce Website Development */}
                        {projects?.name}
                    </h2>

                    <p>
                        {/* Complete development of a modern e-commerce website with product management, shopping cart and secure checkout functionality. */}
                         {projects?.description}
                    </p>

                    <div className="project-meta">
                        <span>
                            <i className="fa-solid fa-hashtag"></i>
                            Project ID: FH-2026-1024
                        </span>

                        <span>
                            <i className="fa-regular fa-calendar"></i>
                            Started: 27 Aug 2026
                        </span>
                    </div>
                </div>

                <div className="project-heading-right">
                    <span className="status-badge" style={{
                        background: projects?.assignedFreelancer ? "#dcfce7" : "#eff6ff",
                        color: projects?.assignedFreelancer ? "#166534" : "#1d4ed8",
                        border: projects?.assignedFreelancer ? "1px solid #bbf7d0" : "1px solid #bfdbfe"
                    }}>
                        <i className="fa-solid fa-circle" style={{
                            color: projects?.assignedFreelancer ? "#16a34a" : "#2563eb",
                            fontSize: "8px"
                        }}></i>
                        {projects?.assignedFreelancer ? "In Progress" : "Open for Applications"}
                    </span>
                </div>
            </section>

            {/* =====================================================
                 SUMMARY CARDS
            ====================================================== */}
            <section className="summary-grid">
                {/* PROGRESS */}
                <div className="summary-card">
                    <div className="summary-icon blue">
                        <i className="fa-solid fa-chart-line"></i>
                    </div>
                    <div className="summary-info">
                        <span>Project Progress</span>
                        <strong>{currentProgress}%</strong>
                        <small>{currentProgress === 100 ? "🎉 Completed" : "On schedule"}</small>
                    </div>
                </div>

                {/* DEADLINE */}
                <div className="summary-card">
                    <div className="summary-icon orange">
                        <i className="fa-regular fa-clock"></i>
                    </div>
                    <div className="summary-info">
                        <span>Deadline</span>
                        <strong>
                            {/* 24 Sep 2026 */}
                            {projects?.deadline}
                            </strong>
                        <small>7 days remaining</small>
                    </div>
                </div>

                {/* BUDGET */}
                <div className="summary-card">
                    <div className="summary-icon green">
                        <i className="fa-solid fa-indian-rupee-sign"></i>
                    </div>
                    <div className="summary-info">
                        <span>Project Budget</span>
                        <strong>₹{projects?.budget}</strong>
                        <small>Fixed Price</small>
                    </div>
                </div>

                {/* TASKS */}
                <div className="summary-card">
                    <div className="summary-icon purple">
                        <i className="fa-solid fa-list-check"></i>
                    </div>
                    <div className="summary-info">
                        <span>Stages Completed</span>
                        <strong>{completedCount} / 5</strong>
                        <small>{5 - completedCount} stages remaining</small>
                    </div>
                </div>
            </section>

            {/* =====================================================
                 MAIN PROJECT AREA
            ====================================================== */}
            <section className="project-layout">
                {/* =====================================================
                     LEFT CONTENT
                ====================================================== */}
                <div className="project-main">
                    {/* PROJECT PROGRESS */}
                    <div className="content-card">
                        <div className="card-header">
                            <div>
                                <h2>Project Progress</h2>
                                <p>Current progress of your project (20% per completed stage).</p>
                            </div>
                            <strong className="progress-percentage" style={{ color: currentProgress === 100 ? "#10b981" : "#2563eb" }}>
                                {currentProgress}%
                            </strong>
                        </div>

                        <div className="large-progress-bar">
                            <div
                                className="large-progress-fill"
                                style={{ width: `${currentProgress}%`, transition: "width 0.5s cubic-bezier(0.4, 0, 0.2, 1)", background: currentProgress === 100 ? "#10b981" : "linear-gradient(90deg, #3b82f6 0%, #2563eb 100%)" }}
                            ></div>
                        </div>

                        <div className="progress-labels">
                            <span>Started: 27 Aug 2026</span>
                            <span>
                                {/* Deadline: 24 Sep 2026 */}
                                {projects?.deadline}
                            </span>
                        </div>
                    </div>

                    {/* PROJECT STAGES */}
                    <div className="content-card">
                        <div className="card-header">
                            <div>
                                <h2>Project Stages</h2>
                                <p>Track the progress of each project stage in real time.</p>
                            </div>
                            <span style={{ fontSize: "12px", fontWeight: "600", color: "#64748b" }}>
                                {completedCount} of 5 Completed
                            </span>
                        </div>

                        <div className="timeline">
                            {stages.map((stage, idx) => {
                                const isDone = Boolean(stage.completed);
                                const isNextInProgress = !isDone && (idx === 0 || stages[idx - 1].completed);

                                return (
                                    <div
                                        key={stage.id}
                                        className={`timeline-item ${isDone ? "completed" : isNextInProgress ? "current" : ""}`}
                                    >
                                        <div className="timeline-icon">
                                            <i className={isDone ? "fa-solid fa-check" : isNextInProgress ? "fa-solid fa-spinner fa-spin" : "fa-solid fa-lock"}></i>
                                        </div>
                                        <div className="timeline-content">
                                            <div className="timeline-top">
                                                <strong>{idx + 1}. {stage.title}</strong>
                                                <span style={{
                                                    color: isDone ? "#16a34a" : isNextInProgress ? "#2563eb" : "#64748b",
                                                    fontWeight: "600"
                                                }}>
                                                    {isDone ? "Completed (+20%)" : isNextInProgress ? "In Progress" : "Pending"}
                                                </span>
                                            </div>
                                            <p>{stage.description}</p>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* TECHNOLOGIES */}
                    <div className="content-card">
                        <div className="card-header">
                            <div>
                                <h2>Project Technologies</h2>
                                <p>Technologies being used for this project.</p>
                            </div>
                        </div>

                        <div className="technology-list">
                            {/* <span className="technology">
                            React.js
                            </span>
                            <span className="technology">Node.js</span>
                            <span className="technology">Express.js</span>
                            <span className="technology">MongoDB</span>
                            <span className="technology">JavaScript</span>
                            <span className="technology">REST API</span>
                            <span className="technology">HTML5</span>
                            <span className="technology">CSS3</span> */}
                          {/* <span className="technology"> {projects?.skills} </span>  */}
                     <div class="skills">
                    {/* {skills} */}
                    {projects.skills && projects.skills.map((skill)=>(
                        <span>{skill}</span>
                    ))}
                {/* <span>Node.js</span>
                <span>Stripe</span> */}

            </div>
                        </div>
                    </div>

                    {/* RECENT ACTIVITY */}
                    <div className="content-card">
                        <div className="card-header">
                            <div>
                                <h2>Recent Activity</h2>
                                <p>Latest updates from your project.</p>
                            </div>
                        </div>

                        <div className="activity-list">
                            <div className="activity-item">
                                <div className="activity-icon blue">
                                    <i className="fa-solid fa-file-arrow-up"></i>
                                </div>
                                <div className="activity-info">
                                    <strong>New work submitted</strong>
                                    <span>Rahul Sharma submitted the latest frontend development files.</span>
                                    <small>2 hours ago</small>
                                </div>
                            </div>

                            <div className="activity-item">
                                <div className="activity-icon green">
                                    <i className="fa-solid fa-circle-check"></i>
                                </div>
                                <div className="activity-info">
                                    <strong>UI/UX Design approved</strong>
                                    <span>You approved the website design stage.</span>
                                    <small>Yesterday</small>
                                </div>
                            </div>

                            <div className="activity-item">
                                <div className="activity-icon purple">
                                    <i className="fa-solid fa-message"></i>
                                </div>
                                <div className="activity-info">
                                    <strong>New message</strong>
                                    <span>Rahul Sharma sent a message about the checkout page.</span>
                                    <small>2 days ago</small>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* APPLIED FREELANCERS / PROPOSALS */}
                    <div className="content-card">
                        <div className="card-header">
                            <div>
                                <h2>Applied Freelancers ({applications.length})</h2>
                                <p>Freelancers who have submitted applications for this project.</p>
                            </div>
                        </div>

                        {loadingApps ? (
                            <div style={{ padding: "20px", textAlign: "center", color: "#64748b" }}>
                                <i className="fa-solid fa-spinner fa-spin"></i> Loading applications...
                            </div>
                        ) : applications.length === 0 ? (
                            <div style={{ padding: "24px", textAlign: "center", color: "#64748b" }}>
                                <i className="fa-solid fa-user-clock" style={{ fontSize: "2rem", marginBottom: "8px", display: "block", color: "#94a3b8" }}></i>
                                <p style={{ margin: "4px 0", fontWeight: "500" }}>No freelancers have applied for this project yet.</p>
                                <small>Once a freelancer applies from their project details page, their profile and contact options will appear here.</small>
                            </div>
                        ) : (
                            <div className="applicants-list" style={{ display: "flex", flexDirection: "column", gap: "12px", marginTop: "12px" }}>
                                {applications.map((app, index) => {
                                    const freelancer = app.freelancer || {};
                                    const name = freelancer.username || freelancer.name || "Freelancer";
                                    const initials = name.split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2) || "FL";
                                    const domain = freelancer.domain || freelancer.role || "Freelancer";
                                    const appliedDate = app.createdAt ? new Date(app.createdAt).toLocaleDateString("en-IN", { day: 'numeric', month: 'short', year: 'numeric' }) : "Recently";
                                    const assignedFlId = projects?.assignedFreelancer?._id || projects?.assignedFreelancer;
                                    const isHired = assignedFlId && (String(assignedFlId) === String(freelancer._id));
                                    const isAnyHired = Boolean(assignedFlId);

                                    return (
                                        <div key={app._id || index} style={{
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "space-between",
                                            padding: "16px",
                                            background: isHired ? "#f0fdf4" : "#f8fafc",
                                            border: isHired ? "1px solid #86efac" : "1px solid #e2e8f0",
                                            borderRadius: "10px",
                                            flexWrap: "wrap",
                                            gap: "12px"
                                        }}>
                                            <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                                                {freelancer.profileImg ? (
                                                    <img
                                                        src={`http://localhost:4000/img/${freelancer.profileImg}`}
                                                        alt={name}
                                                        style={{ width: "46px", height: "46px", borderRadius: "50%", objectFit: "cover" }}
                                                        onError={(e) => { e.target.style.display = 'none'; if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex'; }}
                                                    />
                                                ) : null}
                                                <div style={{
                                                    width: "46px",
                                                    height: "46px",
                                                    borderRadius: "50%",
                                                    background: isHired ? "#16a34a" : "#0284c7",
                                                    color: "#ffffff",
                                                    display: freelancer.profileImg ? "none" : "flex",
                                                    alignItems: "center",
                                                    justifyContent: "center",
                                                    fontWeight: "600",
                                                    fontSize: "16px"
                                                }}>
                                                    {initials}
                                                </div>
                                                <div>
                                                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                                        <strong style={{ fontSize: "15px", color: "#0f172a" }}>{name}</strong>
                                                        <span style={{
                                                            fontSize: "11px",
                                                            padding: "2px 8px",
                                                            borderRadius: "12px",
                                                            background: isHired ? "#dcfce7" : isAnyHired ? "#f1f5f9" : app.status === "completed" ? "#dcfce7" : app.status === "In Progress" ? "#e0e7ff" : "#fef3c7",
                                                            color: isHired ? "#15803d" : isAnyHired ? "#64748b" : app.status === "completed" ? "#166534" : app.status === "In Progress" ? "#3730a3" : "#92400e",
                                                            fontWeight: "600",
                                                            textTransform: "capitalize"
                                                        }}>
                                                            {isHired ? "Hired ✓" : isAnyHired ? "Position Filled" : (app.status || "Pending")}
                                                        </span>
                                                    </div>
                                                    <span style={{ fontSize: "13px", color: "#64748b", display: "block" }}>{domain}</span>
                                                    <small style={{ fontSize: "11px", color: "#94a3b8" }}>Applied: {appliedDate}</small>
                                                </div>
                                            </div>

                                            <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                                                {freelancer._id && (
                                                    <Link
                                                        to={`/app/clientfreelancerprofile/${freelancer._id}`}
                                                        style={{
                                                            padding: "7px 12px",
                                                            fontSize: "12px",
                                                            fontWeight: "600",
                                                            color: "#0284c7",
                                                            border: "1px solid #0284c7",
                                                            borderRadius: "6px",
                                                            textDecoration: "none",
                                                            display: "inline-flex",
                                                            alignItems: "center",
                                                            gap: "5px",
                                                            background: "#f0f9ff"
                                                        }}
                                                    >
                                                        <i className="fa-regular fa-user"></i> Profile
                                                    </Link>
                                                )}

                                                {isHired ? (
                                                    <span
                                                        style={{
                                                            padding: "7px 14px",
                                                            fontSize: "12px",
                                                            fontWeight: "600",
                                                            color: "#15803d",
                                                            background: "#dcfce7",
                                                            border: "1px solid #86efac",
                                                            borderRadius: "6px",
                                                            display: "inline-flex",
                                                            alignItems: "center",
                                                            gap: "5px"
                                                        }}
                                                    >
                                                        <i className="fa-solid fa-circle-check"></i> Hired
                                                    </span>
                                                ) : isAnyHired ? (
                                                    <span
                                                        style={{
                                                            padding: "7px 12px",
                                                            fontSize: "12px",
                                                            fontWeight: "500",
                                                            color: "#94a3b8",
                                                            background: "#f1f5f9",
                                                            border: "1px solid #e2e8f0",
                                                            borderRadius: "6px"
                                                        }}
                                                    >
                                                        Position Filled
                                                    </span>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        disabled={hiringId === freelancer._id}
                                                        onClick={() => handleHire(freelancer._id, name)}
                                                        style={{
                                                            padding: "7px 14px",
                                                            fontSize: "12px",
                                                            fontWeight: "600",
                                                            color: "#ffffff",
                                                            background: "#10b981",
                                                            border: "none",
                                                            borderRadius: "6px",
                                                            cursor: hiringId === freelancer._id ? "not-allowed" : "pointer",
                                                            display: "inline-flex",
                                                            alignItems: "center",
                                                            gap: "6px",
                                                            boxShadow: "0 2px 6px rgba(16, 185, 129, 0.3)"
                                                        }}
                                                    >
                                                        {hiringId === freelancer._id ? (
                                                            <>
                                                                <i className="fa-solid fa-spinner fa-spin"></i> Hiring...
                                                            </>
                                                        ) : (
                                                            <>
                                                                <i className="fa-solid fa-briefcase"></i> Hire
                                                            </>
                                                        )}
                                                    </button>
                                                )}

                                                <Link
                                                    to="/app/clientchat"
                                                    state={{ selectedUserId: freelancer._id }}
                                                    style={{
                                                        padding: "7px 12px",
                                                        fontSize: "12px",
                                                        fontWeight: "600",
                                                        background: "#0284c7",
                                                        color: "#ffffff",
                                                        borderRadius: "6px",
                                                        textDecoration: "none",
                                                        display: "inline-flex",
                                                        alignItems: "center",
                                                        gap: "5px"
                                                    }}
                                                >
                                                    <i className="fa-regular fa-comment"></i> Message
                                                </Link>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>

                {/* =====================================================
                     RIGHT SIDEBAR
                ====================================================== */}
                <div className="project-sidebar">
                    {/* FREELANCER */}
                    <div className="side-card">
                        <h3>Freelancer</h3>

                        {(() => {
                            const assignedFlId = projects?.assignedFreelancer?._id || projects?.assignedFreelancer;
                            let targetFl = null;
                            if (projects?.assignedFreelancer && typeof projects.assignedFreelancer === "object" && projects.assignedFreelancer.username) {
                                targetFl = projects.assignedFreelancer;
                            } else if (assignedFlId) {
                                const found = applications.find(a => String(a.freelancer?._id || a.freelancer) === String(assignedFlId));
                                if (found?.freelancer && typeof found.freelancer === "object") targetFl = found.freelancer;
                            }
                            if (!targetFl && applications.length > 0 && applications[0].freelancer) {
                                targetFl = applications[0].freelancer;
                            }

                            if (targetFl) {
                                const fullName = targetFl.username || targetFl.name || "Freelancer";
                                const domain = targetFl.domain || targetFl.role || "Freelancer";
                                const initials = fullName.split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2) || "FL";
                                const flId = targetFl._id;
                                const isOfficialHired = assignedFlId && String(assignedFlId) === String(flId);

                                return (
                                    <>
                                        <div className="freelancer-profile" style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                                            {targetFl.profileImg ? (
                                                <img
                                                    src={`http://localhost:4000/img/${targetFl.profileImg}`}
                                                    alt={fullName}
                                                    style={{ width: "46px", height: "46px", borderRadius: "50%", objectFit: "cover" }}
                                                    onError={(e) => { e.target.style.display = 'none'; if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex'; }}
                                                />
                                            ) : null}
                                            <div
                                                className="freelancer-avatar"
                                                style={{
                                                    display: targetFl.profileImg ? "none" : "flex",
                                                    width: "46px",
                                                    height: "46px",
                                                    borderRadius: "50%",
                                                    alignItems: "center",
                                                    justifyContent: "center",
                                                    background: isOfficialHired ? "#16a34a" : "#0284c7",
                                                    color: "#ffffff",
                                                    fontWeight: "600"
                                                }}
                                            >
                                                {initials}
                                            </div>
                                            <div>
                                                <strong style={{ fontSize: "16px", color: "#0f172a", display: "block" }}>{fullName}</strong>
                                                <span style={{ fontSize: "13px", color: "#64748b" }}>{domain}</span>
                                            </div>
                                        </div>

                                        <div className="verified" style={{ 
                                            marginTop: "10px", 
                                            color: isOfficialHired ? "#15803d" : "#0284c7",
                                            background: isOfficialHired ? "#dcfce7" : "#f0f9ff",
                                            padding: "4px 10px",
                                            borderRadius: "12px",
                                            display: "inline-flex",
                                            alignItems: "center",
                                            gap: "6px",
                                            fontSize: "12px",
                                            fontWeight: "600"
                                        }}>
                                            <i className="fa-solid fa-circle-check"></i>
                                            {isOfficialHired ? "Hired Freelancer" : "Applied Candidate"}
                                        </div>

                                        <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginTop: "16px" }}>
                                            {flId && (
                                                <Link
                                                    to={`/app/clientfreelancerprofile/${flId}`}
                                                    style={{
                                                        display: "flex",
                                                        alignItems: "center",
                                                        justifyContent: "center",
                                                        gap: "8px",
                                                        padding: "10px 14px",
                                                        fontSize: "14px",
                                                        fontWeight: "600",
                                                        color: "#0284c7",
                                                        border: "1px solid #0284c7",
                                                        borderRadius: "8px",
                                                        textDecoration: "none",
                                                        background: "#f0f9ff"
                                                    }}
                                                >
                                                    <i className="fa-regular fa-user"></i>
                                                    Freelancer Profile
                                                </Link>
                                            )}

                                            {!isOfficialHired && flId && (
                                                <button
                                                    type="button"
                                                    disabled={hiringId === flId}
                                                    onClick={() => handleHire(flId, fullName)}
                                                    style={{
                                                        display: "flex",
                                                        alignItems: "center",
                                                        justifyContent: "center",
                                                        gap: "8px",
                                                        padding: "10px 14px",
                                                        fontSize: "14px",
                                                        fontWeight: "600",
                                                        color: "#ffffff",
                                                        background: "#10b981",
                                                        border: "none",
                                                        borderRadius: "8px",
                                                        cursor: "pointer"
                                                    }}
                                                >
                                                    <i className="fa-solid fa-briefcase"></i>
                                                    Hire Freelancer
                                                </button>
                                            )}

                                            {flId && (
                                                <Link
                                                    to="/app/clientchat"
                                                    state={{ selectedUserId: flId }}
                                                    className="message-btn"
                                                    style={{
                                                        margin: 0,
                                                        display: "flex",
                                                        alignItems: "center",
                                                        justifyContent: "center",
                                                        gap: "8px",
                                                        padding: "10px 14px",
                                                        borderRadius: "8px",
                                                        fontSize: "14px",
                                                        fontWeight: "600"
                                                    }}
                                                >
                                                    <i className="fa-regular fa-comment"></i>
                                                    Message Freelancer
                                                </Link>
                                            )}
                                        </div>
                                    </>
                                );
                            }

                            return (
                                <div style={{ padding: "14px 0", color: "#64748b", fontSize: "14px" }}>
                                    <p style={{ fontWeight: "500", margin: "0 0 4px" }}>No freelancer hired yet</p>
                                    <small>Once a freelancer applies, their details and options will appear here.</small>
                                </div>
                            );
                        })()}
                    </div>

                    {/* PROJECT INFORMATION */}
                    <div className="side-card">
                        <h3>Project Information</h3>

                        <div className="info-list">
                            <div className="info-row">
                                <span>Category</span>
                                <strong>
                                    {/* Web Development */}
                                    {projects?.category}
                                    </strong>
                            </div>

                            <div className="info-row">
                                <span>Project Type</span>
                                <strong>Fixed Price</strong>
                            </div>

                            <div className="info-row">
                                <span>Budget</span>
                                <strong>
                                    {/* ₹45,000 */}
                                    ₹{projects?.budget}
                                    </strong>
                            </div>

                            <div className="info-row">
                                <span>Start Date</span>
                                <strong>27 Aug 2026</strong>
                            </div>

                            <div className="info-row">
                                <span>Deadline</span>
                                <strong>
                                    {/* 24 Sep 2026 */}
                                    {projects?.deadline}
                                    </strong>
                            </div>

                            <div className="info-row">
                                <span>Status</span>
                                <strong className="status-text">In Progress</strong>
                            </div>
                        </div>
                    </div>

                    {/* DEADLINE */}
                    <div className="deadline-card">
                        <div className="deadline-icon">
                            <i className="fa-regular fa-clock"></i>
                        </div>
                        <div>
                            <span>Project Deadline</span>
                            <strong>
                                {/* 24 September 2026 */}
                                {projects?.deadline}
                                </strong>
                            <small>7 days remaining</small>
                        </div>
                    </div>

                    {/* ACTIONS */}
                    <div className="side-card">
                        <h3>Project Actions</h3>

                        <a href="#contact" className="side-action">
                            <i className="fa-regular fa-comment"></i>
                            Contact Freelancer
                        </a>

                        <a href="#files" className="side-action">
                            <i className="fa-solid fa-file-arrow-down"></i>
                            View Project Files
                        </a>

                        <a href="#review" className="side-action">
                            <i className="fa-solid fa-circle-check"></i>
                            Review Submitted Work
                        </a>
                    </div>
                </div>
            </section>
        </main>
       
    );
}