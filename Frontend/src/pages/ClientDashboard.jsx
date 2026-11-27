import { NavLink, useNavigate } from "react-router-dom";

import { useContext, useEffect, useMemo, useState } from "react";

import { userContext } from "../context/UserContext";
import ProjectCard2 from "../components/ProjectCard2";
import { BACKEND_URL } from "../config/api";
import socket from "../assets/sockets/socket";


import NotificationBell from "../components/NotificationBell";
import LoadingScreen from "../components/LoadingScreen";
function formatRelativeTime(dateInput) {
    if (!dateInput) return "Recently";
    const ts = new Date(dateInput).getTime();
    if (isNaN(ts)) return "Recently";
    const diffMs = Date.now() - ts;
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins} min${mins === 1 ? "" : "s"} ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs} hour${hrs === 1 ? "" : "s"} ago`;
    const days = Math.floor(hrs / 24);
    if (days === 1) return "Yesterday";
    if (days < 7) return `${days} days ago`;
    return new Date(ts).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export default function ClientDashboard() {


    const navigate = useNavigate();


    const { user, projectdata, projectsLoading } = useContext(userContext);
    const [searchQuery, setSearchQuery] = useState("");
    const [clientPayments, setClientPayments] = useState([]);
    const [recentChats, setRecentChats] = useState([]);

    const currentUserId = user?._id ? String(user._id) : null;

    useEffect(() => {
        if (!currentUserId) return;

        const loadDashboardExtras = () => {
            fetch(`${BACKEND_URL}/user/payments`)
                .then((res) => (res.ok ? res.json() : []))
                .then((data) => {
                    if (!Array.isArray(data)) return;
                    const myPays = data.filter((p) => {
                        const cid = p.client?._id ? String(p.client._id) : (p.client ? String(p.client) : null);
                        const pCid = p.project?.client?._id ? String(p.project.client._id) : (p.project?.client ? String(p.project.client) : null);
                        return cid === currentUserId || pCid === currentUserId;
                    });
                    setClientPayments(myPays);
                })
                .catch((err) => console.error("Error fetching client payments:", err));

            fetch(`${BACKEND_URL}/chat/contacts/${currentUserId}`)
                .then((res) => (res.ok ? res.json() : []))
                .then((data) => {
                    if (Array.isArray(data)) setRecentChats(data);
                })
                .catch((err) => console.error("Error fetching chat contacts:", err));
        };

        loadDashboardExtras();
        const handleFocus = () => {
            if (document.visibilityState === "visible" || !document.hidden) {
                loadDashboardExtras();
            }
        };
        socket.on("payment-completed", loadDashboardExtras);
        socket.on("new-notification", loadDashboardExtras);
        window.addEventListener("focus", handleFocus);
        return () => {
            socket.off("payment-completed", loadDashboardExtras);
            socket.off("new-notification", loadDashboardExtras);
            window.removeEventListener("focus", handleFocus);
        };
    }, [currentUserId, projectdata?.length]);

    const userProjects = useMemo(() => {
        return (projectdata || []).filter(pj => {
            const clientId = pj?.client?._id ? String(pj.client._id) : (pj?.client ? String(pj.client) : null);
            return Boolean(currentUserId && clientId === currentUserId);
        });
    }, [projectdata, currentUserId]);

    const activeProjects = useMemo(() => {
        return userProjects.filter(p => (p.status || "open").toLowerCase() !== "completed" && p.progress !== 100);
    }, [userProjects]);

    const completedProjects = useMemo(() => {
        return userProjects.filter(p => (p.status || "").toLowerCase() === "completed" || p.progress === 100);
    }, [userProjects]);

    const matchesSearch = (pj) => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return true;
        const name = (pj.name || "").toLowerCase();
        const cat = (pj.category || "").toLowerCase();
        const flName = (pj.assignedFreelancer?.username || "").toLowerCase();
        const desc = (pj.description || "").toLowerCase();
        return name.includes(q) || cat.includes(q) || flName.includes(q) || desc.includes(q);
    };

    const filteredActiveProjects = activeProjects.filter(matchesSearch);
    const filteredCompletedProjects = completedProjects.filter(matchesSearch);

    const totalPaidSpent = useMemo(() => {
        return clientPayments
            .filter(p => (p.status || "Completed") === "Completed")
            .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    }, [clientPayments]);

    // Real dynamic Project Activity feed derived from stages, applications, payments & messages
    const activityFeed = useMemo(() => {
        const items = [];

        userProjects.forEach((pj) => {
            // Stage completion milestones
            (pj.stages || []).forEach((st) => {
                if (st.completed) {
                    const ts = st.completedAt || pj.updatedAt || pj.createdAt;
                    items.push({
                        id: `stage-${pj._id}-${st.id}`,
                        type: "milestone",
                        iconClass: "green",
                        icon: "fa-solid fa-circle-check",
                        title: `Stage completed: ${st.title}`,
                        description: `${pj.assignedFreelancer?.username || "Freelancer"} completed "${st.title}" on ${pj.name}.`,
                        time: formatRelativeTime(ts),
                        timestamp: new Date(ts || 0).getTime(),
                        link: `/app/clientprojectdetails/${pj._id}`
                    });
                }
            });

            // Applications received
            (pj.Applications || []).forEach((app, idx) => {
                const flName = app?.freelancer?.username || "A freelancer";
                const ts = app?.createdAt || pj.updatedAt || pj.createdAt;
                items.push({
                    id: `app-${pj._id}-${app?._id || idx}`,
                    type: "application",
                    iconClass: "blue",
                    icon: "fa-solid fa-file-arrow-up",
                    title: "New application received",
                    description: `${flName} applied for "${pj.name}".`,
                    time: formatRelativeTime(ts),
                    timestamp: new Date(ts || 0).getTime(),
                    link: `/app/clientprojectdetails/${pj._id}`
                });
            });
        });

        // Completed payments
        clientPayments.forEach((pay) => {
            const ts = pay.paymentDate || pay.createdAt;
            items.push({
                id: `pay-${pay._id}`,
                type: "payment",
                iconClass: "orange",
                icon: "fa-solid fa-credit-card",
                title: "Payment completed",
                description: `₹${Number(pay.amount || 0).toLocaleString("en-IN")} paid to ${pay.freelancerName || "Freelancer"} for ${pay.projectName || "project"}.`,
                time: formatRelativeTime(ts),
                timestamp: new Date(ts || 0).getTime(),
                link: "/app/payments"
            });
        });

        // Recent messages
        recentChats.forEach((chat) => {
            if (chat.lastMessage) {
                const ts = chat.lastMessageAt;
                items.push({
                    id: `msg-${chat._id}`,
                    type: "message",
                    iconClass: "purple",
                    icon: "fa-solid fa-message",
                    title: `Message from ${chat.username || "Freelancer"}`,
                    description: chat.lastMessage.length > 70 ? chat.lastMessage.slice(0, 70) + "..." : chat.lastMessage,
                    time: formatRelativeTime(ts),
                    timestamp: new Date(ts || 0).getTime(),
                    link: "/app/clientchat"
                });
            }
        });

        const q = searchQuery.trim().toLowerCase();
        return items
            .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
            .filter((item) => !q || item.title.toLowerCase().includes(q) || item.description.toLowerCase().includes(q));
    }, [userProjects, clientPayments, recentChats, searchQuery]);

    const formatDeadline = (d) => {
        if (!d) return "Flexible";
        const parsed = new Date(d);
        if (isNaN(parsed.getTime())) return String(d).slice(0, 15);
        return parsed.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
    };

    if (projectsLoading && userProjects.length === 0) {
        return (
            <LoadingScreen
                variant="page"
                title="Loading Client Dashboard..."
                subtitle="Fetching your projects, payments and recent activity"
            />
        );
    }

    return (

        <div className="dashboard">


            {/* <!-- =====================================================
         SIDEBAR
    ====================================================== --> */}





            {/* <!-- =====================================================
         MAIN CONTENT
    ====================================================== --> */}

            <main className="main-content">


                {/* <!-- =================================================
             HEADER
        ================================================== --> */}

                <header className="page-header">


                    <div className="header-left">

                        <h1>Dashboard</h1>

                        <p>
                            Manage your projects, find freelancers and track your work.
                        </p>

                    </div>



                    <div className="header-right">


                        {/* <!-- SEARCH --> */}

                        <div className="search-box">

                            <i className="fa-solid fa-magnifying-glass"></i>

                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search projects or freelancers..."
                            />

                        </div>



                        {/* <!-- NOTIFICATION --> */}

                        <NotificationBell />

                    </div>

                </header>



                {/* <!-- =================================================
             STAT CARDS
        ================================================== --> */}

                <section className="stats-grid">


                    {/* <!-- POSTED PROJECTS --> */}

                    <div className="stat-card">

                        <div className="stat-icon blue">

                            <i className="fa-solid fa-folder-open"></i>

                        </div>


                        <div className="stat-info">

                            <span>Posted Projects</span>

                            <strong>{userProjects?.length}</strong>

                        </div>

                    </div>



                    {/* <!-- ACTIVE PROJECTS --> */}

                    <div className="stat-card">

                        <div className="stat-icon green">

                            <i className="fa-solid fa-spinner"></i>

                        </div>


                        <div className="stat-info">

                            <span>Active Projects</span>

                            <strong>{activeProjects.length}</strong>
                        </div>

                    </div>



                    {/* <!-- COMPLETED PROJECTS --> */}

                    <div className="stat-card">

                        <div className="stat-icon purple">

                            <i className="fa-solid fa-circle-check"></i>

                        </div>


                        <div className="stat-info">

                            <span>Completed Projects</span>

                            <strong>{completedProjects.length}</strong>

                        </div>

                    </div>



                    {/* <!-- TOTAL SPENT --> */}

                    <div className="stat-card">

                        <div className="stat-icon orange">

                            <i className="fa-solid fa-indian-rupee-sign"></i>

                        </div>


                        <div className="stat-info">

                            <span>Total Spent</span>

                            <strong>₹{totalPaidSpent.toLocaleString("en-IN")}</strong>

                        </div>

                    </div>

                </section>



                {/* <!-- =================================================
             POST NEW PROJECT
        ================================================== --> */}

                <section className="post-project-section">


                    <div className="post-project-content">


                        <div className="post-project-icon">

                            <i className="fa-solid fa-plus"></i>

                        </div>



                        <div className="post-project-text">

                            <h2>Post a New Project</h2>

                            <p>
                                Tell us what you need and connect with skilled freelancers who can bring your project to life.
                            </p>

                        </div>

                    </div>



                    <NavLink to="/app/postprojects"
                        className="post-project-btn">

                        <i className="fa-solid fa-plus"></i>

                        Post New Project

                    </NavLink>

                </section>



                {/* <!-- =================================================
             ACTIVE PROJECTS
        ================================================== --> */}

                <section className="section-block">


                    <div className="section-header">


                        <div>

                            <h2>My Active Projects</h2>

                            <p>
                                Track the progress of your ongoing projects.
                            </p>

                        </div>



                        <NavLink to="/app/clientmyprojects"
                            className="view-all">

                            View All

                            <i className="fa-solid fa-arrow-right"></i>

                        </NavLink>

                    </div>



                    <div className="projects-grid">


                        {/* <!-- =========================================
                     PROJECT 1
                ========================================== --> */}

                        {/* <div className="project-card">


                            <div className="project-top">


                                <div className="project-category">
                                    Web Development
                                </div>


                                <span className="project-status">
                                    In Progress
                                </span>

                            </div>



                            <h3>
                                E-commerce Website Development
                            </h3>


                            <p className="company-name">
                                Freelancer: Rahul Sharma
                            </p> */}



                            {/* <!-- PROGRESS --> */}

                            {/* <div className="project-progress">


                                <div className="progress-header">

                                    <span>Project Progress</span>

                                    <strong>75%</strong>

                                </div>


                                <div className="progress-bar">

                                    <div className="progress-fill"
                                        style={{ "width": "75%" }}>
                                    </div>

                                </div>

                            </div> */}



                            {/* <!-- DETAILS --> */}

                            {/* <div className="project-details">


                                <div>

                                    <span>Budget</span>

                                    <strong>₹45,000</strong>

                                </div>


                                <div>

                                    <span>Deadline</span>

                                    <strong>24 Sep 2026</strong>

                                </div>

                            </div>



                            <NavLink to="/app/projectdetails/6abb38736e87500dca00281f"
                                className="project-btn">

                                View Project

                                <i className="fa-solid fa-arrow-right"></i>

                            </NavLink>

                        </div> */}

                        {filteredActiveProjects && filteredActiveProjects.length > 0 ? (
                            filteredActiveProjects.slice(0, 4).map((project) => (
                                <ProjectCard2
                                    key={project._id}
                                    freelancerName={
                                        project?.assignedFreelancer?.username
                                            ? `Freelancer: ${project.assignedFreelancer.username}`
                                            : `Awaiting Applications (${project.Applications?.length || 0})`
                                    }
                                    category={project.category}
                                    name={project.name}
                                    budget={project.budget}
                                    deadline={formatDeadline(project.deadline)}
                                    progress={project.progress || 0}
                                    status={project.status || (project.assignedFreelancer ? "In Progress" : "Open")}
                                    id={project._id}
                                />
                            ))
                        ) : (
                            <div style={{ gridColumn: "1 / -1", textAlign: "center", padding: "32px 20px", background: "#f8fafc", borderRadius: "14px", border: "1px dashed #cbd5e1", color: "#64748b" }}>
                                <p style={{ margin: "0 0 8px", fontWeight: "600", color: "#334155" }}>
                                    {searchQuery.trim() ? `No active projects matched "${searchQuery}".` : "No active projects yet"}
                                </p>
                                <small>Post a new project above to start receiving freelancer applications.</small>
                            </div>
                        )}





                        {/* <!-- =========================================
                     PROJECT 2
                ========================================== --> */}





                        {/* <!-- =========================================
                     PROJECT 3
                ========================================== --> */}





                        {/* <!-- =========================================
                     PROJECT 4
                ========================================== --> */}



                    </div>

                    <div style={{ textAlign: "center", marginTop: "20px" }}>
                        <button
                            type="button"
                            className="post-project-btn"
                            style={{ border: "none", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "8px" }}
                            onClick={() => navigate("/app/clientmyprojects")}
                        >
                            View More Projects <i className="fa-solid fa-arrow-right"></i>
                        </button>
                    </div>

                </section>



                {/* <!-- =================================================
             BOTTOM GRID
        ================================================== --> */}

                <section className="bottom-grid">


                    {/* <!-- =================================================
                 RECENT COMPLETED PROJECTS
            ================================================== --> */}

                    <div className="completed-section">


                        <div className="section-header">


                            <div>

                                <h2>Recent Completed Projects</h2>

                                <p>
                                    Your recently completed work.
                                </p>

                            </div>

                        </div>



                        <div className="completed-list">

                            {filteredCompletedProjects.length > 0 ? (
                                filteredCompletedProjects.slice(0, 4).map((cp) => (
                                    <div
                                        className="completed-item"
                                        key={cp._id}
                                        style={{ cursor: "pointer" }}
                                        onClick={() => navigate(`/app/clientprojectdetails/${cp._id}`)}
                                    >
                                        <div className="completed-icon">
                                            <i className="fa-solid fa-check"></i>
                                        </div>

                                        <div className="completed-info">
                                            <strong>{cp.name}</strong>
                                            <span>
                                                Completed with {cp.assignedFreelancer?.username || "Freelancer"}
                                            </span>
                                        </div>

                                        <div className="completed-amount">
                                            ₹{Number(cp.budget || 0).toLocaleString("en-IN")}
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div style={{ padding: "28px 16px", textAlign: "center", color: "#64748b", fontSize: "14px" }}>
                                    <i className="fa-regular fa-circle-check" style={{ fontSize: "24px", color: "#94a3b8", display: "block", marginBottom: "8px" }}></i>
                                    <p style={{ margin: 0 }}>
                                        {searchQuery.trim() ? `No completed projects matched "${searchQuery}".` : "No completed projects yet."}
                                    </p>
                                </div>
                            )}

                        </div>

                    </div>



                    {/* <!-- =================================================
                 PROJECT ACTIVITY
            ================================================== --> */}

                    <div className="activity-section">


                        <div className="section-header">


                            <div>

                                <h2>Project Activity</h2>

                                <p>
                                    Stay updated with the latest project activity.
                                </p>

                            </div>



                            <NavLink to="/app/clientchat"
                                className="view-all">

                                View All

                                <i className="fa-solid fa-arrow-right"></i>

                            </NavLink>

                        </div>



                        <div className="activity-list">

                            {activityFeed.length > 0 ? (
                                activityFeed.slice(0, 5).map((act) => (
                                    <div
                                        className="activity-item"
                                        key={act.id}
                                        style={{ cursor: "pointer" }}
                                        onClick={() => navigate(act.link)}
                                    >
                                        <div className={`activity-icon ${act.iconClass}`}>
                                            <i className={act.icon}></i>
                                        </div>

                                        <div className="activity-info">
                                            <strong>{act.title}</strong>
                                            <span>{act.description}</span>
                                            <small>{act.time}</small>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div style={{ padding: "28px 16px", textAlign: "center", color: "#64748b", fontSize: "14px" }}>
                                    <i className="fa-regular fa-bell" style={{ fontSize: "24px", color: "#94a3b8", display: "block", marginBottom: "8px" }}></i>
                                    <p style={{ margin: 0 }}>
                                        {searchQuery.trim() ? `No activity matched "${searchQuery}".` : "No recent project activity yet. Updates on applications, milestones, payments, and messages will appear here."}
                                    </p>
                                </div>
                            )}

                        </div>

                    </div>

                </section>

            </main>

        </div>
    )
}