import { Link, useNavigate, useParams } from "react-router-dom";
import { useContext, useEffect, useMemo, useState } from "react";
import { BACKEND_URL } from "../config/api";
import { userContext } from "../context/UserContext";
import socket from "../assets/sockets/socket";

import NotificationBell from "../components/NotificationBell";
import LoadingScreen from "../components/LoadingScreen";
export default function ClientFreelancerprofile() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { user, projectdata, fetchProjects } = useContext(userContext);

  const [freelancer, setFreelancer] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [headerSearch, setHeaderSearch] = useState("");
  const [showHireModal, setShowHireModal] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [hiringSubmitting, setHiringSubmitting] = useState(false);

  async function getFreelancerDetails() {
    try {
      const res = await fetch(`${BACKEND_URL}/users/${id}`);
      const data = await res.json();
      setFreelancer(Array.isArray(data) ? data[0] : data);
    } catch (err) {
      console.error("Error fetching freelancer details:", err);
    }
  }

  async function getFreelancerReviews() {
    try {
      const res = await fetch(`${BACKEND_URL}/user/reviews/${id}`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) setReviews(data);
      }
    } catch (err) {
      console.error("Error fetching freelancer reviews:", err);
    }
  }

  useEffect(() => {
    if (!id) return;
    const refreshFreelancerView = () => {
      getFreelancerDetails();
      getFreelancerReviews();
    };
    refreshFreelancerView();

    const handleFocus = () => {
      if (document.visibilityState === "visible" || !document.hidden) {
        refreshFreelancerView();
      }
    };
    socket.on("review-submitted", refreshFreelancerView);
    socket.on("user-profile-updated", refreshFreelancerView);
    socket.on("project-hired", refreshFreelancerView);
    window.addEventListener("focus", handleFocus);
    return () => {
      socket.off("review-submitted", refreshFreelancerView);
      socket.off("user-profile-updated", refreshFreelancerView);
      socket.off("project-hired", refreshFreelancerView);
      window.removeEventListener("focus", handleFocus);
    };
  }, [id]);

  // All projects assigned to this freelancer from real database projectdata
  const assignedProjects = useMemo(() => {
    if (!id || !projectdata) return [];
    return projectdata.filter((pj) => {
      const aId = pj.assignedFreelancer?._id
        ? String(pj.assignedFreelancer._id)
        : (pj.assignedFreelancer ? String(pj.assignedFreelancer) : null);
      return aId === String(id);
    });
  }, [projectdata, id]);

  const completedProjects = useMemo(() => {
    return assignedProjects.filter(
      (pj) => (pj.status || "").toLowerCase() === "completed" || pj.progress === 100
    );
  }, [assignedProjects]);

  const ongoingProjects = useMemo(() => {
    return assignedProjects.filter(
      (pj) => (pj.status || "").toLowerCase() !== "completed" && pj.progress !== 100
    );
  }, [assignedProjects]);

  const jobSuccessRate = assignedProjects.length > 0
    ? `${Math.round((completedProjects.length / assignedProjects.length) * 100)}%`
    : "New";

  const avgRating = reviews.length > 0
    ? (reviews.reduce((sum, r) => sum + (Number(r.star) || 0), 0) / reviews.length).toFixed(1)
    : (freelancer?.rating ? Number(freelancer.rating).toFixed(1) : null);

  // Client's open unassigned projects (for Hire modal)
  const clientOpenProjects = useMemo(() => {
    const uid = user?._id ? String(user._id) : null;
    if (!uid || !projectdata) return [];
    return projectdata.filter((pj) => {
      const cId = pj.client?._id ? String(pj.client._id) : (pj.client ? String(pj.client) : null);
      const isAssigned = Boolean(pj.assignedFreelancer);
      const status = (pj.status || "open").toLowerCase();
      return cId === uid && !isAssigned && status !== "completed" && status !== "closed";
    });
  }, [projectdata, user?._id]);

  useEffect(() => {
    if (clientOpenProjects.length > 0 && !selectedProjectId) {
      setSelectedProjectId(clientOpenProjects[0]._id);
    }
  }, [clientOpenProjects, selectedProjectId]);

  const skillList = useMemo(() => {
    if (!freelancer?.skills) return [];
    return Array.isArray(freelancer.skills)
      ? freelancer.skills.flatMap((s) => String(s).split(",").map((i) => i.trim())).filter(Boolean)
      : String(freelancer.skills).split(",").map((i) => i.trim()).filter(Boolean);
  }, [freelancer?.skills]);

  const servicesList = useMemo(() => {
    if (!freelancer?.services) return [];
    return Array.isArray(freelancer.services)
      ? freelancer.services.flatMap((s) => String(s).split(",").map((i) => i.trim())).filter(Boolean)
      : String(freelancer.services).split(",").map((i) => i.trim()).filter(Boolean);
  }, [freelancer?.services]);

  const specializationList = useMemo(() => {
    const items = [];
    if (freelancer?.domain) items.push(freelancer.domain);
    skillList.forEach((sk) => {
      if (!items.includes(sk)) items.push(sk);
    });
    return items.slice(0, 6);
  }, [freelancer?.domain, skillList]);

  const expectedRateText = freelancer?.hourlyRate
    ? `₹${Number(freelancer.hourlyRate).toLocaleString("en-IN")}`
    : (freelancer?.budget
      ? `₹${Number(freelancer.budget).toLocaleString("en-IN")}`
      : "Negotiable");

  const handleHireSubmit = async (e) => {
    e.preventDefault();
    if (!selectedProjectId || !freelancer?._id) return;
    setHiringSubmitting(true);
    try {
      const res = await fetch(`${BACKEND_URL}/projects/hire/${selectedProjectId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ freelancerId: freelancer._id })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        alert(`🎉 Congratulations! ${freelancer.username} has been hired for your project.`);
        setShowHireModal(false);
        if (fetchProjects) await fetchProjects();
        navigate(`/app/clientprojectdetails/${selectedProjectId}`);
      } else {
        alert(data.message || "Could not hire freelancer for this project.");
      }
    } catch (err) {
      console.error("Hire error:", err);
      alert("Network error connecting to backend.");
    } finally {
      setHiringSubmitting(false);
    }
  };

  if (!freelancer) {
    return (
      <LoadingScreen
        variant="page"
        title="Loading Freelancer Profile..."
        subtitle="Fetching experience, skills, portfolio and reviews"
      />
    );
  }

  const initials = freelancer.username
    ? freelancer.username
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((n) => n[0])
        .join("")
        .toUpperCase()
    : "?";

  const memberSince = freelancer.createdAt
    ? new Date(freelancer.createdAt).toLocaleDateString("en-IN", { month: "short", year: "numeric" })
    : "Recently";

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
              value={headerSearch}
              onChange={(e) => setHeaderSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && headerSearch.trim()) {
                  navigate(`/app/findfreelancers?search=${encodeURIComponent(headerSearch.trim())}`);
                }
              }}
              placeholder="Search freelancers or skills..."
            />
          </div>

          <NotificationBell />
        </div>
      </header>

      {/* =====================================================
           PROFILE INTRO CARD
      ====================================================== */}
      <section className="profile-header-card">
        <div className="profile-avatar">
          {freelancer.profileImg ? (
            <img
              src={`${BACKEND_URL}/img/${freelancer.profileImg}`}
              alt={freelancer.username}
              style={{ width: "100%", height: "100%", borderRadius: "50%", objectFit: "cover" }}
              onError={(e) => { e.target.style.display = "none"; }}
            />
          ) : (
            initials
          )}
        </div>

        <div className="profile-main">
          <div className="profile-name-row">
            <h2>{freelancer.username}</h2>
            <i className="fa-solid fa-circle-check verified"></i>
            <span className="verified-text">Verified Freelancer</span>
          </div>

          <h3 className="fh-domain">
            {freelancer.domain || "Freelancer"}
          </h3>

          <div className="profile-details">
            <span>
              <i className="fa-solid fa-location-dot"></i>
              {freelancer.location || "India"}
            </span>

            <span>
              <i className="fa-solid fa-briefcase"></i>
              {freelancer.experience || "Experienced"}
            </span>

            <span>
              <i className="fa-solid fa-language"></i>
              {freelancer.languages || "English, Hindi"}
            </span>

            {freelancer.phone && (
              <span>
                <i className="fa-solid fa-phone"></i>
                {freelancer.phone}
              </span>
            )}
          </div>

          <div className="availability">
            <span className="availability-dot"></span>
            Available for new projects
          </div>
        </div>

        {/* PROFILE ACTIONS */}
        <div className="profile-action">
          <div className="budget-box">
            <span>Expected Rate</span>
            <strong>{expectedRateText}</strong>
          </div>

          <div className="profile-buttons">
            <Link
              to="/app/clientchat"
              state={{ selectedUserId: freelancer._id }}
              className="message-button"
            >
              <i className="fa-regular fa-comment"></i>
              Message Freelancer
            </Link>

            <button
              type="button"
              onClick={() => setShowHireModal(true)}
              className="hire-button"
              style={{ border: "none", cursor: "pointer" }}
            >
              <i className="fa-solid fa-briefcase"></i>
              Hire Freelancer
            </button>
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
            <strong>{avgRating ? `${avgRating} / 5` : "New"}</strong>
            <small>{reviews.length} review{reviews.length === 1 ? "" : "s"}</small>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <i className="fa-solid fa-check"></i>
          </div>
          <div className="stat-info">
            <span>Job Success</span>
            <strong>{jobSuccessRate}</strong>
            <small>
              {assignedProjects.length > 0
                ? `${completedProjects.length} of ${assignedProjects.length} completed`
                : "Ready to deliver"}
            </small>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <i className="fa-solid fa-folder-open"></i>
          </div>
          <div className="stat-info">
            <span>Completed Projects</span>
            <strong>{completedProjects.length}</strong>
            <small>{ongoingProjects.length} currently active</small>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <i className="fa-solid fa-clock"></i>
          </div>
          <div className="stat-info">
            <span>Active Projects</span>
            <strong>{ongoingProjects.length}</strong>
            <small>Member since {memberSince}</small>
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
              <h3>About Freelancer</h3>
            </div>

            <p className="about-text">
              {freelancer.description || `${freelancer.username} has not added a detailed bio yet.`}
            </p>
          </div>

          {/* SKILLS & EXPERTISE */}
          <div className="content-card">
            <div className="card-title">
              <i className="fa-solid fa-code"></i>
              <h3>Skills & Expertise</h3>
            </div>

            <div className="skill-list">
              {skillList.length > 0 ? (
                skillList.map((skill, index) => (
                  <span key={index}>{skill}</span>
                ))
              ) : (
                <p style={{ margin: 0, color: "#64748b", fontSize: "14px" }}>
                  No skills added yet.
                </p>
              )}
            </div>
          </div>

          {/* PORTFOLIO (DYNAMIC FROM REAL ASSIGNED PROJECTS) */}
          <div className="content-card">
            <div className="card-heading-row">
              <div className="card-title">
                <i className="fa-solid fa-briefcase"></i>
                <h3>Portfolio</h3>
              </div>
              <span className="project-count">
                {assignedProjects.length} Project{assignedProjects.length === 1 ? "" : "s"}
              </span>
            </div>

            <div className="portfolio-grid">
              {assignedProjects.length > 0 ? (
                assignedProjects.map((pj) => {
                  const isClientOwner = user?._id && String(pj.client?._id || pj.client) === String(user._id);
                  const pjSkills = Array.isArray(pj.skills) ? pj.skills : [];
                  return (
                    <div className="portfolio-card" key={pj._id}>
                      <div className="portfolio-icon">
                        <i className="fa-solid fa-laptop-code"></i>
                      </div>
                      <div className="portfolio-content">
                        <h4>{pj.name}</h4>
                        <p>
                          {pj.description
                            ? (pj.description.length > 110 ? pj.description.slice(0, 110) + "..." : pj.description)
                            : "Assigned project on FreelanceHub."}
                        </p>
                        <div className="portfolio-tech">
                          {pjSkills.slice(0, 3).map((sk, idx) => (
                            <span key={idx}>{sk}</span>
                          ))}
                        </div>
                        {isClientOwner ? (
                          <Link to={`/app/clientprojectdetails/${pj._id}`} className="portfolio-link">
                            View Project
                            <i className="fa-solid fa-arrow-up-right-from-square"></i>
                          </Link>
                        ) : (
                          <span className="portfolio-link" style={{ cursor: "default", color: "#16a34a" }}>
                            {pj.progress !== undefined ? `${pj.progress}% Progress` : (pj.status || "Active")}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div style={{ gridColumn: "1 / -1", padding: "24px", textAlign: "center", color: "#64748b", background: "#f8fafc", borderRadius: "10px" }}>
                  <p style={{ margin: 0, fontWeight: "500" }}>No projects completed or active on FreelanceHub yet.</p>
                </div>
              )}
            </div>
          </div>

          {/* SERVICES OFFERED */}
          <div className="content-card">
            <div className="card-title">
              <i className="fa-solid fa-layer-group"></i>
              <h3>Services Offered</h3>
            </div>

            <div className="services-list">
              {servicesList.length > 0 ? (
                servicesList.map((service, idx) => (
                  <div className="service-item" key={idx}>
                    <i className="fa-solid fa-code"></i>
                    <div>
                      <strong>{service}</strong>
                      <span>Provided by {freelancer.username}</span>
                    </div>
                  </div>
                ))
              ) : (
                <p style={{ margin: 0, color: "#64748b", fontSize: "14px" }}>
                  No services listed yet.
                </p>
              )}
            </div>
          </div>

          {/* CLIENT REVIEWS */}
          <div className="content-card">
            <div className="card-heading-row">
              <div className="card-title">
                <i className="fa-solid fa-star"></i>
                <h3>Client Reviews</h3>
              </div>
              <span className="project-count">
                {reviews.length} Review{reviews.length === 1 ? "" : "s"}
              </span>
            </div>

            {reviews.length > 0 ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "14px", marginTop: "8px" }}>
                {reviews.map((rev, idx) => {
                  const rName = rev.reviewer?.username || "Verified Client";
                  const rInit = rName.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2) || "CL";
                  const stars = Math.round(Number(rev.star) || 5);
                  return (
                    <div
                      key={rev._id || idx}
                      style={{
                        padding: "16px",
                        borderRadius: "12px",
                        border: "1px solid #e2e8f0",
                        background: "#f8fafc"
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px", flexWrap: "wrap", gap: "8px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                          <div style={{
                            width: "36px",
                            height: "36px",
                            borderRadius: "50%",
                            background: "#dbeafe",
                            color: "#1d4ed8",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontWeight: "700",
                            fontSize: "13px"
                          }}>
                            {rInit}
                          </div>
                          <div>
                            <strong style={{ fontSize: "14px", color: "#0f172a", display: "block" }}>{rName}</strong>
                            <span style={{ fontSize: "12px", color: "#64748b" }}>
                              {rev.project?.name || "Completed Project"}
                            </span>
                          </div>
                        </div>

                        <div style={{ display: "flex", alignItems: "center", gap: "4px", color: "#f59e0b", fontSize: "13px" }}>
                          {[1, 2, 3, 4, 5].map((n) => (
                            <i key={n} className={n <= stars ? "fa-solid fa-star" : "fa-regular fa-star"}></i>
                          ))}
                          <strong style={{ color: "#0f172a", marginLeft: "4px" }}>{rev.star}/5</strong>
                        </div>
                      </div>

                      <p style={{ margin: "0 0 6px", fontSize: "13.5px", color: "#334155", lineHeight: 1.5 }}>
                        {rev.comment || "Great work delivered."}
                      </p>
                      <small style={{ fontSize: "11px", color: "#94a3b8" }}>
                        {rev.createdAt
                          ? new Date(rev.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
                          : "Recent"}
                      </small>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div style={{ padding: "20px", textAlign: "center", color: "#64748b", background: "#f8fafc", borderRadius: "10px" }}>
                <p style={{ margin: 0, fontWeight: "500" }}>No client reviews yet.</p>
                <small>Reviews appear here after a client rates {freelancer.username} on a completed project.</small>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT SIDEBAR */}
        <aside className="profile-sidebar">
          {/* HIRE CARD */}
          <div className="side-card hire-card">
            <h3>Hire {freelancer.username}</h3>
            <p>
              Discuss your project requirements or directly send a hiring request
              to {freelancer.username}.
            </p>

            <div className="hire-budget">
              <span>Expected Rate</span>
              <strong>{expectedRateText}</strong>
              <small>Fixed / Project Rate</small>
            </div>

            <div className="hire-actions">
              <Link
                to="/app/clientchat"
                state={{ selectedUserId: freelancer._id }}
                className="side-message-btn"
              >
                <i className="fa-regular fa-comment"></i>
                Message Freelancer
              </Link>

              <button
                type="button"
                onClick={() => setShowHireModal(true)}
                className="hire-full-btn"
                style={{ border: "none", cursor: "pointer", width: "100%" }}
              >
                <i className="fa-solid fa-briefcase"></i>
                Hire Freelancer
              </button>
            </div>
          </div>

          {/* FREELANCER DETAILS */}
          <div className="side-card">
            <h3>Freelancer Details</h3>

            <div className="detail-row">
              <span>Experience</span>
              <strong>{freelancer.experience || "Not specified"}</strong>
            </div>

            <div className="detail-row">
              <span>Projects Completed</span>
              <strong>{completedProjects.length}</strong>
            </div>

            <div className="detail-row">
              <span>Job Success</span>
              <strong>{jobSuccessRate}</strong>
            </div>

            <div className="detail-row">
              <span>Languages</span>
              <strong>{freelancer.languages || "English, Hindi"}</strong>
            </div>

            <div className="detail-row">
              <span>Location</span>
              <strong>{freelancer.location || "India"}</strong>
            </div>

            <div className="detail-row">
              <span>Member Since</span>
              <strong>{memberSince}</strong>
            </div>
          </div>

          {/* SPECIALIZATION */}
          <div className="side-card">
            <h3>Specialization</h3>

            <div className="specialization-list">
              {specializationList.length > 0 ? (
                specializationList.map((spec, idx) => (
                  <span key={idx}>{spec}</span>
                ))
              ) : (
                <span>{freelancer.domain || "Freelancing"}</span>
              )}
            </div>
          </div>

          {/* AVAILABILITY */}
          <div className="side-card availability-card">
            <div className="availability-title">
              <i className="fa-solid fa-circle-check"></i>
              <strong>Available for Work</strong>
            </div>
            <p>
              {freelancer.username} is currently accepting new projects and client inquiries.
            </p>
          </div>
        </aside>
      </section>

      {/* HIRE FREELANCER MODAL */}
      {showHireModal && (
        <div style={{
          position: "fixed",
          top: 0, left: 0, right: 0, bottom: 0,
          background: "rgba(15, 23, 42, 0.55)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 1000,
          padding: "16px"
        }}>
          <div style={{
            background: "#ffffff",
            borderRadius: "16px",
            padding: "26px",
            maxWidth: "460px",
            width: "100%",
            boxShadow: "0 20px 50px rgba(0, 0, 0, 0.2)"
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
              <h2 style={{ margin: 0, fontSize: "19px", color: "#0f172a" }}>Hire {freelancer.username}</h2>
              <button
                type="button"
                onClick={() => setShowHireModal(false)}
                style={{ background: "none", border: "none", fontSize: "20px", color: "#64748b", cursor: "pointer" }}
              >
                ×
              </button>
            </div>

            {clientOpenProjects.length > 0 ? (
              <form onSubmit={handleHireSubmit}>
                <p style={{ fontSize: "13.5px", color: "#64748b", margin: "0 0 14px" }}>
                  Select one of your open projects to hire <strong>{freelancer.username}</strong>:
                </p>
                <select
                  value={selectedProjectId}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "14px",
                    marginBottom: "18px"
                  }}
                >
                  {clientOpenProjects.map((pj) => (
                    <option key={pj._id} value={pj._id}>
                      {pj.name} (₹{Number(pj.budget || 0).toLocaleString("en-IN")})
                    </option>
                  ))}
                </select>
                <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
                  <button
                    type="button"
                    onClick={() => setShowHireModal(false)}
                    style={{
                      padding: "9px 16px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      color: "#475569",
                      fontWeight: "600",
                      cursor: "pointer"
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={hiringSubmitting}
                    style={{
                      padding: "9px 18px",
                      borderRadius: "8px",
                      border: "none",
                      background: "#10b981",
                      color: "#ffffff",
                      fontWeight: "600",
                      cursor: hiringSubmitting ? "not-allowed" : "pointer"
                    }}
                  >
                    {hiringSubmitting ? "Hiring..." : "Confirm Hire"}
                  </button>
                </div>
              </form>
            ) : (
              <div>
                <p style={{ fontSize: "14px", color: "#475569", margin: "0 0 16px" }}>
                  You don't have any open unassigned projects right now. Post a new project first to hire {freelancer.username}!
                </p>
                <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
                  <button
                    type="button"
                    onClick={() => setShowHireModal(false)}
                    style={{
                      padding: "9px 16px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      color: "#475569",
                      fontWeight: "600",
                      cursor: "pointer"
                    }}
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowHireModal(false);
                      navigate("/app/postprojects");
                    }}
                    style={{
                      padding: "9px 18px",
                      borderRadius: "8px",
                      border: "none",
                      background: "#2563eb",
                      color: "#ffffff",
                      fontWeight: "600",
                      cursor: "pointer"
                    }}
                  >
                    Post New Project
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
