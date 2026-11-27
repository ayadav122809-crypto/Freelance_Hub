import { useNavigate, NavLink } from "react-router-dom"
import { BACKEND_URL } from "../config/api"

export default function ProjectCard3({ freelancerName, category, ratings, description, skills, location, experience, budget, isActive, id, profileImg }) {

    const navigate = useNavigate();

    const skillList = Array.isArray(skills)
        ? skills
        : (typeof skills === "string" ? skills.split(",").map(s => s.trim()).filter(Boolean) : []);

    return (
        <div className="freelancer-card">

            <div className="freelancer-top">

                <div className="freelancer-avatar avatar-one">
                    {profileImg ? (
                        <img
                            src={`${BACKEND_URL}/img/${profileImg}`}
                            alt={freelancerName}
                            style={{ width: "100%", height: "100%", borderRadius: "50%", objectFit: "cover" }}
                            onError={(e) => { e.target.style.display = "none"; }}
                        />
                    ) : (
                        freelancerName
                            ? freelancerName
                                .trim()
                                .split(/\s+/)
                                .slice(0, 2)
                                .map(name => name[0])
                                .join("")
                                .toUpperCase()
                            : "?"
                    )}
                </div>

                <div className="freelancer-main">

                    <div className="name-row">

                        <h3>
                            {freelancerName}
                        </h3>

                        <i className="fa-solid fa-circle-check verified"></i>

                    </div>

                    <p className="role">
                        {category || "Freelancer"}
                    </p>

                    <div className="rating">

                        <i className="fa-solid fa-star"></i>

                        <strong>{ratings ? Number(ratings).toFixed(1) : "New"}</strong>

                        <span>{ratings ? "(Client Rated)" : "(No reviews yet)"}</span>

                    </div>

                </div>

            </div>


            <p className="description">
                {description || "Skilled freelancer ready to deliver quality digital solutions."}
            </p>


            <div className="skills">
                {skillList.slice(0, 4).map((skill, idx) => (
                    <span key={idx}>{skill}</span>
                ))}
            </div>


            <div className="freelancer-info">

                <div>
                    <i className="fa-solid fa-location-dot"></i>
                    <span>{location || "India"}</span>
                </div>

                <div>
                    <i className="fa-solid fa-briefcase"></i>
                    <span>{experience || "Available"}</span>
                </div>

            </div>


            <div className="card-bottom">

                <div className="rate">

                    <strong>
                        {budget ? `₹${Number(budget).toLocaleString("en-IN")}` : "Negotiable"}
                    </strong>

                    {budget && <span>Expected Rate</span>}

                </div>

                <span className="available">
                    Available
                </span>

            </div>


            <div className="card-actions">

                <NavLink to={`/app/clientfreelancerprofile/${id}`} className="view-btn">
                    View Profile
                </NavLink>

                <NavLink to="/app/clientchat" state={{ selectedUserId: id }} className="hire-btn">
                    Message Freelancer
                </NavLink>

            </div>

        </div>
    )
}