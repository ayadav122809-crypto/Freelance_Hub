import { useNavigate, useSearchParams } from "react-router-dom"
import { userContext } from "../context/UserContext";
import ProjectCard3 from "../components/ProjectCard3";
import { useContext, useState, useMemo } from "react";

import NotificationBell from "../components/NotificationBell";
import LoadingScreen from "../components/LoadingScreen";
export default function FindFreelancers() {

    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { projectdata, freelancers, freelancersLoading } = useContext(userContext);

    const [searchQuery, setSearchQuery] = useState(searchParams.get("search") || "");
    const [categoryFilter, setCategoryFilter] = useState("All Categories");
    const [experienceFilter, setExperienceFilter] = useState("Any Experience");
    const [sortBy, setSortBy] = useState("Sort By");

    const filteredFreelancers = useMemo(() => {
        const list = (freelancers || []).filter((fl) => {
            if ((fl.role || "").toLowerCase() !== "freelancer") return false;

            const q = searchQuery.trim().toLowerCase();
            if (q) {
                const name = (fl.username || "").toLowerCase();
                const domain = (fl.domain || "").toLowerCase();
                const desc = (fl.description || "").toLowerCase();
                const loc = (fl.location || "").toLowerCase();
                const skillsStr = Array.isArray(fl.skills)
                    ? fl.skills.join(" ").toLowerCase()
                    : String(fl.skills || "").toLowerCase();
                const servicesStr = Array.isArray(fl.services)
                    ? fl.services.join(" ").toLowerCase()
                    : String(fl.services || "").toLowerCase();
                if (
                    !name.includes(q) &&
                    !domain.includes(q) &&
                    !desc.includes(q) &&
                    !loc.includes(q) &&
                    !skillsStr.includes(q) &&
                    !servicesStr.includes(q)
                ) {
                    return false;
                }
            }

            if (categoryFilter !== "All Categories") {
                const domainAndSkills = `${fl.domain || ""} ${Array.isArray(fl.skills) ? fl.skills.join(" ") : (fl.skills || "")} ${Array.isArray(fl.services) ? fl.services.join(" ") : (fl.services || "")}`.toLowerCase();
                if (!domainAndSkills.includes(categoryFilter.toLowerCase())) {
                    return false;
                }
            }

            if (experienceFilter !== "Any Experience") {
                const expMatch = String(fl.experience || "").match(/\d+/);
                const years = expMatch ? parseInt(expMatch[0], 10) : 0;
                if (experienceFilter === "Less than 2 years" && years >= 2) return false;
                if (experienceFilter === "2 - 4 years" && (years < 2 || years > 4)) return false;
                if (experienceFilter === "4 - 6 years" && (years < 4 || years > 6)) return false;
                if (experienceFilter === "6+ years" && years < 6) return false;
            }

            return true;
        });

        if (sortBy === "Highest Rated") {
            return [...list].sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0));
        }
        if (sortBy === "Most Experienced") {
            return [...list].sort((a, b) => {
                const ya = parseInt((String(a.experience || "").match(/\d+/) || [0])[0], 10);
                const yb = parseInt((String(b.experience || "").match(/\d+/) || [0])[0], 10);
                return yb - ya;
            });
        }
        if (sortBy === "Lowest Fixed Budget") {
            return [...list].sort((a, b) => (Number(a.hourlyRate || a.budget) || 0) - (Number(b.hourlyRate || b.budget) || 0));
        }

        return list;
    }, [freelancers, searchQuery, categoryFilter, experienceFilter, sortBy]);

    if (freelancersLoading && (!freelancers || freelancers.length === 0)) {
        return (
            <LoadingScreen
                variant="page"
                title="Loading Freelancers..."
                subtitle="Fetching verified talent profiles and ratings"
            />
        );
    }

    return (
        <div className="find-freelancers-page">

            {/* <!-- =====================================================
         SIDEBAR
    ====================================================== --> */}





            {/* <!-- =====================================================
         MAIN CONTENT
    ====================================================== --> */}

            <main className="main-content">


                {/* <!-- HEADER --> */}

                <header className="page-header">

                    <div className="header-left">

                        <h1>Find Freelancers</h1>

                        <p>
                            Discover skilled freelancers for your projects.
                        </p>

                    </div>


                    <div className="header-right">

                        <div className="search-box">

                            <i className="fa-solid fa-magnifying-glass"></i>

                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search freelancers or skills..."
                            />

                        </div>


                        <NotificationBell />

                    </div>

                </header>



                {/* <!-- =====================================================
             FILTER SECTION
        ====================================================== --> */}

                <section className="filter-section">

                    <div className="filter-search">

                        <i className="fa-solid fa-magnifying-glass"></i>

                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search by freelancer name, skill or expertise..."
                        />

                    </div>


                    <select
                        className="filter-select"
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                    >

                        <option>All Categories</option>

                        <option>Web Development</option>

                        <option>UI/UX Design</option>

                        <option>Mobile Development</option>

                        <option>Graphic Design</option>

                        <option>Digital Marketing</option>

                    </select>


                    <select
                        className="filter-select"
                        value={experienceFilter}
                        onChange={(e) => setExperienceFilter(e.target.value)}
                    >

                        <option>Any Experience</option>

                        <option>Less than 2 years</option>

                        <option>2 - 4 years</option>

                        <option>4 - 6 years</option>

                        <option>6+ years</option>

                    </select>


                    <select
                        className="filter-select"
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                    >

                        <option>Sort By</option>

                        <option>Highest Rated</option>

                        <option>Most Experienced</option>

                        <option>Lowest Fixed Budget</option>

                    </select>

                </section>



                {/* <!-- =====================================================
             RESULTS HEADER
        ====================================================== --> */}

                <div className="results-header">

                    <div>

                        <h2> Freelancers</h2>

                        <p>
                            Freelancers available for your projects
                        </p>

                    </div>


                    <span className="results-count">
                        {filteredFreelancers.length} Freelancer{filteredFreelancers.length === 1 ? "" : "s"}
                    </span>

                </div>



                {/* <!-- =====================================================
             FREELANCERS GRID
        ====================================================== --> */}

                <section className="freelancers-grid">


                    {/* <!-- =================================================
                 FREELANCER 1
            ================================================== --> */}

                    {/* <div className="freelancer-card">

                <div className="freelancer-top">

                    <div className="freelancer-avatar avatar-one">
                        RS
                    </div>

                    <div className="freelancer-main">

                        <div className="name-row">

                            <h3>Rahul Sharma</h3>

                            <i className="fa-solid fa-circle-check verified"></i>

                        </div>

                        <p className="role">
                            Full Stack Developer
                        </p>

                        <div className="rating">

                            <i className="fa-solid fa-star"></i>

                            <strong>4.9</strong>

                            <span>(38 reviews)</span>

                        </div>

                    </div>

                </div>


                <p className="description">
                    Full Stack Developer specializing in modern web applications,
                    MERN stack development and scalable digital solutions.
                </p>


                <div className="skills">

                    <span>React.js</span>
                    <span>Node.js</span>
                    <span>MongoDB</span>
                    <span>JavaScript</span>

                </div>


                <div className="freelancer-info">

                    <div>

                        <i className="fa-solid fa-location-dot"></i>

                        Gujarat, India

                    </div>

                    <div>

                        <i className="fa-solid fa-briefcase"></i>

                        5+ Years

                    </div>

                </div>


                <div className="card-bottom">

                    <div className="rate">

                        <strong>₹45,000</strong>

                        <span>Fixed Budget</span>

                    </div>

                    <span className="available">
                        Available
                    </span>

                </div>


                <div className="card-actions">

                    <a href="freelancer-profile3.html" className="view-btn">
                        View Profile
                    </a>

                    <a href="messages.html" className="hire-btn">
                        Hire Freelancer
                    </a>

                </div>

            </div> */}
                    {filteredFreelancers.length > 0 ? (
                        filteredFreelancers.map((freelancer) => (
                            <ProjectCard3
                                key={freelancer._id}
                                id={freelancer._id}
                                freelancerName={freelancer.username}
                                category={freelancer.domain || freelancer.role}
                                description={freelancer.description}
                                skills={freelancer.skills}
                                location={freelancer.location}
                                experience={freelancer.experience}
                                budget={freelancer.hourlyRate || freelancer.budget}
                                ratings={freelancer.rating}
                                profileImg={freelancer.profileImg}
                                isActive={freelancer.isActive}
                            />
                        ))
                    ) : (
                        <div style={{ gridColumn: "1 / -1", textAlign: "center", padding: "50px 20px", color: "#64748b" }}>
                            <i className="fa-solid fa-users-slash" style={{ fontSize: "34px", color: "#94a3b8", marginBottom: "10px", display: "block" }}></i>
                            <h3 style={{ margin: "0 0 6px", color: "#334155" }}>No freelancers matched your search</h3>
                            <p style={{ margin: 0, fontSize: "14px" }}>Try clearing filters or searching with different skills or keywords.</p>
                        </div>
                    )}





                    {/* <!-- =================================================
                 FREELANCER 2
            ================================================== --> */}

                    {/* <div className="freelancer-card">

                        <div className="freelancer-top">

                            <div className="freelancer-avatar avatar-two">
                                PP
                            </div>

                            <div className="freelancer-main">

                                <div className="name-row">

                                    <h3>Priya Patel</h3>

                                    <i className="fa-solid fa-circle-check verified"></i>

                                </div>

                                <p className="role">
                                    UI/UX Designer
                                </p>

                                <div className="rating">

                                    <i className="fa-solid fa-star"></i>

                                    <strong>4.8</strong>

                                    <span>(31 reviews)</span>

                                </div>

                            </div>

                        </div>


                        <p className="description">
                            Creative UI/UX designer focused on clean interfaces,
                            user experience and modern digital product design.
                        </p>


                        <div className="skills">

                            <span>Figma</span>
                            <span>UI Design</span>
                            <span>UX Research</span>
                            <span>Prototyping</span>

                        </div>


                        <div className="freelancer-info">

                            <div>

                                <i className="fa-solid fa-location-dot"></i>

                                Ahmedabad, India

                            </div>

                            <div>

                                <i className="fa-solid fa-briefcase"></i>

                                4+ Years

                            </div>

                        </div>


                        <div className="card-bottom">

                            <div className="rate">

                                <strong>₹32,000</strong>

                                <span>Fixed Budget</span>

                            </div>

                            <span className="available">
                                Available
                            </span>

                        </div>


                        <div className="card-actions">

                            <a href="freelancer-profile.html" className="view-btn">
                                View Profile
                            </a>

                            <a href="messages.html" className="hire-btn">
                                Hire Freelancer
                            </a>

                        </div>

                    </div> */}



                    {/* <!-- =================================================
                 FREELANCER 3
            ================================================== --> */}

                    {/* <div className="freelancer-card">

                        <div className="freelancer-top">

                            <div className="freelancer-avatar avatar-three">
                                AM
                            </div>

                            <div className="freelancer-main">

                                <div className="name-row">

                                    <h3>Arjun Mehta</h3>

                                    <i className="fa-solid fa-circle-check verified"></i>

                                </div>

                                <p className="role">
                                    Backend Developer
                                </p>

                                <div className="rating">

                                    <i className="fa-solid fa-star"></i>

                                    <strong>4.7</strong>

                                    <span>(26 reviews)</span>

                                </div>

                            </div>

                        </div>


                        <p className="description">
                            Backend developer experienced in APIs, databases and
                            building reliable server-side applications.
                        </p>


                        <div className="skills">

                            <span>Node.js</span>
                            <span>Express.js</span>
                            <span>REST API</span>
                            <span>MongoDB</span>

                        </div>


                        <div className="freelancer-info">

                            <div>

                                <i className="fa-solid fa-location-dot"></i>

                                Mumbai, India

                            </div>

                            <div>

                                <i className="fa-solid fa-briefcase"></i>

                                4+ Years

                            </div>

                        </div>


                        <div className="card-bottom">

                            <div className="rate">

                                <strong>₹18,000</strong>

                                <span>Fixed Budget</span>

                            </div>

                            <span className="available">
                                Available
                            </span>

                        </div>


                        <div className="card-actions">

                            <a href="freelancer-profile.html" className="view-btn">
                                View Profile
                            </a>

                            <a href="messages.html" className="hire-btn">
                                Hire Freelancer
                            </a>

                        </div>

                    </div> */}



                    {/* <!-- =================================================
                 FREELANCER 4
            ================================================== --> */}

                    {/* <div className="freelancer-card">

                        <div className="freelancer-top">

                            <div className="freelancer-avatar avatar-four">
                                NS
                            </div>

                            <div className="freelancer-main">

                                <div className="name-row">

                                    <h3>Neha Shah</h3>

                                    <i className="fa-solid fa-circle-check verified"></i>

                                </div>

                                <p className="role">
                                    Graphic Designer
                                </p>

                                <div className="rating">

                                    <i className="fa-solid fa-star"></i>

                                    <strong>4.9</strong>

                                    <span>(42 reviews)</span>

                                </div>

                            </div>

                        </div>


                        <p className="description">
                            Graphic designer creating professional brand identities,
                            logos and visual content for modern businesses.
                        </p>


                        <div className="skills">

                            <span>Photoshop</span>
                            <span>Illustrator</span>
                            <span>Branding</span>
                            <span>Logo Design</span>

                        </div>


                        <div className="freelancer-info">

                            <div>

                                <i className="fa-solid fa-location-dot"></i>

                                Surat, India

                            </div>

                            <div>

                                <i className="fa-solid fa-briefcase"></i>

                                6+ Years

                            </div>

                        </div>


                        <div className="card-bottom">

                            <div className="rate">

                                <strong>₹22,000</strong>

                                <span>Fixed Budget</span>

                            </div>

                            <span className="available">
                                Available
                            </span>

                        </div>


                        <div className="card-actions">

                            <a href="freelancer-profile.html" className="view-btn">
                                View Profile
                            </a>

                            <a href="messages.html" className="hire-btn">
                                Hire Freelancer
                            </a>

                        </div>

                    </div> */}



                    {/* <!-- =================================================
                 FREELANCER 5
            ================================================== --> */}
                    {/* 
                    <div className="freelancer-card">

                        <div className="freelancer-top">

                            <div className="freelancer-avatar avatar-five">
                                VK
                            </div>

                            <div className="freelancer-main">

                                <div className="name-row">

                                    <h3>Vivek Kumar</h3>

                                    <i className="fa-solid fa-circle-check verified"></i>

                                </div>

                                <p className="role">
                                    Mobile App Developer
                                </p>

                                <div className="rating">

                                    <i className="fa-solid fa-star"></i>

                                    <strong>4.8</strong>

                                    <span>(29 reviews)</span>

                                </div>

                            </div>

                        </div>


                        <p className="description">
                            Mobile app developer building smooth and reliable
                            Android and cross-platform mobile applications.
                        </p>


                        <div className="skills">

                            <span>Flutter</span>
                            <span>React Native</span>
                            <span>Android</span>
                            <span>Firebase</span>

                        </div>


                        <div className="freelancer-info">

                            <div>

                                <i className="fa-solid fa-location-dot"></i>

                                Pune, India

                            </div>

                            <div>

                                <i className="fa-solid fa-briefcase"></i>

                                5+ Years

                            </div>

                        </div>


                        <div className="card-bottom">

                            <div className="rate">

                                <strong>₹35,000</strong>

                                <span>Fixed Budget</span>

                            </div>

                            <span className="available">
                                Available
                            </span>

                        </div>


                        <div className="card-actions">

                            <a href="freelancer-profile.html" className="view-btn">
                                View Profile
                            </a>

                            <a href="messages.html" className="hire-btn">
                                Hire Freelancer
                            </a>

                        </div>

                    </div> */}



                    {/* <!-- =================================================
                 FREELANCER 6
            ================================================== --> */}
                    {/* 
                    <div className="freelancer-card">

                        <div className="freelancer-top">

                            <div className="freelancer-avatar avatar-six">
                                RD
                            </div>

                            <div className="freelancer-main">

                                <div className="name-row">

                                    <h3>Riya Desai</h3>

                                    <i className="fa-solid fa-circle-check verified"></i>

                                </div>

                                <p className="role">
                                    Digital Marketing Specialist
                                </p>

                                <div className="rating">

                                    <i className="fa-solid fa-star"></i>

                                    <strong>4.6</strong>

                                    <span>(22 reviews)</span>

                                </div>

                            </div>

                        </div>


                        <p className="description">
                            Digital marketing specialist helping businesses improve
                            their online presence, traffic and customer engagement.
                        </p>


                        <div className="skills">

                            <span>SEO</span>
                            <span>Google Ads</span>
                            <span>Social Media</span>
                            <span>Analytics</span>

                        </div>


                        <div className="freelancer-info">

                            <div>

                                <i className="fa-solid fa-location-dot"></i>

                                Vadodara, India

                            </div>

                            <div>

                                <i className="fa-solid fa-briefcase"></i>

                                3+ Years

                            </div>

                        </div>


                        <div className="card-bottom">

                            <div className="rate">

                                <strong>₹25,000</strong>

                                <span>Fixed Budget</span>

                            </div>

                            <span className="available">
                                Available
                            </span>

                        </div>


                        <div className="card-actions">

                            <a href="freelancer-profile3.html" className="view-btn">
                                View Profile
                            </a>

                            <a href="messages.html" className="hire-btn">
                                Hire Freelancer
                            </a>

                        </div>

                    </div> */}


                </section>

            </main>

        </div>
    )
}