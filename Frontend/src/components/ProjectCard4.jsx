import React from "react";
import { Link, useNavigate } from "react-router-dom";

export default function ProjectCard4({ clientName, name, description, skills, budget, id, category }) {
    const navigate = useNavigate();

    const clientInitials = clientName
        ? clientName.trim().split(/\s+/).slice(0, 2).map(n => n[0]).join("").toUpperCase()
        : "CL";

    return (
        <div className="find-project-card">
            <div className="project-header">
                <div className="client-info">
                    <div className="client-avatar">
                        {clientInitials}
                    </div>
                    <div>
                        <strong>{clientName || "Client"}</strong>
                        <span>
                            Verified Client
                            <i className="fa-solid fa-circle-check"></i>
                        </span>
                    </div>
                </div>

                <span className="project-badge">
                    {category}
                </span>
            </div>

            <div className="project-content">
                <h3>{name}</h3>
                <p>{description}</p>

                <div className="project-skills">
                    {skills && skills.map((skill, index) => (
                        <span key={index}>{skill}</span>
                    ))}
                </div>
            </div>

            <div className="project-details">
                <div className="detail-item">
                    <span>PROJECT TYPE</span>
                    <strong>Fixed Price</strong>
                </div>

                <div className="detail-item">
                    <span>BUDGET</span>
                    <strong>₹{budget}</strong>
                </div>

                <div className="detail-item">
                    <span>PROPOSALS</span>
                    <strong>Open</strong>
                </div>
            </div>

            <div className="project-footer">
                <span className="posted-time">
                    <i className="fa-regular fa-clock"></i>
                    Recently Posted
                </span>

                <div style={{ display: "flex", gap: "8px" }}>
                    <button
                        type="button"
                        onClick={() => navigate(`/app/projectdetails/${id}`)}
                        className="apply-btn"
                        style={{ background: "#f1f5f9", color: "#334155" }}
                    >
                        View Details
                    </button>
 
                       
                    <Link  to={`/app/projectdetails/${id}`} className="apply-btn">   
                        Apply Now
                        <i className="fa-solid fa-arrow-right"></i>
                    </Link>
                </div>
            </div>
        </div>
    );
}
