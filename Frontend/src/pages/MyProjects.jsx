import React, { useContext, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { userContext } from "../context/UserContext";

import NotificationBell from "../components/NotificationBell";
import LoadingScreen from "../components/LoadingScreen";
export default function MyProjects() {
    const navigate = useNavigate();
    const { user, projectdata, projectsLoading } = useContext(userContext);
    const [searchQuery, setSearchQuery] = useState("");

    const currentUserId = user?._id ? String(user._id) : null;

    // Filter projects where this freelancer is appointed/hired
    const assignedProjects = (projectdata || []).filter(pj => {
        const assignedId = pj.assignedFreelancer?._id 
            ? String(pj.assignedFreelancer._id) 
            : (pj.assignedFreelancer ? String(pj.assignedFreelancer) : null);
        return Boolean(currentUserId && assignedId === currentUserId);
    });

    const mockProjects = [
        {
            _id: "mock1",
            name: "Portfolio Website Design",
            category: "Website Development",
            deadline: "Due in 3 days",
            client: { username: "Creative Minds Inc." },
            progress: 75,
            budget: 15000
        },
        {
            _id: "mock2",
            name: "API Integration & Bug Fixing",
            category: "API Development",
            deadline: "Due in 8 days",
            client: { username: "Global Logistics" },
            progress: 40,
            budget: 30000
        }
    ];

    const isDynamic = assignedProjects.length > 0;
    const baseProjects = isDynamic ? assignedProjects : (!currentUserId ? mockProjects : []);
    const displayProjects = baseProjects.filter(p => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return true;
        const name = (p.name || p.title || "").toLowerCase();
        const cat = (p.category || "").toLowerCase();
        const desc = (p.description || "").toLowerCase();
        const clientName = (p.client?.username || p.client?.name || "").toLowerCase();
        return name.includes(q) || cat.includes(q) || desc.includes(q) || clientName.includes(q);
    });
    const activeCount = displayProjects.length;
    const totalBudget = displayProjects.reduce(
        (sum, p) => sum + (Number(p.budget) || 0), 0
    );

    if (projectsLoading && (!projectdata || projectdata.length === 0)) {
        return (
            <LoadingScreen
                variant="page"
                title="Loading My Projects..."
                subtitle="Fetching your assigned contracts and milestones"
            />
        );
    }

    return (
        <main className="main-content myprojects-page">
            {/* TOP HEADER */}
            <header className="top-header">
                <div className="header-left">
                    <h1>My Projects</h1>
                    <p>Track your active projects and deadlines.</p>
                </div>

                <div className="header-right">
                    {/* SEARCH */}
                    <div className="search-box">
                        <i className="fa-solid fa-magnifying-glass"></i>
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search projects or clients..."
                        />
                    </div>

                    {/* NOTIFICATION */}
                    <NotificationBell />
                </div>
            </header>

            {/* ONGOING PROJECTS SECTION */}
            <section className="projects-section">
                <div className="section-header">
                    <div>
                        <h2>Ongoing Projects</h2>
                        <p>Track your active projects and deadlines.</p>
                    </div>

                    <span className="section-badge">
                        <i className="fa-solid fa-circle"></i>
                        {activeCount} Active Project{activeCount === 1 ? "" : "s"}
                    </span>
                </div>

                {/* PROJECTS GRID */}
                <div className="projects-grid">
                    {displayProjects && displayProjects.length > 0 ? (
                        displayProjects.map((project, idx) => {
                            const clientName = project.client?.username || project.client?.name || "Client";
                            const clientInitials = clientName
                                .split(" ")
                                .map(w => w[0])
                                .join("")
                                .slice(0, 2)
                                .toUpperCase() || "CL";
                            const budgetFormatted = `₹${Number(project.budget || 0).toLocaleString("en-IN")}`;
                            const deadlineText = project.deadline ? (project.deadline.startsWith("Due") ? project.deadline : `Due in ${project.deadline}`) : "Active Project";
                            const progressVal = project.progress !== undefined ? project.progress : 0;

                            return (
                                <div className="project-card" key={project._id || idx}>
                                    <div className="project-top">
                                        <span className="project-category">
                                            {project.category || "Development"}
                                        </span>
                                        <span className="project-status">
                                            <i className="fa-solid fa-circle" style={{ color: "#10b981" }}></i>
                                            {deadlineText}
                                        </span>
                                    </div>

                                    <h3>{project.name || project.title}</h3>

                                    <div className="client-row">
                                        <div className="client-avatar">{clientInitials}</div>
                                        <div className="client-info">
                                            <strong>{clientName}</strong>
                                            <span>
                                                Verified Client <i className="fa-solid fa-circle-check" style={{ color: "#2563eb", fontSize: "11px" }}></i>
                                            </span>
                                        </div>
                                    </div>

                                    <div className="project-divider"></div>

                                    <div className="progress-area">
                                        <div className="progress-title">
                                            <span>Task Progress</span>
                                            <strong>{progressVal}%</strong>
                                        </div>
                                        <div className="progress-bar">
                                            <div
                                                className="progress-fill"
                                                style={{ width: `${progressVal}%` }}
                                            ></div>
                                        </div>
                                    </div>

                                    <div className="project-bottom">
                                        <div className="budget-info">
                                            <span>REMAINING BUDGET</span>
                                            <strong>{budgetFormatted}</strong>
                                        </div>

                                        <Link 
                                            className="details-btn" 
                                            to={project._id && !String(project._id).startsWith("mock") ? `/app/projectdetails/${project._id}` : "/app/ongoingprojects"}
                                        >
                                            View Details
                                            <i className="fa-solid fa-arrow-right"></i>
                                        </Link>
                                    </div>
                                </div>
                            );
                        })
                    ) : (
                        <div style={{
                            gridColumn: "1 / -1",
                            textAlign: "center",
                            padding: "60px 20px",
                            background: "#f8fafc",
                            borderRadius: "16px",
                            border: "2px dashed #cbd5e1"
                        }}>
                            <div style={{
                                width: "64px",
                                height: "64px",
                                margin: "0 auto 16px",
                                borderRadius: "50%",
                                background: "#e0f2fe",
                                color: "#0284c7",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontSize: "26px"
                            }}>
                                <i className="fa-solid fa-folder-open"></i>
                            </div>
                            <h3 style={{ fontSize: "18px", fontWeight: "700", color: "#1e293b", margin: "0 0 8px 0" }}>No Active Projects Yet</h3>
                            <p style={{ color: "#64748b", fontSize: "14px", maxWidth: "440px", margin: "0 auto 20px" }}>
                                When clients hire you for their projects, they will automatically appear here with progress tracking and budget details.
                            </p>
                            <Link to="/app/findwork" className="details-btn" style={{ display: "inline-flex", alignItems: "center", gap: "8px", textDecoration: "none" }}>
                                <i className="fa-solid fa-magnifying-glass"></i> Find Projects to Apply
                            </Link>
                        </div>
                    )}
                </div>
            </section>

            {/* PROJECT SUMMARY CARDS */}
            <section className="summary-section">
                <div className="summary-card">
                    <div className="summary-icon">
                        <i className="fa-solid fa-folder"></i>
                    </div>
                    <div className="summary-content">
                        <span>ACTIVE PROJECTS</span>
                        <strong>{activeCount}</strong>
                    </div>
                </div>

                <div className="summary-card">
                    <div className="summary-icon budget-summary-icon">
                        <i className="fa-solid fa-indian-rupee-sign"></i>
                    </div>
                    <div className="summary-content">
                        <span>REMAINING BUDGET</span>
                        <strong>₹{totalBudget.toLocaleString("en-IN")}</strong>
                    </div>
                </div>

                <div className="summary-card">
                    <div className="summary-icon progress-summary-icon">
                        <i className="fa-solid fa-chart-line"></i>
                    </div>
                    <div className="summary-content">
                        <span>PROJECTS IN PROGRESS</span>
                        <strong>{activeCount}</strong>
                    </div>
                </div>
            </section>
        </main>
    );
}
