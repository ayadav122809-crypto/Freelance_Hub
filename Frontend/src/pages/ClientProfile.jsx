import React, { useContext, useEffect } from "react";
import "./ClientProfile.css";
import { Link, useNavigate } from "react-router-dom";
import { userContext } from "../context/UserContext";

export default function ClientProfile() {
    // const [user, setUser] = useState({});


    const navigate = useNavigate();
    const { user } = useContext(userContext);
    // const {logedUser}= useAppContext();

    useEffect(() => {
        //     let userid = localStorage.getItem("userid");

        //     // fetch(`http://localhost:4000/users/${userid}`)
        //     fetch(`http://localhost:4000/user/auth`,{
        //         headers:{Authorization:`Bearer ${userid}`}
        //     })
        //     .then(res => res.json())
        //     .then(data => {setUser(data.decode.u);
        //          console.log(data.decode.u);
        //     })
        //     .catch(err => console.log(err)
        //     )

        console.log("user", user);

    }, [user])

    return (
        user ? <main className="main-content client-profile-page">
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
                            placeholder="Search freelancers or projects..."
                        />
                    </div>

                    <div className="notification">
                        <i className="fa-regular fa-bell"></i>
                        <span className="notification-dot"></span>
                    </div>
                </div>
            </header>

            {/* <!-- =====================================================
                 CLIENT PROFILE HEADER
            ====================================================== --> */}
            <section className="profile-header-card">
                <div className="profile-main">
                    <div className="profile-avatar">
                        <span>
                            {/* AY */}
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
                        <div className="online-dot"></div>
                    </div>

                    <div className="profile-information">
                        <div className="name-row">
                            <h2 className="fhclient">
                                {/* Ayush Yadav */}
                                {user.username}
                            </h2>
                            <span className="verified-badge">
                                <i className="fa-solid fa-circle-check"></i>
                                Verified Client
                            </span>
                        </div>

                        <h3 className="profile-role">
                            Project Client
                            </h3>

                        <p className="profile-intro">
                            {/* Client looking for skilled freelancers to build reliable digital products, websites and innovative technology solutions. */}
                            {user.description}

                        </p>

                        <div className="profile-meta">
                            <span>
                                <i className="fa-solid fa-location-dot"></i>
                                {/* Gujarat, India */}
                                {user.location}
                            </span>

                            <span>
                                <i className="fa-solid fa-clock"></i>
                                Available for hiring
                            </span>

                            <span>
                                <i className="fa-solid fa-language"></i>
                                {/* English, Hindi */}
                                {user.languages}
                            </span>
                        </div>
                    </div>

                    {/* <button className="edit-profile-btn" type="button">
                        <i className="fa-solid fa-pen"></i>
                        Edit Profile
                    </button> */}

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
                        <strong>18</strong>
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
                        <strong>₹2.4L</strong>
                        <small>Total project spending</small>
                    </div>
                </div>

                {/* 3. Hiring Success */}
                <div className="profile-stat-card">
                    <div className="profile-stat-icon stat-success">
                        <i className="fa-solid fa-chart-line"></i>
                    </div>
                    <div className="profile-stat-info">
                        <span>HIRING SUCCESS</span>
                        <strong>94%</strong>
                        <small>Successful hiring</small>
                    </div>
                </div>

                {/* 4. Freelancers Hired */}
                <div className="profile-stat-card">
                    <div className="profile-stat-icon stat-users">
                        <i className="fa-solid fa-users"></i>
                    </div>
                    <div className="profile-stat-info">
                        <span>FREELANCERS HIRED</span>
                        <strong>16</strong>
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
                            I am a project-focused client interested in working with talented freelancers to develop modern and reliable digital solutions.
                        </p>
                        <p>
                            I regularly work on web development, software and design projects. I value clear communication, quality work and timely project delivery.
                        </p>
                    </div>

                    {/* Project Categories */}
                    <div className="profile-card">
                        <div className="card-heading">
                            <h2>
                                <i className="fa-solid fa-layer-group"></i>
                                Project Categories
                            </h2>
                            <span className="card-label">6 Categories</span>
                        </div>

                        <div className="skill-list">
                            <span>Web Development</span>
                            <span>UI/UX Design</span>
                            <span>Mobile Apps</span>
                            <span>Graphic Design</span>
                            <span>Digital Marketing</span>
                            <span>Software Development</span>

                            {user.skills && user.skills.map((skill, index) => (
                                skill.split(",").map((item, i) => (
                                    <span key={index + "-" + i}>
                                        {item.trim()}
                                    </span>
                                ))
                            ))}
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

                            <a href="#projects" className="view-all">
                                View All
                                <i className="fa-solid fa-arrow-right"></i>
                            </a>
                        </div>

                        <div className="portfolio-grid">
                            {/* Project 1 */}
                            <div className="portfolio-item">
                                <div className="portfolio-image">
                                    <img
                                        src="https://images.unsplash.com/photo-1558655146-d09347e92766?auto=format&fit=crop&w=800&q=80"
                                        alt="E-commerce Website"
                                    />
                                    <span className="portfolio-tag">Web Development</span>
                                </div>
                                <div className="portfolio-content">
                                    <h3>E-commerce Website</h3>
                                    <p>
                                        Looking for a freelancer to build a modern e-commerce platform with product management.
                                    </p>
                                    <div className="portfolio-tech">
                                        <span>React</span>
                                        <span>Node.js</span>
                                        <span>MongoDB</span>
                                    </div>
                                </div>
                            </div>

                            {/* Project 2 */}
                            <div className="portfolio-item">
                                <div className="portfolio-image">
                                    <img
                                        src="https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=80"
                                        alt="Business Dashboard"
                                    />
                                    <span className="portfolio-tag">Full Stack</span>
                                </div>
                                <div className="portfolio-content">
                                    <h3>Business Dashboard</h3>
                                    <p>
                                        Development of a responsive dashboard with analytics and business reporting features.
                                    </p>
                                    <div className="portfolio-tech">
                                        <span>JavaScript</span>
                                        <span>API</span>
                                        <span>Dashboard</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Hiring History */}
                    <div className="profile-card experience-card">
                        <div className="card-heading">
                            <h2>
                                <i className="fa-solid fa-briefcase"></i>
                                Hiring History
                            </h2>
                        </div>

                        <div className="experience-item">
                            <div className="experience-icon">
                                <i className="fa-solid fa-user"></i>
                            </div>
                            <div className="experience-content">
                                <h3>Full Stack Web Developer</h3>
                                <div>
                                    <span className="company">Freelance Project</span>
                                    <span className="experience-date">Completed • 2026</span>
                                </div>
                                <p>
                                    Hired a freelancer to develop a complete web application with frontend, backend and database integration.
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Recent Freelancer Review */}
                    <div className="profile-card review-card">
                        <div className="card-heading">
                            <h2>
                                <i className="fa-regular fa-star"></i>
                                Recent Freelancer Review
                            </h2>
                        </div>

                        <div className="review-content">
                            <div className="review-user">
                                <div className="review-avatar">RK</div>
                                <div>
                                    <strong>Rahul Kumar</strong>
                                    <span>Freelancer</span>
                                </div>
                            </div>

                            <div className="review-rating">
                                <i className="fa-solid fa-star"></i>
                                <i className="fa-solid fa-star"></i>
                                <i className="fa-solid fa-star"></i>
                                <i className="fa-solid fa-star"></i>
                                <i className="fa-solid fa-star"></i>
                            </div>
                        </div>

                        <p className="review-text">
                            "Great client with clear requirements and excellent communication. The project was well organized and easy to work on."
                        </p>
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
        </main> : <div>loading...</div>
    );
}