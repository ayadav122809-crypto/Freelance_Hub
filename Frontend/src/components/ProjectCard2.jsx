import { NavLink, useNavigate } from "react-router-dom"

export default function ProjectCard2({ freelancerName, category, name, budget, deadline, id, progress = 0, status = "In Progress" }) {

    const navigate = useNavigate();
    const numericProgress = Number(progress) || 0;
    const isCompleted = (status || "").toLowerCase() === "completed" || numericProgress === 100;

    return (
           <div className="project-card">


                    <div className="project-top">


                        <div className="project-category">
                            {category || "General"}
                        </div>


                        <span className="project-status" style={isCompleted ? { background: "#dcfce7", color: "#15803d" } : {}}>
                            {isCompleted ? "Completed" : status}
                        </span>
                    

                    </div>



                    <h3>
                        {name}
                    </h3>


                    <p className="company-name">
                        {freelancerName || "Awaiting Freelancer"}
                    </p>



                    {/* <!-- PROGRESS --> */}

                    <div className="project-progress">


                        <div className="progress-header">

                            <span>Project Progress</span>

                            <strong>{numericProgress}%</strong>

                        </div>


                        <div className="progress-bar">

                            <div className="progress-fill"
                                 style={{ width: `${numericProgress}%`, background: isCompleted ? "#10b981" : undefined }}>
                            </div>

                        </div>

                    </div>



                    {/* <!-- DETAILS --> */}

                    <div className="project-details">


                        <div>

                            <span>Budget</span>

                            <strong>
                                ₹{Number(budget || 0).toLocaleString("en-IN")}
                            </strong>

                        </div>


                        <div>

                            <span>Deadline</span>

                            <strong>
                                {deadline || "Flexible"}
                            </strong>

                        </div>

                    </div>



                    <NavLink to={`/app/clientprojectdetails/${id}`}
                       className="project-btn">

                        View Project

                        <i className="fa-solid fa-arrow-right"></i>

                    </NavLink>

                </div>
    )
}