import React, { useContext, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { userContext } from "../context/UserContext";
import socket from "../assets/sockets/socket";

import { BACKEND_URL } from "../config/api";
import NotificationBell from "../components/NotificationBell";
import LoadingScreen from "../components/LoadingScreen";
const DEFAULT_PROJECT_STAGES = [
  { id: 1, title: "Project Planning", description: "Requirements and project scope were finalized.", completed: false },
  { id: 2, title: "UI/UX Design", description: "Website interface and user experience design approved.", completed: false },
  { id: 3, title: "Frontend Development", description: "Product pages, shopping cart and checkout interface are being developed.", completed: false },
  { id: 4, title: "Backend & API Integration", description: "Server-side functionality and APIs will be integrated.", completed: false },
  { id: 5, title: "Testing & Deployment", description: "Final testing and production deployment.", completed: false }
];

export default function ProjectDetails() {

    const { id } = useParams();
    const { projectdata, user, fetchProjects } = useContext(userContext);

    const [project, setProject] = useState(null);
    const [applyStatus, setApplyStatus] = useState("");
    const [applicationsCount, setApplicationsCount] = useState(0);
    const [clientReviews, setClientReviews] = useState([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [updatingStageId, setUpdatingStageId] = useState(null);

    const clientId = project?.client?._id
        ? String(project.client._id)
        : (project?.client ? String(project.client) : null);
    const clientName = project?.client?.username || project?.client?.name || "Client";
    const clientInitials = clientName
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((n) => n[0])
        .join("")
        .toUpperCase() || "CL";

    const clientProjects = useMemo(() => {
        if (!clientId) return project ? [project] : [];
        const matched = (projectdata || []).filter((pj) => {
            const cId = pj?.client?._id ? String(pj.client._id) : (pj?.client ? String(pj.client) : null);
            return cId === clientId;
        });
        return matched.length > 0 ? matched : (project ? [project] : []);
    }, [projectdata, clientId, project]);

    const clientProjectCount = clientProjects.length;
    const clientHiredCount = clientProjects.filter((pj) => Boolean(pj.assignedFreelancer)).length;
    const clientHireRate = clientProjectCount > 0
        ? `${Math.round((clientHiredCount / clientProjectCount) * 100)}%`
        : "0%";

    const clientAvgRating = clientReviews.length > 0
        ? (clientReviews.reduce((sum, r) => sum + (Number(r.star) || 0), 0) / clientReviews.length).toFixed(1)
        : (project?.client?.rating ? Number(project.client.rating).toFixed(1) : "New");

    const isAssigned = Boolean(project?.assignedFreelancer);
    const hiredFreelancerId = project?.assignedFreelancer?._id 
        ? String(project.assignedFreelancer._id) 
        : (project?.assignedFreelancer ? String(project.assignedFreelancer) : null);
    const currentUserId = user?._id ? String(user._id) : null;
    const isCurrentUserHired = Boolean(hiredFreelancerId && currentUserId && hiredFreelancerId === currentUserId);
    const isOtherFreelancerHired = Boolean(isAssigned && !isCurrentUserHired);

    const stages = (project?.stages && project.stages.length === 5)
        ? project.stages
        : DEFAULT_PROJECT_STAGES;
    const completedCount = stages.filter(s => s.completed).length;
    const progress = project?.progress !== undefined ? project.progress : (completedCount * 20);

    const handleToggleStage = async (stageId, newCompleted) => {
        setUpdatingStageId(stageId);
        try {
            const res = await fetch(`${BACKEND_URL}/projects/${id}/stage/toggle`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ stageId, completed: newCompleted })
            });
            const data = await res.json().catch(() => ({}));
            if (res.ok) {
                if (data.project) {
                    setProject(data.project);
                } else if (data.stages) {
                    setProject(prev => ({
                        ...prev,
                        stages: data.stages,
                        progress: data.progress,
                        status: data.status
                    }));
                }
                if (fetchProjects) fetchProjects();
            } else {
                alert(data.message || "Failed to update project stage");
            }
        } catch (err) {
            console.error("Error toggling stage:", err);
            alert("Error updating project stage. Check backend connection.");
        } finally {
            setUpdatingStageId(null);
        }
    };

    const refreshProjectDetails = () => {
        if (!id) return;
        fetch(`${BACKEND_URL}/pjs/${id}`)
            .then(res => res.json())
            .then(data => {
                if (Array.isArray(data) && data.length > 0) {
                    setProject(data[0]);
                }
            })
            .catch(err => console.error("Error fetching project details:", err));

        if (id) {
            fetch(`${BACKEND_URL}/projects/applications/${id}`)
                .then(res => res.json())
                .then(apps => {
                    if (Array.isArray(apps)) {
                        setApplicationsCount(apps.length);
                        if (user?._id && apps.some(a => (a.freelancer === user._id || a.freelancer?._id === user._id))) {
                            setApplyStatus("Applied");
                        }
                    }
                })
                .catch(err => console.error("Error checking application status:", err));
        }
    };

    useEffect(() => {
        const handleProgress = (data) => {
            if (data.projectId === id) {
                setProject(prev => prev ? {
                    ...prev,
                    progress: data.progress,
                    stages: data.stages,
                    status: data.status
                } : prev);
            }
        };
        const handleHired = (data) => {
            if (data.projectId === id) {
                refreshProjectDetails();
            }
        };
        const handleFocus = () => {
            if (document.visibilityState === "visible" || !document.hidden) {
                refreshProjectDetails();
            }
        };

        socket.on("project-progress-updated", handleProgress);
        socket.on("project-hired", handleHired);
        window.addEventListener("focus", handleFocus);
        return () => {
            socket.off("project-progress-updated", handleProgress);
            socket.off("project-hired", handleHired);
            window.removeEventListener("focus", handleFocus);
        };
    }, [id, user?._id]);

    useEffect(() => {
        let pj = projectdata?.filter(pj => pj._id === id);
        if (pj && pj.length > 0) {
            setProject(pj[0]);
        } else if (id) {
            fetch(`${BACKEND_URL}/pjs/${id}`)
                .then(res => res.json())
                .then(data => {
                    if (Array.isArray(data) && data.length > 0) {
                        setProject(data[0]);
                    }
                })
                .catch(err => console.error("Error fetching project details:", err));
        }

        // Check if current user already applied & count proposals for this project
        if (id) {
            fetch(`${BACKEND_URL}/projects/applications/${id}`)
                .then(res => res.json())
                .then(apps => {
                    if (Array.isArray(apps)) {
                        setApplicationsCount(apps.length);
                        if (user?._id && apps.some(a => (a.freelancer === user._id || a.freelancer?._id === user._id))) {
                            setApplyStatus("Applied");
                        }
                    }
                })
                .catch(err => console.error("Error checking application status:", err));
        }
    }, [id, projectdata, user?._id]);

    useEffect(() => {
        if (!clientId) {
            setClientReviews([]);
            return;
        }
        fetch(`${BACKEND_URL}/user/reviews/${clientId}`)
            .then((res) => (res.ok ? res.json() : []))
            .then((data) => {
                if (Array.isArray(data)) setClientReviews(data);
            })
            .catch((err) => console.error("Error fetching client reviews:", err));
    }, [clientId]);

    const handleApply = async () => {
        if (isCurrentUserHired) {
            alert("You are already hired for this project!");
            return;
        }
        if (isOtherFreelancerHired) {
            alert("This position has already been filled.");
            return;
        }

        if (!user?._id) {
            alert("Please log in as a freelancer to apply.");
            return;
        }

        if (user.role && user.role.toLowerCase() === "client") {
            alert("Clients cannot apply for projects. Please log in as a freelancer.");
            return;
        }

        setIsSubmitting(true);
        try {
            const res = await fetch(`${BACKEND_URL}/projects/apply/${id}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ freelancer: user._id })
            });
            const data = await res.json();
            if (res.ok) {
                setApplyStatus("Applied");
                if (fetchProjects) await fetchProjects();
                alert("Application submitted successfully!");
            } else {
                alert(data.message || "Failed to apply.");
                if (data.message && data.message.toLowerCase().includes("already applied")) {
                    setApplyStatus("Applied");
                }
            }
        } catch (err) {
            console.error("Apply error:", err);
            alert("Network error submitting application.");
        } finally {
            setIsSubmitting(false);
        }
    };



    return (

        !project ? (
            <LoadingScreen
                variant="page"
                title="Loading Project Details..."
                subtitle="Fetching requirements, stages and applications"
            />
        ) : <main className="main-content">
            {/* TOP HEADER */}
            <header className="top-header">
                <div className="header-left">
                    <h1>Project Details</h1>
                    <p>Review the complete project requirements before submitting your application.</p>
                </div>

                <div className="header-right">
                    <div className="search-box">
                        <i className="fa-solid fa-magnifying-glass"></i>
                        <input
                            type="text"
                            placeholder="Search projects or clients..."
                        />
                    </div>

                    <NotificationBell />
                </div>
            </header>

            {/* BACK LINK */}
            <Link to="/app/findwork" className="back-link">
                <i className="fa-solid fa-arrow-left"></i>
                Back to Find Work
            </Link>

            {/* PROJECT HERO */}
            <section className="project-hero">
                <div className="hero-left">
                    <div className="hero-category">
                        Full Stack Development
                    </div>

                    <h2>{project.name}</h2>

                    <div className="hero-client">
                        <div className="client-avatar">TS</div>
                        <div>
                            <strong>{project.client?.username ? project.client?.username : "demo"}</strong>
                            <span className="verified-text">
                                Verified Client
                                <i className="fa-solid fa-circle-check"></i>
                            </span>
                        </div>
                    </div>
                </div>

                <div className="hero-right">
                    {isCurrentUserHired ? (
                        <span className="hiring-badge" style={{ backgroundColor: "#10b981", color: "#ffffff", borderColor: "#059669" }}>
                            <i className="fa-solid fa-circle-check"></i>
                            Hired / Active Project
                        </span>
                    ) : isOtherFreelancerHired ? (
                        <span className="hiring-badge" style={{ backgroundColor: "#64748b", color: "#ffffff", borderColor: "#475569" }}>
                            <i className="fa-solid fa-lock"></i>
                            Position Filled
                        </span>
                    ) : (
                        <span className="hiring-badge">
                            <i className="fa-solid fa-bolt"></i>
                            Hiring Fast
                        </span>
                    )}

                    <span className="posted">
                        <i className="fa-regular fa-clock"></i>
                        {project.deadline ? `Deadline: ${project.deadline}` : "Posted recently"}
                    </span>
                </div>
            </section>

            {/* PROJECT INFORMATION (TWO COLUMNS) */}
            <section className="project-info-grid">
                {/* LEFT COLUMN - MAIN DETAILS */}
                <div className="project-main">
                    {/* HIRED CONGRATULATIONS BANNER */}
                    {isCurrentUserHired && (
                        <div style={{
                            background: "linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)",
                            border: "1px solid #6ee7b7",
                            borderRadius: "14px",
                            padding: "20px 24px",
                            marginBottom: "20px",
                            display: "flex",
                            alignItems: "center",
                            gap: "16px",
                            boxShadow: "0 2px 8px rgba(16, 185, 129, 0.12)"
                        }}>
                            <div style={{
                                width: "48px",
                                height: "48px",
                                borderRadius: "12px",
                                background: "#10b981",
                                color: "#ffffff",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontSize: "22px",
                                flexShrink: 0
                            }}>
                                <i className="fa-solid fa-trophy"></i>
                            </div>
                            <div>
                                <h3 style={{ margin: "0 0 4px 0", fontSize: "17px", fontWeight: "700", color: "#065f46" }}>
                                    🎉 Congratulations! You have been hired by the client!
                                </h3>
                                <p style={{ margin: 0, fontSize: "14px", color: "#047857", lineHeight: "1.5" }}>
                                    The client has appointed you as the official freelancer for this project. This project is now active in your workspace. You can track deliverables and milestones in <strong>My Projects</strong>.
                                </p>
                            </div>
                        </div>
                    )}

                    {/* POSITION FILLED NOTICE */}
                    {isOtherFreelancerHired && (
                        <div style={{
                            background: "#f8fafc",
                            border: "1px solid #cbd5e1",
                            borderRadius: "14px",
                            padding: "16px 20px",
                            marginBottom: "20px",
                            display: "flex",
                            alignItems: "center",
                            gap: "14px"
                        }}>
                            <i className="fa-solid fa-lock" style={{ fontSize: "22px", color: "#64748b", flexShrink: 0 }}></i>
                            <div>
                                <strong style={{ color: "#334155", fontSize: "15px", display: "block" }}>Position Filled</strong>
                                <span style={{ color: "#64748b", fontSize: "13px" }}>
                                    The client has already selected and hired a freelancer for this project. New applications are no longer being accepted.
                                </span>
                            </div>
                        </div>
                    )}

                    {/* PROJECT PROGRESS & STAGES (Interactive for hired freelancer) */}
                    {(isCurrentUserHired || isAssigned) && (
                        <>
                            {/* PROJECT PROGRESS */}
                            <div className="details-card" style={{ marginBottom: "20px" }}>
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
                                    <div>
                                        <h2 style={{ fontSize: "18px", fontWeight: "700", color: "#0f172a", display: "flex", alignItems: "center", gap: "8px", margin: "0 0 4px 0" }}>
                                            <i className="fa-solid fa-chart-line" style={{ color: "#2563eb" }}></i>
                                            Project Progress
                                        </h2>
                                        <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>
                                            {isCurrentUserHired 
                                                ? "Track and tick off project stages as you finish them. Each stage increases client progress by 20%." 
                                                : "Overall progress of this project."}
                                        </p>
                                    </div>
                                    <div style={{
                                        fontSize: "24px",
                                        fontWeight: "800",
                                        color: progress === 100 ? "#10b981" : "#2563eb",
                                        background: progress === 100 ? "#ecfdf5" : "#eff6ff",
                                        padding: "6px 16px",
                                        borderRadius: "12px",
                                        border: `1px solid ${progress === 100 ? "#a7f3d0" : "#bfdbfe"}`
                                    }}>
                                        {progress}%
                                    </div>
                                </div>

                                <div style={{
                                    width: "100%",
                                    height: "12px",
                                    backgroundColor: "#e2e8f0",
                                    borderRadius: "999px",
                                    overflow: "hidden"
                                }}>
                                    <div style={{
                                        width: `${progress}%`,
                                        height: "100%",
                                        background: progress === 100 ? "#10b981" : "linear-gradient(90deg, #3b82f6 0%, #2563eb 100%)",
                                        borderRadius: "999px",
                                        transition: "width 0.5s cubic-bezier(0.4, 0, 0.2, 1)"
                                    }}></div>
                                </div>

                                <div style={{ display: "flex", justifyContent: "space-between", marginTop: "10px", fontSize: "12px", color: "#64748b" }}>
                                    <span><strong>{completedCount} of 5</strong> stages completed</span>
                                    <span>{progress === 100 ? "🎉 All Milestones Completed!" : `${100 - progress}% remaining to completion`}</span>
                                </div>
                            </div>

                            {/* PROJECT STAGES (5 CHUNKS) */}
                            <div className="details-card" style={{ marginBottom: "20px" }}>
                                <div className="card-heading" style={{ marginBottom: "16px" }}>
                                    <div>
                                        <h2 style={{ fontSize: "18px", fontWeight: "700", color: "#0f172a", display: "flex", alignItems: "center", gap: "8px", margin: "0 0 4px 0" }}>
                                            <i className="fa-solid fa-list-check" style={{ color: "#2563eb" }}></i>
                                            Project Stages & Milestones
                                        </h2>
                                        <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>
                                            {isCurrentUserHired 
                                                ? "Click \"Mark as Done\" on each stage as you finish. The client will see progress increase by 20% in real-time."
                                                : "Milestone stages tracked for this project."}
                                        </p>
                                    </div>
                                </div>

                                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                                    {stages.map((stage, idx) => {
                                        const isDone = Boolean(stage.completed);
                                        const isNextInProgress = !isDone && (idx === 0 || stages[idx - 1].completed);
                                        const isUpdating = updatingStageId === stage.id;

                                        return (
                                            <div
                                                key={stage.id}
                                                style={{
                                                    display: "flex",
                                                    gap: "16px",
                                                    padding: "16px",
                                                    borderRadius: "12px",
                                                    background: isDone ? "#f0fdf4" : isNextInProgress ? "#eff6ff" : "#f8fafc",
                                                    border: `1px solid ${isDone ? "#bbf7d0" : isNextInProgress ? "#bfdbfe" : "#e2e8f0"}`,
                                                    alignItems: "center",
                                                    justifyContent: "space-between",
                                                    flexWrap: "wrap"
                                                }}
                                            >
                                                <div style={{ display: "flex", gap: "14px", alignItems: "center", minWidth: "260px", flex: 1 }}>
                                                    <div
                                                        style={{
                                                            width: "38px",
                                                            height: "38px",
                                                            borderRadius: "50%",
                                                            display: "flex",
                                                            alignItems: "center",
                                                            justifyContent: "center",
                                                            background: isDone ? "#10b981" : isNextInProgress ? "#2563eb" : "#94a3b8",
                                                            color: "#ffffff",
                                                            fontSize: "15px",
                                                            flexShrink: 0
                                                        }}
                                                    >
                                                        <i className={isDone ? "fa-solid fa-check" : isNextInProgress ? "fa-solid fa-spinner fa-spin" : "fa-solid fa-lock"}></i>
                                                    </div>
                                                    <div>
                                                        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                                                            <strong style={{ fontSize: "15px", color: "#0f172a" }}>
                                                                {idx + 1}. {stage.title}
                                                            </strong>
                                                            <span style={{
                                                                fontSize: "11px",
                                                                fontWeight: "600",
                                                                padding: "2px 8px",
                                                                borderRadius: "6px",
                                                                background: isDone ? "#dcfce7" : isNextInProgress ? "#dbeafe" : "#f1f5f9",
                                                                color: isDone ? "#15803d" : isNextInProgress ? "#1d4ed8" : "#64748b"
                                                            }}>
                                                                {isDone ? "Completed (+20%)" : isNextInProgress ? "In Progress" : "Pending"}
                                                            </span>
                                                        </div>
                                                        <p style={{ margin: "4px 0 0 0", fontSize: "13px", color: "#64748b" }}>
                                                            {stage.description}
                                                        </p>
                                                    </div>
                                                </div>

                                                {/* ACTION FOR HIRED FREELANCER */}
                                                {isCurrentUserHired && (
                                                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                                        {isDone ? (
                                                            <>
                                                                <span style={{
                                                                    fontSize: "12px",
                                                                    fontWeight: "600",
                                                                    color: "#16a34a",
                                                                    display: "inline-flex",
                                                                    alignItems: "center",
                                                                    gap: "4px"
                                                                }}>
                                                                    <i className="fa-solid fa-circle-check"></i> Done
                                                                </span>
                                                                <button
                                                                    type="button"
                                                                    disabled={isUpdating}
                                                                    onClick={() => handleToggleStage(stage.id, false)}
                                                                    style={{
                                                                        padding: "5px 10px",
                                                                        fontSize: "11px",
                                                                        borderRadius: "6px",
                                                                        border: "1px solid #cbd5e1",
                                                                        background: "#ffffff",
                                                                        color: "#64748b",
                                                                        cursor: isUpdating ? "not-allowed" : "pointer"
                                                                    }}
                                                                    title="Mark as incomplete"
                                                                >
                                                                    {isUpdating ? <i className="fa-solid fa-spinner fa-spin"></i> : "Undo"}
                                                                </button>
                                                            </>
                                                        ) : (
                                                            <button
                                                                type="button"
                                                                disabled={isUpdating}
                                                                onClick={() => handleToggleStage(stage.id, true)}
                                                                style={{
                                                                    padding: "7px 14px",
                                                                    borderRadius: "8px",
                                                                    border: "none",
                                                                    background: "#10b981",
                                                                    color: "#ffffff",
                                                                    fontWeight: "600",
                                                                    fontSize: "12px",
                                                                    cursor: isUpdating ? "not-allowed" : "pointer",
                                                                    display: "flex",
                                                                    alignItems: "center",
                                                                    gap: "6px",
                                                                    boxShadow: "0 2px 6px rgba(16, 185, 129, 0.25)",
                                                                    whiteSpace: "nowrap"
                                                                }}
                                                            >
                                                                {isUpdating ? (
                                                                    <>
                                                                        <i className="fa-solid fa-spinner fa-spin"></i> Updating...
                                                                    </>
                                                                ) : (
                                                                    <>
                                                                        <i className="fa-solid fa-check"></i> Mark as Done (+20%)
                                                                    </>
                                                                )}
                                                            </button>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </>
                    )}

                    {/* PROJECT DESCRIPTION */}
                    <div className="details-card">
                        <div className="card-heading">
                            <h2>
                                <i className="fa-regular fa-file-lines"></i>
                                Project Description
                            </h2>
                        </div>
                        <p>
                            {project.description}
                        </p>

                    </div>

                    {/* PROJECT OBJECTIVES */}
                    <div className="details-card">
                        <div className="card-heading">
                            <h2>
                                <i className="fa-solid fa-bullseye"></i>
                                Project Objectives
                            </h2>
                        </div>
                        <ul className="detail-list">
                            <li>
                                <i className="fa-solid fa-check"></i>
                                Build a modern and user-friendly e-commerce website.
                            </li>
                            <li>
                                <i className="fa-solid fa-check"></i>
                                Implement product, category and inventory management.
                            </li>
                            <li>
                                <i className="fa-solid fa-check"></i>
                                Develop shopping cart and checkout functionality.
                            </li>
                            <li>
                                <i className="fa-solid fa-check"></i>
                                Build APIs and connect the frontend with the database.
                            </li>
                        </ul>
                    </div>

                    {/* EXPECTED DELIVERABLES */}
                    <div className="details-card">
                        <div className="card-heading">
                            <h2>
                                <i className="fa-solid fa-list-check"></i>
                                Expected Deliverables
                            </h2>
                        </div>
                        <div className="deliverable-list">
                            <div className="deliverable-item">
                                <div className="deliverable-icon">
                                    <i className="fa-regular fa-window-maximize"></i>
                                </div>
                                <div>
                                    <strong>Frontend Application</strong>
                                    <span>Responsive and user-friendly shopping interface.</span>
                                </div>
                            </div>

                            <div className="deliverable-item">
                                <div className="deliverable-icon">
                                    <i className="fa-solid fa-server"></i>
                                </div>
                                <div>
                                    <strong>Backend & APIs</strong>
                                    <span>Secure APIs for users, products, orders and payments.</span>
                                </div>
                            </div>

                            <div className="deliverable-item">
                                <div className="deliverable-icon">
                                    <i className="fa-solid fa-database"></i>
                                </div>
                                <div>
                                    <strong>Database Integration</strong>
                                    <span>Properly structured database with required collections.</span>
                                </div>
                            </div>

                            <div className="deliverable-item">
                                <div className="deliverable-icon">
                                    <i className="fa-solid fa-shield-halved"></i>
                                </div>
                                <div>
                                    <strong>Authentication & Security</strong>
                                    <span>Secure login, registration and protected routes.</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* REQUIRED SKILLS & TECHNOLOGIES */}
                    <div className="details-card">
                        <div className="card-heading">
                            <h2>
                                <i className="fa-solid fa-layer-group"></i>
                                Required Skills & Technologies
                            </h2>
                        </div>
                        <div className="technology-list">
                            {/* {project.skills} */}
                            {project.skills &&
                                (Array.isArray(project.skills)
                                    ? project.skills.map(skill => (
                                        <span key={skill}>{skill.trim()}</span>
                                    ))
                                    : project.skills.split(/[, ]+/).map((skill, index) => (
                                        <span key={index}>{skill.trim()}</span>
                                    ))
                                )}
                        </div>
                    </div>

                    {/* ADDITIONAL REQUIREMENTS */}
                    <div className="details-card">
                        <div className="card-heading">
                            <h2>
                                <i className="fa-solid fa-circle-info"></i>
                                Additional Requirements
                            </h2>
                        </div>
                        <ul className="detail-list">
                            <li>
                                <i className="fa-solid fa-check"></i>
                                Previous experience with e-commerce projects is preferred.
                            </li>
                            <li>
                                <i className="fa-solid fa-check"></i>
                                Code should be clean, organized and maintainable.
                            </li>
                            <li>
                                <i className="fa-solid fa-check"></i>
                                Freelancer should provide regular project updates.
                            </li>
                            <li>
                                <i className="fa-solid fa-check"></i>
                                Final source code and documentation must be provided.
                            </li>
                        </ul>
                    </div>
                </div>

                {/* RIGHT COLUMN - SIDEBAR */}
                <aside className="project-side">
                    {/* PROJECT SUMMARY */}
                    <div className="project-summary-card">
                        <div className="summary-heading">
                            <h2>Project Summary</h2>
                        </div>

                        <div className="summary-item">
                            <span>
                                <i className="fa-solid fa-indian-rupee-sign"></i>
                                Budget
                            </span>
                            <strong>{project.budget}</strong>
                        </div>

                        <div className="summary-item">
                            <span>
                                <i className="fa-regular fa-clock"></i>
                                Deadline
                            </span>
                            <strong>{project.deadline}</strong>
                        </div>

                        <div className="summary-item">
                            <span>
                                <i className="fa-solid fa-pen-to-square"></i>
                                Project Type
                            </span>
                            <strong>Fixed Price</strong>
                        </div>

                        <div className="summary-item">
                            <span>
                                <i className="fa-solid fa-users"></i>
                                Proposals
                            </span>
                            <strong>{applicationsCount || (Array.isArray(project.Applications) ? project.Applications.length : 0)}</strong>
                        </div>

                        <div className="summary-item">
                            <span>
                                <i className="fa-solid fa-chart-line"></i>
                                Category
                            </span>
                            <strong>{project.category || "Project"}</strong>
                        </div>
                    </div>

                    {/* ABOUT THE CLIENT */}
                    <div className="side-card">
                        <div className="side-card-heading">
                            <h2>
                                <i className="fa-regular fa-user"></i>
                                About the Client
                            </h2>
                        </div>

                        <div className="side-client">
                            <div className="side-client-avatar" style={{ overflow: "hidden" }}>
                                {project.client?.profileImg ? (
                                    <img
                                        src={`${BACKEND_URL}/img/${project.client.profileImg}`}
                                        alt={clientName}
                                        style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "50%" }}
                                        onError={(e) => { e.target.style.display = "none"; }}
                                    />
                                ) : (
                                    clientInitials
                                )}
                            </div>
                            <div>
                                <strong>{clientName}</strong>
                                <span>
                                    <i className="fa-solid fa-circle-check"></i>
                                    {project.client?.company ? project.client.company : "Verified Client"}
                                </span>
                            </div>
                        </div>

                        <div className="client-stats">
                            <div>
                                <strong>{clientProjectCount}</strong>
                                <span>Projects</span>
                            </div>

                            <div>
                                <strong>{clientAvgRating}</strong>
                                <span>Rating</span>
                            </div>

                            <div>
                                <strong>{clientHireRate}</strong>
                                <span>Hire Rate</span>
                            </div>
                        </div>
                    </div>

                    {/* READY TO APPLY / ACTION CARD */}
                    <div className="apply-card" style={isCurrentUserHired ? { borderColor: "#10b981" } : isOtherFreelancerHired ? { opacity: 0.95 } : {}}>
                        <div className="apply-icon" style={isCurrentUserHired ? { backgroundColor: "#ecfdf5", color: "#10b981" } : isOtherFreelancerHired ? { backgroundColor: "#f1f5f9", color: "#64748b" } : {}}>
                            <i className={isCurrentUserHired ? "fa-solid fa-circle-check" : isOtherFreelancerHired ? "fa-solid fa-lock" : "fa-solid fa-paper-plane"}></i>
                        </div>

                        <h2>
                            {isCurrentUserHired 
                                ? "You're Hired!" 
                                : isOtherFreelancerHired 
                                    ? "Position Filled" 
                                    : "Ready to Apply?"}
                        </h2>

                        <p>
                            {isCurrentUserHired
                                ? "You are the officially appointed freelancer on this project. Track progress, submit deliverables, and communicate with the client."
                                : isOtherFreelancerHired
                                    ? "This project has already been awarded to another freelancer. Explore other opportunities on Find Work."
                                    : "Make sure your skills and experience match the project requirements before applying."}
                        </p>

                        {isCurrentUserHired ? (
                            <Link
                                to="/app/myprojects"
                                className="apply-main-btn"
                                style={{
                                    backgroundColor: "#10b981",
                                    color: "#ffffff",
                                    textAlign: "center",
                                    textDecoration: "none",
                                    display: "flex",
                                    justifyContent: "center",
                                    alignItems: "center",
                                    gap: "8px"
                                }}
                            >
                                <i className="fa-solid fa-folder-open"></i> Go to My Projects
                            </Link>
                        ) : isOtherFreelancerHired ? (
                            <button
                                className="apply-main-btn"
                                type="button"
                                disabled={true}
                                style={{
                                    backgroundColor: "#9ca3af",
                                    cursor: "not-allowed",
                                    display: "flex",
                                    justifyContent: "center",
                                    alignItems: "center",
                                    gap: "8px"
                                }}
                            >
                                <i className="fa-solid fa-lock"></i> Position Filled
                            </button>
                        ) : (
                            <button
                                className="apply-main-btn"
                                type="button"
                                onClick={handleApply}
                                disabled={isSubmitting || applyStatus === "Applied"}
                                style={applyStatus === "Applied" ? { backgroundColor: "#10b981", cursor: "default" } : {}}
                            >
                                {isSubmitting ? (
                                    <>
                                        Applying... <i className="fa-solid fa-spinner fa-spin"></i>
                                    </>
                                ) : applyStatus === "Applied" ? (
                                    <>
                                        Applied <i className="fa-solid fa-check"></i>
                                    </>
                                ) : (
                                    <>
                                        Apply for this Project <i className="fa-solid fa-arrow-right"></i>
                                    </>
                                )}
                            </button>
                        )}
                    </div>
                </aside>
            </section>
        </main>
    );
}