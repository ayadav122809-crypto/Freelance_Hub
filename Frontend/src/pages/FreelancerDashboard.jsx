import { NavLink, useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import ProjectCard from "../components/ProjectCard";
import { useContext, useState } from "react";
import { userContext } from "../context/UserContext";

import NotificationBell from "../components/NotificationBell";
import LoadingScreen from "../components/LoadingScreen";
export default function FreelancerDashboard() {

    const navigate = useNavigate();
    const { user, projectdata, projectsLoading } = useContext(userContext);
    // console.log("projects", projectdata);

    const [progress, setProgress] = useState(90);
    const [searchQuery, setSearchQuery] = useState("");

    const currentUserId = user?._id ? String(user._id) : null;

    const matchesSearch = (p) => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return true;
        const name = (p.name || p.title || "").toLowerCase();
        const desc = (p.description || "").toLowerCase();
        const cat = (p.category || "").toLowerCase();
        const clientName = (p.client?.username || p.client?.name || "").toLowerCase();
        const skillsStr = Array.isArray(p.skills) ? p.skills.join(" ").toLowerCase() : String(p.skills || "").toLowerCase();
        return name.includes(q) || desc.includes(q) || cat.includes(q) || clientName.includes(q) || skillsStr.includes(q);
    };

    // Available open projects (unassigned)
    const openProjects = (projectdata || []).filter(p => {
        const isAssigned = Boolean(p.assignedFreelancer);
        const status = (p.status || "open").toLowerCase();
        return !isAssigned && status !== "completed" && status !== "closed";
    });

    // Ongoing projects assigned to this freelancer
    const ongoingProjects = (projectdata || []).filter(p => {
        const aId = p.assignedFreelancer?._id 
            ? String(p.assignedFreelancer._id) 
            : (p.assignedFreelancer ? String(p.assignedFreelancer) : null);
        const status = (p.status || "").toLowerCase();
        return Boolean(currentUserId && aId === currentUserId && status !== "completed" && p.progress !== 100);
    });

    // Completed projects assigned to this freelancer
    const completedProjects = (projectdata || []).filter(p => {
        const aId = p.assignedFreelancer?._id 
            ? String(p.assignedFreelancer._id) 
            : (p.assignedFreelancer ? String(p.assignedFreelancer) : null);
        const status = (p.status || "").toLowerCase();
        return Boolean(currentUserId && aId === currentUserId && (status === "completed" || p.progress === 100));
    });

    // Distinct active clients for this freelancer
    const activeClientsSet = new Set();
    ongoingProjects.forEach(p => {
        const cId = p.client?._id ? String(p.client._id) : (p.client ? String(p.client) : null);
        if (cId) activeClientsSet.add(cId);
    });
    const activeClientsCount = activeClientsSet.size;

    const filteredOpenProjects = openProjects.filter(matchesSearch);
    const filteredOngoingProjects = ongoingProjects.filter(matchesSearch);
    const filteredCompletedProjects = completedProjects.filter(matchesSearch);

    // Recommended / Explore projects from open projects
    const exploreProjects = filteredOpenProjects.slice(0, 3);


    if (projectsLoading && (!projectdata || projectdata.length === 0)) {
        return (
            <LoadingScreen
                variant="page"
                title="Loading Dashboard..."
                subtitle="Fetching open jobs, active projects and stats"
            />
        );
    }

    return (
        <main className="main-content">


                {/* <!-- TOP HEADER --> */}

                <header class="top-header">

                    <div class="header-title">

                        <h1>Dashboard</h1>

                        <p>
                            Hello {user?.username || "Freelancer"}, welcome back to your workspace!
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
                                placeholder="Search projects or clients..."
                            />

                        </div>


                        {/* <!-- NOTIFICATION --> */}

                        <NotificationBell />

                    </div>

                </header>



                {/* <!-- ================= STATISTICS ================= --> */}

                <section class="stats-section">


                    {/* <!-- OPEN PROJECTS --> */}

                    <div class="stat-card">

                        <div class="stat-content">

                            <p>OPEN PROJECTS</p>

                            <h2>
                                {openProjects.length}
                            </h2>

                            <span class="stat-description">
                                Ready for proposals
                            </span>

                        </div>

                        <div class="stat-icon blue-icon">

                            <i class="fa-regular fa-folder-open"></i>

                        </div>

                    </div>


                    {/* <!-- IN PROGRESS --> */}

                    <div class="stat-card">

                        <div class="stat-content">

                            <p>IN PROGRESS</p>

                            <h2>{ongoingProjects.length}</h2>

                            <span class="stat-description">
                                Active projects
                            </span>

                        </div>

                        <div class="stat-icon orange-icon">

                            <i class="fa-regular fa-clock"></i>

                        </div>

                    </div>


                    {/* <!-- COMPLETED --> */}

                    <div class="stat-card">

                        <div class="stat-content">

                            <p>COMPLETED</p>

                            <h2>{completedProjects.length}</h2>

                            <span class="stat-description">
                                Successfully delivered
                            </span>

                        </div>

                        <div class="stat-icon green-icon">

                            <i class="fa-regular fa-circle-check"></i>

                        </div>

                    </div>


                    {/* <!-- ACTIVE CLIENTS --> */}

                    <div class="stat-card">

                        <div class="stat-content">

                            <p>ACTIVE CLIENTS</p>

                            <h2>{activeClientsCount}</h2>

                            <span class="stat-description">
                                Verified clients
                            </span>

                        </div>

                        <div class="stat-icon purple-icon">

                            <i class="fa-solid fa-users"></i>

                        </div>

                    </div>

                </section>



                {/* <!-- ================= NEW PROJECTS ================= --> */}

                <section class="project-section">

                    <div class="section-header">

                        <div>

                            <h2>
                                <i class="fa-solid fa-wand-magic-sparkles"></i>
                                New Projects Arrived
                            </h2>

                            <p>
                                Projects matched with your skills
                            </p>

                        </div>

                        <span class="section-badge">
                            {openProjects.length > 0 ? `${openProjects.length} Available` : "2 Invitations"}
                        </span>

                    </div>


                    <div class="project-grid">


                        {/* <!-- PROJECT 1 --> */}

                        {filteredOpenProjects && filteredOpenProjects.length > 0 ? (
                            filteredOpenProjects.slice(0, 4).map((project) => (
                                <ProjectCard 
                                    key={project._id}
                                    clientName={project?.client?.username} 
                                    name={project.name} 
                                    description={project.description} 
                                    skills={project.skills}  
                                    budget={project.budget} 
                                    id={project._id} 
                                    category={project.category} 
                                    project={project}
                                />
                            ))
                        ) : searchQuery.trim() ? (
                            <div style={{ gridColumn: "1 / -1", textAlign: "center", padding: "30px", color: "#64748b" }}>
                                No open projects matched "{searchQuery}".
                            </div>
                        ) : (
                            projectdata && projectdata.length > 0 && !currentUserId ? (
                                projectdata.slice(0, 4).map((project) => (
                                    <ProjectCard 
                                        key={project._id}
                                        clientName={project?.client?.username} 
                                        name={project.name} 
                                        description={project.description} 
                                        skills={project.skills}  
                                        budget={project.budget} 
                                        id={project._id} 
                                        category={project.category} 
                                        project={project}
                                    />
                                ))
                            ) : (
                                <div class="project-card new-project">
                                    <div class="project-top">
                                        <span class="client-name">Aesthetic Studio</span>
                                        <span class="project-status match">New Match</span>
                                    </div>
                                    <h3>Mobile App UI Redesign</h3>
                                    <p class="project-description">
                                        Redesign the layout, animations, and icons
                                        for a fitness tracking application on iOS and Android.
                                    </p>
                                    <div class="skills">
                                        <span>Figma</span>
                                        <span>UI/UX</span>
                                        <span>Wireframing</span>
                                    </div>
                                    <div class="project-divider"></div>
                                    <div class="project-bottom">
                                        <div>
                                            <span class="price-label">HOURLY RATE</span>
                                            <strong>₹1,500/hr</strong>
                                        </div>
                                        <div class="action-buttons">
                                            <a href="#" class="new1">
                                                <button class="apply-btn" onClick={() => navigate('/app/findwork')}>
                                                    Apply <i class="fa-solid fa-arrow-right"></i>
                                                </button>
                                            </a>
                                        </div>
                                    </div>
                                </div>
                            )
                        )}

                    </div>

                    <div style={{ textAlign: "center", marginTop: "20px" }}>
                        <button 
                            className="apply-btn" 
                            style={{ 
                                padding: "12px 28px", 
                                fontSize: "14px", 
                                fontWeight: "600",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "8px",
                                cursor: "pointer"
                            }}
                            onClick={() => navigate('/app/findwork')}
                        >
                            View More Projects <i className="fa-solid fa-arrow-right"></i>
                        </button>
                    </div>

                </section>



                {/* <!-- ================= ONGOING PROJECTS ================= --> */}

                <section class="project-section">

                    <div class="section-header">

                        <div>

                            <h2>
                                Ongoing Projects
                            </h2>

                            <p>
                                Track your active projects and deadlines
                            </p>

                        </div>

                        <span class="section-badge orange-badge" onClick={() => navigate('/app/myprojects')} style={{ cursor: "pointer" }}>
                            Active Development
                        </span>

                    </div>


                    <div class="project-grid">

                        {filteredOngoingProjects && filteredOngoingProjects.length > 0 ? (
                            filteredOngoingProjects.slice(0, 2).map((pj) => {
                                const clientName = pj.client?.username || pj.client?.name || "Client";
                                const deadlineText = pj.deadline ? (String(pj.deadline).startsWith("Due") ? pj.deadline : `Due in ${String(pj.deadline).slice(0, 10)}`) : "In Progress";
                                const progressVal = pj.progress !== undefined ? pj.progress : 0;
                                return (
                                    <div class="project-card ongoing-project" key={pj._id}>
                                        <div class="project-top">
                                            <span class="client-name">{clientName}</span>
                                            <span class="project-status due">{deadlineText}</span>
                                        </div>
                                        <h3>{pj.name || pj.title}</h3>
                                        <div class="progress-area">
                                            <div class="progress-title">
                                                <span>Task Progress</span>
                                                <span>{progressVal}%</span>
                                            </div>
                                            <div class="progress-bar">
                                                <div class="progress-fill" style={{ width: `${progressVal}%` }}></div>
                                            </div>
                                        </div>
                                        <div class="project-divider"></div>
                                        <div class="ongoing-bottom">
                                            <div>
                                                <span class="price-label">REMAINING BUDGET</span>
                                                <strong>₹{Number(pj.budget || 0).toLocaleString("en-IN")}</strong>
                                            </div>
                                            <NavLink to={`/app/projectdetails/${pj._id}`}>
                                                <button class="details-btn">
                                                    View Details <i class="fa-solid fa-arrow-right"></i>
                                                </button>
                                            </NavLink>
                                        </div>
                                    </div>
                                );
                            })
                        ) : currentUserId ? (
                            <div style={{ gridColumn: "1 / -1", textAlign: "center", padding: "32px 20px", background: "#f8fafc", borderRadius: "14px", border: "1px dashed #cbd5e1", color: "#64748b" }}>
                                <p style={{ margin: "0 0 8px", fontWeight: "600", color: "#334155" }}>
                                    {searchQuery.trim() ? `No ongoing projects matched "${searchQuery}".` : "No ongoing projects yet"}
                                </p>
                                <small>Apply to open projects above or in Find Work to start collaborating with clients.</small>
                            </div>
                        ) : (
                            <>
                                {/* <!-- ONGOING PROJECT 1 (FALLBACK) --> */}

                                <div class="project-card ongoing-project">

                                    <div class="project-top">

                                        <span class="client-name">
                                            Creative Minds Inc.
                                        </span>

                                        <span class="project-status due">
                                            Due in 3 days
                                        </span>

                                    </div>


                                    <h3>
                                        Portfolio Website Design
                                    </h3>


                                    <div class="progress-area">

                                        <div class="progress-title">

                                            <span>Task Progress</span>

                                            <span>{progress}%</span>

                                        </div>

                                        <div class="progress-bar">

                                            <div
                                                class="progress-fill"
                                                style={{ "width": `${progress}%` }}>
                                            </div>

                                        </div>

                                    </div>


                                    <div class="project-divider"></div>


                                    <div class="ongoing-bottom">

                                        <div>

                                            <span class="price-label">
                                                REMAINING BUDGET
                                            </span>

                                            <strong>
                                                ₹15,000
                                            </strong>

                                        </div>


                                        <NavLink to="/app/myprojects"> <button class="details-btn" >
                                            View Details
                                            <i class="fa-solid fa-arrow-right"></i>
                                        </button>
                                        </NavLink>

                                    </div>

                                </div>



                                {/* <!-- ONGOING PROJECT 2 (FALLBACK) --> */}

                                <div class="project-card ongoing-project">

                                    <div class="project-top">

                                        <span class="client-name">
                                            Global Logistics
                                        </span>

                                        <span class="project-status due">
                                            Due in 8 days
                                        </span>

                                    </div>


                                    <h3>
                                        API Integration & Bug Fixing
                                    </h3>


                                    <div class="progress-area">

                                        <div class="progress-title">

                                            <span>Task Progress</span>

                                            <span>40%</span>

                                        </div>

                                        <div class="progress-bar">

                                            <div
                                                class="progress-fill"
                                                style={{ "width": "40%" }}>
                                            </div>

                                        </div>

                                    </div>


                                    <div class="project-divider"></div>


                                    <div class="ongoing-bottom">

                                        <div>

                                            <span class="price-label">
                                                REMAINING BUDGET
                                            </span>

                                            <strong>
                                                ₹30,000
                                            </strong>

                                        </div>


                                        <NavLink to="/app/myprojects">
                                             <button class="details-btn">
                                            View Details
                                            <i class="fa-solid fa-arrow-right"></i>
                                        </button>
                                        </NavLink>

                                    </div>

                                </div>
                            </>
                        )}

                    </div>

                    <div style={{ textAlign: "center", marginTop: "20px" }}>
                        <button 
                            className="details-btn" 
                            style={{ 
                                padding: "12px 28px", 
                                fontSize: "14px", 
                                fontWeight: "600",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "8px",
                                cursor: "pointer"
                            }}
                            onClick={() => navigate('/app/myprojects')}
                        >
                            View More Ongoing Projects <i className="fa-solid fa-arrow-right"></i>
                        </button>
                    </div>

                </section>



                {/* <!-- ================= BOTTOM SECTION ================= --> */}

                <section class="bottom-grid">


                    {/* <!-- COMPLETED PROJECTS --> */}

                    <div class="bottom-card completed-card">

                        <div class="bottom-card-header">

                            <h2>
                                Completed Projects
                            </h2>

                            <span class="green-badge">
                                History
                            </span>

                        </div>


                        <div class="completed-list">

                            {filteredCompletedProjects && filteredCompletedProjects.length > 0 ? (
                                filteredCompletedProjects.map((cp) => (
                                    <div class="completed-item" key={cp._id}>
                                        <div class="completed-icon">
                                            <i class="fa-solid fa-check"></i>
                                        </div>
                                        <div class="completed-info">
                                            <h4>{cp.name}</h4>
                                            <p>Completed • Client: {cp.client?.username || "Verified Client"}</p>
                                        </div>
                                        <div class="completed-price">
                                            <strong>₹{Number(cp.budget || 0).toLocaleString("en-IN")}</strong>
                                            <span>5.0 <i class="fa-solid fa-star"></i></span>
                                        </div>
                                    </div>
                                ))
                            ) : currentUserId ? (
                                <div style={{ padding: "24px", textAlign: "center", color: "#64748b", fontSize: "14px" }}>
                                    {searchQuery.trim() ? `No completed projects matched "${searchQuery}".` : "No completed projects yet."}
                                </div>
                            ) : (
                                <>
                                    <div class="completed-item">

                                        <div class="completed-icon">

                                            <i class="fa-solid fa-check"></i>

                                        </div>

                                        <div class="completed-info">

                                            <h4>
                                                Blog Platform Setup
                                            </h4>

                                            <p>
                                                Completed: Aug 24, 2026 • Client: Medium Inc
                                            </p>

                                        </div>

                                        <div class="completed-price">

                                            <strong>
                                                ₹20,000
                                            </strong>

                                            <span>
                                                5.0 <i class="fa-solid fa-star"></i>
                                            </span>

                                        </div>

                                    </div>



                                    <div class="completed-item">

                                        <div class="completed-icon">

                                            <i class="fa-solid fa-check"></i>

                                        </div>

                                        <div class="completed-info">

                                            <h4>
                                                SEO Optimization Campaign
                                            </h4>

                                            <p>
                                                Completed: Aug 18, 2026 • Client: RankBoost
                                            </p>

                                        </div>

                                        <div class="completed-price">

                                            <strong>
                                                ₹8,000
                                            </strong>

                                            <span>
                                                4.8 <i class="fa-solid fa-star"></i>
                                            </span>

                                        </div>

                                    </div>



                                    <div class="completed-item">

                                        <div class="completed-icon">

                                            <i class="fa-solid fa-check"></i>

                                        </div>

                                        <div class="completed-info">

                                            <h4>
                                                Brand Landing Page Design
                                            </h4>

                                            <p>
                                                Completed: Aug 05, 2026 • Client: Aura Cosmetics
                                            </p>

                                        </div>

                                        <div class="completed-price">

                                            <strong>
                                                ₹12,000
                                            </strong>

                                            <span>
                                                5.0 <i class="fa-solid fa-star"></i>
                                            </span>

                                        </div>

                                    </div>
                                </>
                            )}

                        </div>

                    </div>



                    {/* <!-- EXPLORE PROJECTS --> */}

                    <div class="bottom-card explore-card">

                        <div class="bottom-card-header">

                            <h2>
                                Explore Projects
                            </h2>

                            <span class="green-badge">
                                Recommended
                            </span>

                        </div>


                        <div class="explore-list">

                            {exploreProjects && exploreProjects.length > 0 ? (
                                exploreProjects.map((ep) => (
                                    <div class="explore-item" key={ep._id}>
                                        <div class="explore-icon">
                                            <i className="fa-solid fa-laptop-code"></i>
                                        </div>
                                        <div class="explore-info">
                                            <h4>{ep.name}</h4>
                                            <p>Required: {Array.isArray(ep.skills) ? ep.skills.slice(0, 3).join(", ") : (ep.skills || "Relevant Skills")}</p>
                                        </div>
                                        <div class="explore-action">
                                            <strong>₹{Number(ep.budget || 0).toLocaleString("en-IN")}</strong>
                                            <button onClick={() => navigate(`/app/projectdetails/${ep._id}`)}>
                                                Apply
                                            </button>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <>
                                    <div class="explore-item">

                                        <div class="explore-icon">

                                            <i class="fa-brands fa-python"></i>

                                        </div>

                                        <div class="explore-info">

                                            <h4>
                                                Python Web Scraper Tool
                                            </h4>

                                            <p>
                                                Required: Python, BeautifulSoup
                                            </p>

                                        </div>

                                        <div class="explore-action">

                                            <strong>
                                                ₹10,000
                                            </strong>

                                            <button onClick={() => navigate('/app/findwork')}>
                                                Apply
                                            </button>

                                        </div>

                                    </div>



                                    <div class="explore-item">

                                        <div class="explore-icon">

                                            <i class="fa-brands fa-wordpress"></i>

                                        </div>

                                        <div class="explore-info">

                                            <h4>
                                                WordPress Setup & Customization
                                            </h4>

                                            <p>
                                                Required: WordPress, Elementor
                                            </p>

                                        </div>

                                        <div class="explore-action">

                                            <strong>
                                                ₹5,000
                                            </strong>

                                            <button onClick={() => navigate('/app/findwork')}>
                                                Apply
                                            </button>

                                        </div>

                                    </div>



                                    <div class="explore-item">

                                        <div class="explore-icon">

                                            <i class="fa-solid fa-pen-nib"></i>

                                        </div>

                                        <div class="explore-info">

                                            <h4>
                                                SaaS Product Logo Design
                                            </h4>

                                            <p>
                                                Required: Illustrator, Branding
                                            </p>

                                        </div>

                                        <div class="explore-action">

                                            <strong>
                                                ₹7,500
                                            </strong>

                                            <button onClick={() => navigate('/app/findwork')}>
                                                Apply
                                            </button>

                                        </div>

                                    </div>
                                </>
                            )}

                        </div>

                    </div>

                </section>

            </main>
    )
}