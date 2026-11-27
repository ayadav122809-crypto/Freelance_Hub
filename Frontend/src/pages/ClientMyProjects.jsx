import React, { useContext, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { userContext } from "../context/UserContext";
import ProjectCard2 from "../components/ProjectCard2";
import NotificationBell from "../components/NotificationBell";
import LoadingScreen from "../components/LoadingScreen";

export default function ClientMyProjects() {
    const navigate = useNavigate();
    const { user, projectdata, projectsLoading } = useContext(userContext);

    const [searchQuery, setSearchQuery] = useState("");
    const [activeTab, setActiveTab] = useState("all"); // "all" | "active" | "completed"

    const currentUserId = user?._id ? String(user._id) : null;

    // Projects posted by this client
    const clientProjects = (projectdata || []).filter((pj) => {
        const clientId = pj?.client?._id ? String(pj.client._id) : (pj?.client ? String(pj.client) : null);
        return Boolean(currentUserId && clientId === currentUserId);
    });

    const matchesSearch = (pj) => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return true;
        const name = (pj.name || "").toLowerCase();
        const cat = (pj.category || "").toLowerCase();
        const desc = (pj.description || "").toLowerCase();
        const flName = (pj.assignedFreelancer?.username || "").toLowerCase();
        return name.includes(q) || cat.includes(q) || desc.includes(q) || flName.includes(q);
    };

    const allActiveProjects = clientProjects.filter(
        (p) => (p.status || "open").toLowerCase() !== "completed" && p.progress !== 100
    );
    const allCompletedProjects = clientProjects.filter(
        (p) => (p.status || "").toLowerCase() === "completed" || p.progress === 100
    );

    const filteredActive = allActiveProjects.filter(matchesSearch);
    const filteredCompleted = allCompletedProjects.filter(matchesSearch);

    const totalBudget = clientProjects.reduce((sum, p) => sum + (Number(p.budget) || 0), 0);

    const formatDeadline = (d) => {
        if (!d) return "Flexible";
        const parsed = new Date(d);
        if (isNaN(parsed.getTime())) return String(d).slice(0, 15);
        return parsed.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
    };

    if (projectsLoading && clientProjects.length === 0) {
        return (
            <LoadingScreen
                variant="page"
                title="Loading Your Projects..."
                subtitle="Fetching active and completed client contracts"
            />
        );
    }

    return (
        <div className="dashboard">
            <main className="main-content">
                {/* HEADER */}
                <header className="page-header">
                    <div className="header-left">
                        <h1>My Projects</h1>
                        <p>View and manage all of your active and completed projects.</p>
                    </div>

                    <div className="header-right">
                        <div className="search-box">
                            <i className="fa-solid fa-magnifying-glass"></i>
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search your projects..."
                            />
                        </div>

                        <NavLink to="/app/postprojects" className="post-project-btn" style={{ padding: "10px 18px", fontSize: "13px" }}>
                            <i className="fa-solid fa-plus"></i> Post Project
                        </NavLink>

                        <NotificationBell />
                    </div>
                </header>

                {/* SUMMARY STATS */}
                <section className="stats-grid">
                    <div className="stat-card">
                        <div className="stat-icon blue">
                            <i className="fa-solid fa-folder-open"></i>
                        </div>
                        <div className="stat-info">
                            <span>Posted Projects</span>
                            <strong>{clientProjects.length}</strong>
                        </div>
                    </div>

                    <div className="stat-card">
                        <div className="stat-icon green">
                            <i className="fa-solid fa-spinner"></i>
                        </div>
                        <div className="stat-info">
                            <span>Active Projects</span>
                            <strong>{allActiveProjects.length}</strong>
                        </div>
                    </div>

                    <div className="stat-card">
                        <div className="stat-icon purple">
                            <i className="fa-solid fa-circle-check"></i>
                        </div>
                        <div className="stat-info">
                            <span>Completed Projects</span>
                            <strong>{allCompletedProjects.length}</strong>
                        </div>
                    </div>

                    <div className="stat-card">
                        <div className="stat-icon orange">
                            <i className="fa-solid fa-indian-rupee-sign"></i>
                        </div>
                        <div className="stat-info">
                            <span>Total Budget</span>
                            <strong>₹{totalBudget.toLocaleString("en-IN")}</strong>
                        </div>
                    </div>
                </section>

                {/* FILTER TABS */}
                <div style={{ display: "flex", gap: "10px", marginBottom: "24px", flexWrap: "wrap" }}>
                    {[
                        { key: "all", label: `All (${clientProjects.length})` },
                        { key: "active", label: `Active (${allActiveProjects.length})` },
                        { key: "completed", label: `Completed (${allCompletedProjects.length})` }
                    ].map((tab) => (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => setActiveTab(tab.key)}
                            style={{
                                padding: "8px 18px",
                                borderRadius: "20px",
                                border: activeTab === tab.key ? "1px solid #2563eb" : "1px solid #cbd5e1",
                                background: activeTab === tab.key ? "#2563eb" : "#ffffff",
                                color: activeTab === tab.key ? "#ffffff" : "#475569",
                                fontWeight: "600",
                                fontSize: "13px",
                                cursor: "pointer"
                            }}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* ACTIVE PROJECTS LIST */}
                {(activeTab === "all" || activeTab === "active") && (
                    <section className="section-block" style={{ marginBottom: "32px" }}>
                        <div className="section-header">
                            <div>
                                <h2>Active Projects ({filteredActive.length})</h2>
                                <p>Ongoing and open projects waiting for completion.</p>
                            </div>
                        </div>

                        <div className="projects-grid">
                            {filteredActive.length > 0 ? (
                                filteredActive.map((project) => (
                                    <ProjectCard2
                                        key={project._id}
                                        id={project._id}
                                        name={project.name}
                                        category={project.category}
                                        budget={project.budget}
                                        deadline={formatDeadline(project.deadline)}
                                        progress={project.progress || 0}
                                        status={project.status || (project.assignedFreelancer ? "In Progress" : "Open")}
                                        freelancerName={
                                            project?.assignedFreelancer?.username
                                                ? `Freelancer: ${project.assignedFreelancer.username}`
                                                : `Awaiting Applications (${project.Applications?.length || 0})`
                                        }
                                    />
                                ))
                            ) : (
                                <div style={{ gridColumn: "1 / -1", textAlign: "center", padding: "36px 20px", background: "#f8fafc", borderRadius: "14px", border: "1px dashed #cbd5e1", color: "#64748b" }}>
                                    <p style={{ margin: "0 0 8px", fontWeight: "600", color: "#334155" }}>
                                        {searchQuery.trim() ? `No active projects matched "${searchQuery}".` : "No active projects yet"}
                                    </p>
                                    {!searchQuery.trim() && (
                                        <button
                                            type="button"
                                            onClick={() => navigate("/app/postprojects")}
                                            className="post-project-btn"
                                            style={{ marginTop: "8px", border: "none", cursor: "pointer" }}
                                        >
                                            <i className="fa-solid fa-plus"></i> Post a New Project
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>
                    </section>
                )}

                {/* COMPLETED PROJECTS LIST */}
                {(activeTab === "all" || activeTab === "completed") && (
                    <section className="section-block">
                        <div className="section-header">
                            <div>
                                <h2>Completed Projects ({filteredCompleted.length})</h2>
                                <p>All projects finished and delivered by freelancers.</p>
                            </div>
                        </div>

                        <div className="projects-grid">
                            {filteredCompleted.length > 0 ? (
                                filteredCompleted.map((project) => (
                                    <ProjectCard2
                                        key={project._id}
                                        id={project._id}
                                        name={project.name}
                                        category={project.category}
                                        budget={project.budget}
                                        deadline={formatDeadline(project.deadline)}
                                        progress={project.progress !== undefined ? project.progress : 100}
                                        status="Completed"
                                        freelancerName={
                                            project?.assignedFreelancer?.username
                                                ? `Completed with ${project.assignedFreelancer.username}`
                                                : "Completed"
                                        }
                                    />
                                ))
                            ) : (
                                <div style={{ gridColumn: "1 / -1", textAlign: "center", padding: "36px 20px", background: "#f8fafc", borderRadius: "14px", border: "1px dashed #cbd5e1", color: "#64748b" }}>
                                    <p style={{ margin: 0, fontWeight: "500", color: "#475569" }}>
                                        {searchQuery.trim() ? `No completed projects matched "${searchQuery}".` : "No completed projects yet."}
                                    </p>
                                </div>
                            )}
                        </div>
                    </section>
                )}
            </main>
        </div>
    );
}
