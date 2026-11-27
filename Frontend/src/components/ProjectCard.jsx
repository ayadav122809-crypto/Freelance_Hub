import { useContext, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { userContext } from "../context/UserContext";

import { BACKEND_URL } from "../config/api";
export default function ProjectCard({ clientName, name, description, skills, budget, id, category, project }) {

    const navigate = useNavigate();

    // const {id} = useParams();
    const { user, fetchProjects } = useContext(userContext);

    const [isApplying, setIsApplying] = useState(false);
    const [justApplied, setJustApplied] = useState(false);

    // Check if currently logged in freelancer has already applied for this project
    const alreadyApplied = (project?.Applications || []).some(app => {
        const flId = app?.freelancer?._id ? String(app.freelancer._id) : (app?.freelancer ? String(app.freelancer) : (typeof app === "string" ? app : null));
        return Boolean(user?._id && flId === String(user._id));
    });

    const isApplied = alreadyApplied || justApplied;

    const handleApply = async(pjId)=>{
        if (isApplied) return;
        if (!user?._id) {
            alert("Please log in as a freelancer to apply.");
            return;
        }

        setIsApplying(true);
        try {
            const res = await fetch(`${BACKEND_URL}/projects/apply/${pjId}`, {
                method: "post",
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ freelancer: user?._id })
            });
            const data = await res.json().catch(() => ({}));
            if (res.ok) {
                setJustApplied(true);
                if (fetchProjects) await fetchProjects();
                alert("Application submitted successfully!");
            } else {
                if (data?.message && data.message.toLowerCase().includes("already applied")) {
                    setJustApplied(true);
                }
                alert(data?.message || "Failed to apply.");
            }
        } catch (error) {
            console.error(error);
            alert("Network error submitting application.");
        } finally {
            setIsApplying(false);
        }
    }


    return (
        <div class="project-card new-project">

            <div class="project-top">

                <span class="client-name">
                    {/* TechStore India */}
                    {clientName}
                </span>

                <span class="project-status urgent">
                    {/* Urgent */}
                    {category}
                </span>

            </div>


            <h3>
                {/* E-commerce Website Development */}
                {name}
            </h3>


            <p class="project-description">
                {/* Build a responsive React-based storefront
                with shopping cart and dynamic Stripe integration. */}
                {description}
            </p>


            <div class="skills">
                {/* {skills} */}
                {skills && skills.map((skill, sIdx) => (
                    <span key={sIdx}>{skill}</span>
                ))}
                {/* <span>Node.js</span>
                <span>Stripe</span> */}

            </div>


            <div class="project-divider"></div>


            <div class="project-bottom">

                <div>

                    <span class="price-label">
                        FIXED PRICE
                    </span>

                    <strong>
                        {/* ₹45,000 */}
                        {typeof budget === "number" ? `₹${budget.toLocaleString("en-IN")}` : (budget && String(budget).startsWith("₹") ? budget : `₹${budget}`)}
                    </strong>

                </div>


                <div class="action-buttons">

                    <span onClick={() => navigate(`/app/projectdetails/${id}`)} class="new1 new2">  <button class="apply-btn">
                        View Details
                        <i class="fa-solid fa-arrow-right"></i>
                    </button>
                    </span>



                    <span class="new1">
                        <button 
                            class="apply-btn" 
                            disabled={isApplied || isApplying}
                            style={isApplied ? { backgroundColor: "#10b981", borderColor: "#10b981", color: "#ffffff", cursor: "default" } : {}}
                            onClick={()=>{
                                handleApply(id);
                            }}
                        >
                            {isApplying ? (
                                <>Applying... <i className="fa-solid fa-spinner fa-spin"></i></>
                            ) : isApplied ? (
                                <>Applied <i className="fa-solid fa-check"></i></>
                            ) : (
                                <>Apply <i className="fa-solid fa-arrow-right"></i></>
                            )}
                        </button>
                    </span>

                </div>

            </div>

        </div>
    )
} 