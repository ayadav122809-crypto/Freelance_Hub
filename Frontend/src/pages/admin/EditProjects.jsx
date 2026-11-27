import React, { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { getAdminProjects, updateAdminProject, addAdminProject, saveAdminProjects } from "./adminData";

export default function EditProjects() {
    const { id } = useParams();
    const navigate = useNavigate();

    const isNew = id === "new";

    const [formData, setFormData] = useState({
        title: "",
        client: "",

        // companyname: "",

        // companyemail: "",

        freelancername: "",

        projecttype: "",



        description: "",
        projectobjective: "",
        budget: 0,
        deadline: "",
        proposals: [],

        expecteddeliverables: [],
        requiredskills: [],
        dataRequest: "",
        profileImg: "myimg.png",
    });

    //  title: "",
    //     category: "Website Development",
    //     clientName: "",
    //     clientEmail: "",
    //     freelancerName: "Ayush Yadav",
    //     budget: "₹30,000",
    //     rawBudget: 30000,
    //     status: "In Progress",
    //     postedDate: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
    //     deadline: "",
    //     description: "",
    //     skills: "React, JavaScript"

    const [savedSuccess, setSavedSuccess] = useState(false);

    useEffect(() => {
        if (!isNew && id) {
            const projects = getAdminProjects();
            const existing = projects.find((p) => String(p.id) === String(id) || String(p._id) === String(id));
            if (existing) {
                setFormData({
                    title: existing.title || existing.name || "",
                    client: existing.clientName || existing.client || "",
                    freelancername: existing.freelancerName || existing.freelancername || "Unassigned",
                    projecttype: existing.category || existing.projecttype || "Website Development",
                    description: existing.description || "",
                    projectobjective: existing.projectobjective || "",
                    budget: existing.rawBudget !== undefined ? existing.rawBudget : (existing.budget || 0),
                    deadline: existing.deadline || "",
                    skills: existing.skills || "",
                    dataRequest: existing.dataRequest || ""
                });
            }
        }
    }, [id, isNew]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: value
        }));
    };


    

    

    const handleSubmit = async (e) => {
        e.preventDefault();

        const payload = {
            title: formData.title,
            name: formData.title,
            category: formData.projecttype || "Website Development",
            clientName: formData.client || "Direct Client",
            freelancerName: formData.freelancername || "Unassigned",
            budget: formData.budget,
            deadline: formData.deadline,
            description: formData.description,
            skills: formData.skills || formData.requiredskills || ""
        };

        if (isNew) {
            await addAdminProject(payload);
        } else {
            await updateAdminProject(id, payload);
        }

        setSavedSuccess(true);
        setTimeout(() => {
            navigate("/admin/projects");
        }, 800);
    };

    return (
        <main className="main-content admin-main-content">
            {/* PAGE HEADER */}
            <div className="page-header" style={{ marginBottom: "24px" }}>
                <div className="page-title">
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "6px" }}>
                        <Link to="/admin/projects" className="admin-back-btn">
                            <i className="fa-solid fa-arrow-left"></i> Back to Projects
                        </Link>
                    </div>
                    <h1>{isNew ? "Post New Platform Project" : `Edit Project: ${formData.title || "Project"}`}</h1>
                    <p>Modify contract specifications, assignment, budget allocations, and milestone deadlines.</p>
                </div>
            </div>

            {savedSuccess && (
                <div className="admin-toast" style={{ position: "relative", top: 0, right: 0, marginBottom: "20px" }}>
                    <i className="fa-solid fa-circle-check"></i>
                    <span>Project details updated successfully! Redirecting...</span>
                </div>
            )}

            {/* FORM CONTAINER */}
            <div className="admin-form-container">
                <form onSubmit={handleSubmit} className="admin-form-card">
                    {/* SECTION 1: PROJECT OVERVIEW */}
                    <div className="form-section-title">
                        <i className="fa-solid fa-folder-open"></i>
                        <span>Project Overview &amp; Classification</span>
                    </div>

                    <div className="form-group">
                        <label htmlFor="project-title">Project Title</label>
                        <div className="input-box">
                            <span className="input-icon">
                                <i className="fa-solid fa-heading"></i>
                            </span>
                            <input
                                type="text"
                                id="project-title"
                                name="title"
                                value={formData.title}
                                onChange={handleChange}
                                placeholder="e.g. E-commerce Website Development"
                                required
                            />
                        </div>
                    </div>

                    {/* CATEGORY */}
                    <div className="form-group">
                        <label htmlFor="project-category">Project Category</label>
                        <div className="input-box">
                            <span className="input-icon">
                                <i className="fa-solid fa-layer-group"></i>
                            </span>
                            <select
                                id="project-category"
                                name="projecttype"
                                value={formData.projecttype}
                                onChange={handleChange}
                                className="admin-select"
                                required
                            >
                                <option value="Website Development">Website Development</option>
                                <option value="API Development">API Development</option>
                                <option value="UI/UX Design">UI/UX Design</option>
                                <option value="AI & Machine Learning">AI & Machine Learning</option>
                                <option value="Backend Development">Backend Development</option>
                                <option value="Graphic Design">Graphic Design</option>
                                <option value="Mobile App Development">Mobile App Development</option>
                            </select>
                        </div>
                    </div>

                    {/* SECTION 2: PARTICIPANTS & BUDGET */}
                    <div className="form-section-title" style={{ marginTop: "24px" }}>
                        <i className="fa-solid fa-users"></i>
                        <span>Client, Freelancer &amp; Financials</span>
                    </div>

                    <div className="two-column">
                        {/* CLIENT NAME */}
                        <div className="form-group">
                            <label htmlFor="project-clientName">Client Name / Business</label>
                            <div className="input-box">
                                <span className="input-icon">
                                    <i className="fa-solid fa-user-tie"></i>
                                </span>
                                <input
                                    type="text"
                                    id="project-clientName"
                                    name="client"
                                    value={formData.client}
                                    onChange={handleChange}
                                    placeholder="e.g. Vishwam Bhatt (TechStore India)"
                                    required
                                />
                            </div>
                        </div>

                        {/* CLIENT EMAIL */}
                        {/* <div className="form-group">
                            <label htmlFor="project-clientEmail">Client Email</label>
                            <div className="input-box">
                                <span className="input-icon">
                                    <i className="fa-regular fa-envelope"></i>
                                </span>
                                <input
                                    type="email"
                                    id="project-clientEmail"
                                    name="clientemail"
                                    value={formData.clientemail}
                                    onChange={handleChange}
                                    placeholder="client@techstore.in"
                                />
                            </div>
                        </div> */}
                    </div>

                    <div className="two-column">
                        {/* ASSIGNED FREELANCER */}
                        <div className="form-group">
                            <label htmlFor="project-freelancerName">Assigned Freelancer</label>
                            <div className="input-box">
                                <span className="input-icon">
                                    <i className="fa-solid fa-laptop-code"></i>
                                </span>
                                <input
                                    type="text"
                                    id="project-freelancerName"
                                    name="freelancername"
                                    value={formData.freelancername}
                                    onChange={handleChange}
                                    placeholder="e.g. Ayush Yadav or Unassigned"
                                    required
                                />
                            </div>
                        </div>

                        {/* BUDGET */}
                        <div className="form-group">
                            <label htmlFor="project-budget">Project Budget (₹)</label>
                            <div className="input-box">
                                <span className="input-icon">
                                    <i className="fa-solid fa-indian-rupee-sign"></i>
                                </span>
                                <input
                                    type="text"
                                    id="project-budget"
                                    name="budget"
                                    value={formData.budget}
                                    onChange={handleChange}
                                    placeholder="e.g. ₹45,000"
                                    required
                                />
                            </div>
                        </div>
                    </div>

                    <div className="two-column">
                        {/* DEADLINE */}
                        <div className="form-group">
                            <label htmlFor="project-deadline">Project Deadline</label>
                            <div className="input-box">
                                <span className="input-icon">
                                    <i className="fa-regular fa-calendar"></i>
                                </span>
                                <input
                                    type="text"
                                    id="project-deadline"
                                    name="deadline"
                                    value={formData.deadline}
                                    onChange={handleChange}
                                    placeholder="e.g. Apr 15, 2026"
                                    required
                                />
                            </div>
                        </div>

                        {/* SKILLS */}
                        <div className="form-group">
                            <label htmlFor="project-skills">Required Skills</label>
                            <div className="input-box">
                                <span className="input-icon">
                                    <i className="fa-solid fa-tags"></i>
                                </span>
                                <input
                                    type="text"
                                    id="project-skills"
                                    name="skills"
                                    value={formData.skills}
                                    onChange={handleChange}
                                    placeholder="React, Node.js, MongoDB"
                                />
                            </div>
                        </div>
                    </div>



                    {/* companyname */}
                    
                            <div className="form-group">
                            <label htmlFor="project-clientEmail">data require </label>
                            <div className="input-box">
                                <span className="input-icon">
                                    <i className="fa-regular fa-envelope"></i>
                                </span>
                                <input
                                    type="text"
                                    id="data-req"
                                    name="dataRequest"
                                    value={formData.dataRequest}
                                    onChange={handleChange}
                                    placeholder="ttttt"
                                />
                            </div>
                        </div>
                            <div className="form-group">
                            <label htmlFor="project-clientEmail">objective </label>
                            <div className="input-box">
                                <span className="input-icon">
                                    <i className="fa-regular fa-envelope"></i>
                                </span>
                                <input
                                    type="text"
                                    id="data-req"
                                    name="projectobjective"
                                    value={formData.projectobjective}
                                    onChange={handleChange}
                                    placeholder="ttttt"
                                />
                            </div>
                        </div>



                    {/* DESCRIPTION */}
                    <div className="form-group">
                        <label htmlFor="project-description">Project Deliverables &amp; Description</label>
                        <textarea
                            id="project-description"
                            name="description"
                            rows="4"
                            className="admin-textarea"
                            value={formData.description}
                            onChange={handleChange}
                            placeholder="Provide details about project scope and milestones..."
                        ></textarea>
                    </div>

                    {/* ACTION BUTTONS */}
                    <div className="admin-form-actions">
                        <button
                            type="button"
                            className="admin-secondary-btn"
                            onClick={() => navigate("/admin/projects")}
                        >
                            Cancel
                        </button>
                        <button type="submit" className="admin-primary-btn">
                            <i className="fa-solid fa-floppy-disk"></i> {isNew ? "Publish Project" : "Update Project"}
                        </button>
                    </div>
                </form>
            </div>
        </main>
    );
}
