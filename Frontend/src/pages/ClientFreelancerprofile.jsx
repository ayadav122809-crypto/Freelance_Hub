import { NavLink, useNavigate } from "react-router-dom";
import { useParams } from "react-router-dom";
import { useState, useEffect, } from "react";
import { BACKEND_URL } from "../config/api";
// import { userContext } from "../context/UserContext";

export default function ClientFreelancerprofile() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [freelancer, setFreelancer] = useState(null);
  //  const { user } = useContext(userContext);

  async function getFreelancerDetails() {
   await fetch(`${BACKEND_URL}/users/${id}`)
      .then((res) => res.json())
      .then((data) => {
        console.log("freelancer profile---", data);
        setFreelancer(data[0])
      })// backend returns array
      .catch((err) => console.error(err));
  }

  useEffect(() => {

    if(id){
      getFreelancerDetails();
    }

  }, [id]);

  if (!freelancer) {
    return <h2>Loading freelancer profile...</h2>;
  }
  return (
    <main className="main-content client-freelancer-profile-page freelancer-profile-page">

      {/* =====================================================
           PAGE HEADER
      ====================================================== */}
      <header className="page-header">
        <div className="header-left">
          <h1>Freelancer Profile</h1>
          <p>View freelancer experience, skills and portfolio.</p>
        </div>

        <div className="header-right">
          <div className="search-box">
            <i className="fa-solid fa-magnifying-glass"></i>
            <input
              type="text"
              placeholder="Search freelancers or skills..."
            />
          </div>

          <div className="notification">
            <i className="fa-regular fa-bell"></i>
          </div>
        </div>
      </header>

      {/* =====================================================
           PROFILE INTRO CARD
      ====================================================== */}
      <section className="profile-header-card">
        <div className="profile-avatar">
          {/* RS */}
             {freelancer
                        ? freelancer.username
                            .trim()
                            .split(/\s+/)
                            .slice(0, 2)
                            .map(name => name[0])
                            .join("")
                            .toUpperCase()
                        : "?"}
          </div>

        <div className="profile-main">
          <div className="profile-name-row">
            <h2>
              {/* Rahul Sharma */}
              {freelancer.username}
            </h2>
            <i className="fa-solid fa-circle-check verified"></i>
            <span className="verified-text">Verified Freelancer</span>
          </div>

          <h3 className="fh-domain">
            {/* Full Stack Developer */}
            {freelancer.domain}
          </h3>

          <div className="profile-details">
            <span>
              <i className="fa-solid fa-location-dot"></i>
              {/* Gujarat, India */}
              {freelancer.location}
            </span>

            <span>
              <i className="fa-solid fa-briefcase"></i>
              {/* 5+ Years Experience */}
              {freelancer.experience}
            </span>

            <span>
              <i className="fa-solid fa-language"></i>
              {/* English, Hindi */}
              {freelancer.languages}
            </span>
          </div>

          <div className="availability">
            <span className="availability-dot"></span>
            Available for new projects
          </div>
        </div>

        {/* PROFILE ACTIONS */}
        <div className="profile-action">
          <div className="budget-box">
            <span>Fixed Budget</span>
            <strong>
              {/* ₹45,000 */}
              {freelancer.budget}
            </strong>
          </div>

          <div className="profile-buttons">
            <a href="#" className="message-button">
              <i className="fa-regular fa-comment"></i>
              Message Freelancer
            </a>

            <a href="#" className="hire-button">
              <i className="fa-solid fa-briefcase"></i>
              Hire Freelancer
            </a>
          </div>
        </div>
      </section>

      {/* =====================================================
           STATS
      ====================================================== */}
      <section className="profile-stats">
        <div className="stat-card">
          <div className="stat-icon">
            <i className="fa-solid fa-star"></i>
          </div>
          <div className="stat-info">
            <span>Rating</span>
            <strong>4.9 / 5</strong>
            <small>38 reviews</small>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <i className="fa-solid fa-check"></i>
          </div>
          <div className="stat-info">
            <span>Job Success</span>
            <strong>98%</strong>
            <small>Excellent record</small>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <i className="fa-solid fa-folder-open"></i>
          </div>
          <div className="stat-info">
            <span>Completed Projects</span>
            <strong>24</strong>
            <small>Successfully completed</small>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <i className="fa-solid fa-clock"></i>
          </div>
          <div className="stat-info">
            <span>Response Time</span>
            <strong>2 Hours</strong>
            <small>Usually responds quickly</small>
          </div>
        </div>
      </section>

      {/* =====================================================
           PROFILE CONTENT LAYOUT
      ====================================================== */}
      <section className="profile-layout">
        {/* LEFT CONTENT */}
        <div className="profile-content">
          {/* ABOUT FREELANCER */}
          <div className="content-card">
            <div className="card-title">
              <i className="fa-regular fa-user"></i>
              <h3>
                About Freelancer
               
              </h3>
            </div>

            <p className="about-text">
            {freelancer.description}
            </p>

            {/* <p className="about-text">
              I focus on writing clean, maintainable code and creating reliable
              applications that provide a smooth user experience. I have worked with
              startups and businesses on e-commerce platforms, business websites,
              dashboards and custom web applications.
            </p> */}
          </div>

          {/* SKILLS & EXPERTISE */}
          <div className="content-card">
            <div className="card-title">
              <i className="fa-solid fa-code"></i>
              <h3>Skills & Expertise</h3>
            </div>

            <div className="skill-list">
              {/* <span>HTML5</span>
              <span>CSS3</span>
              <span>JavaScript</span>
              <span>React.js</span>
              <span>Node.js</span>
              <span>Express.js</span>
              <span>MongoDB</span>
              <span>REST API</span>
              <span>Git & GitHub</span>
              <span>Responsive Web Design</span> */}
              {freelancer.skills?.map((skill, index) => (
                <span key={index}>{skill}</span>
              ))}

            </div>
          </div>

          {/* PORTFOLIO */}
          <div className="content-card">
            <div className="card-heading-row">
              <div className="card-title">
                <i className="fa-solid fa-briefcase"></i>
                <h3>Portfolio</h3>
              </div>
              <span className="project-count">4 Projects</span>
            </div>

            <div className="portfolio-grid">
              <div className="portfolio-card">
                <div className="portfolio-icon">
                  <i className="fa-solid fa-cart-shopping"></i>
                </div>
                <div className="portfolio-content">
                  <h4>E-commerce Website</h4>
                  <p>
                    Complete online shopping platform with product management, cart,
                    checkout and admin dashboard.
                  </p>
                  <div className="portfolio-tech">
                    <span>React.js</span>
                    <span>Node.js</span>
                    <span>MongoDB</span>
                  </div>
                  <a href="#" className="portfolio-link">
                    View Portfolio
                    <i className="fa-solid fa-arrow-up-right-from-square"></i>
                  </a>
                </div>
              </div>

              <div className="portfolio-card">
                <div className="portfolio-icon">
                  <i className="fa-solid fa-chart-column"></i>
                </div>
                <div className="portfolio-content">
                  <h4>Business Dashboard</h4>
                  <p>
                    Interactive dashboard for tracking business performance, users
                    and financial data.
                  </p>
                  <div className="portfolio-tech">
                    <span>React.js</span>
                    <span>JavaScript</span>
                    <span>REST API</span>
                  </div>
                  <a href="#" className="portfolio-link">
                    View Portfolio
                    <i className="fa-solid fa-arrow-up-right-from-square"></i>
                  </a>
                </div>
              </div>

              <div className="portfolio-card">
                <div className="portfolio-icon">
                  <i className="fa-solid fa-building"></i>
                </div>
                <div className="portfolio-content">
                  <h4>Corporate Website</h4>
                  <p>
                    Professional business website designed for a growing technology
                    company.
                  </p>
                  <div className="portfolio-tech">
                    <span>HTML5</span>
                    <span>CSS3</span>
                    <span>JavaScript</span>
                  </div>
                  <a href="#" className="portfolio-link">
                    View Portfolio
                    <i className="fa-solid fa-arrow-up-right-from-square"></i>
                  </a>
                </div>
              </div>

              <div className="portfolio-card">
                <div className="portfolio-icon">
                  <i className="fa-solid fa-mobile-screen-button"></i>
                </div>
                <div className="portfolio-content">
                  <h4>Task Management App</h4>
                  <p>
                    Full stack task management application with user authentication
                    and project tracking.
                  </p>
                  <div className="portfolio-tech">
                    <span>React.js</span>
                    <span>Express.js</span>
                    <span>MongoDB</span>
                  </div>
                  <a href="#" className="portfolio-link">
                    View Portfolio
                    <i className="fa-solid fa-arrow-up-right-from-square"></i>
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* SERVICES OFFERED */}
          <div className="content-card">
            <div className="card-title">
              <i className="fa-solid fa-layer-group"></i>
              <h3>Services Offered</h3>
            </div>

            <div className="services-list">
              <div className="service-item">
                <i className="fa-solid fa-code"></i>
                <div>
                  <strong>Full Stack Web Development</strong>
                  <span>
                    Complete frontend and backend web application development.
                  </span>
                </div>
              </div>

              <div className="service-item">
                <i className="fa-solid fa-cart-shopping"></i>
                <div>
                  <strong>E-commerce Development</strong>
                  <span>
                    Custom online stores with product and order management.
                  </span>
                </div>
              </div>

              <div className="service-item">
                <i className="fa-solid fa-plug"></i>
                <div>
                  <strong>API Development & Integration</strong>
                  <span>
                    REST APIs and third-party service integration.
                  </span>
                </div>
              </div>

              <div className="service-item">
                <i className="fa-solid fa-screwdriver-wrench"></i>
                <div>
                  <strong>Website Maintenance</strong>
                  <span>
                    Bug fixing, improvements and ongoing technical support.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT SIDEBAR */}
        <aside className="profile-sidebar">
          {/* HIRE CARD */}
          <div className="side-card hire-card">
            <h3>Hire Rahul Sharma</h3>
            <p>
              Discuss your project requirements or directly send a hiring request
              to this freelancer.
            </p>

            <div className="hire-budget">
              <span>Typical Project Budget</span>
              <strong>₹45,000</strong>
              <small>Fixed Price</small>
            </div>

            <div className="hire-actions">
              <a href="#" className="side-message-btn">
                <i className="fa-regular fa-comment"></i>
                Message Freelancer
              </a>

              <a href="#" className="hire-full-btn">
                <i className="fa-solid fa-briefcase"></i>
                Hire Freelancer
              </a>
            </div>
          </div>

          {/* FREELANCER DETAILS */}
          <div className="side-card">
            <h3>Freelancer Details</h3>

            <div className="detail-row">
              <span>Experience</span>
              <strong>
                {/* 5+ Years */}
                {freelancer.experience}
                </strong>
            </div>

            <div className="detail-row">
              <span>Projects Completed</span>
              <strong>24</strong>
            </div>

            <div className="detail-row">
              <span>Job Success</span>
              <strong>98%</strong>
            </div>

            <div className="detail-row">
              <span>Languages</span>
              <strong>
                {/* English, Hindi */}
                {freelancer.languages}
                </strong>
            </div>

            <div className="detail-row">
              <span>Location</span>
              <strong>
                {/* Gujarat, India */}
                {freelancer.location}
                </strong>
            </div>
          </div>

          {/* SPECIALIZATION */}
          <div className="side-card">
            <h3>Specialization</h3>

            <div className="specialization-list">
              <span>Web Development</span>
              <span>MERN Stack</span>
              <span>E-commerce</span>
              <span>API Development</span>
              <span>Database Development</span>
            </div>
          </div>

          {/* AVAILABILITY */}
          <div className="side-card availability-card">
            <div className="availability-title">
              <i className="fa-solid fa-circle-check"></i>
              <strong>Available for Work</strong>
            </div>
            <p>
              Rahul is currently accepting new projects and client inquiries.
            </p>
          </div>
        </aside>
      </section>
    </main>
  );
}