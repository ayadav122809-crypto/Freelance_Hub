import { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { userContext } from "../context/UserContext";



import { BACKEND_URL } from "../config/api";
import LoadingScreen from "../components/LoadingScreen";
export default function PostProjects() {
    const navigate = useNavigate();

    const { user, fetchProjects, setProjectdata } = useContext(userContext);
    
    const [formData, setFormData] = useState({
        name: "",
        category: "",
        description: "",
        budget: "",
        deadline: ""
    });

    const [skills, setSkills] = useState("");
    const [objectives, setObjectives] = useState("");

    const [error, setError] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [file, setFile] = useState(null);
    useEffect(() => {
        if (error) {
            setErrorMsg('Some input fields are empty');
        }
    }, [error])

    const handleChange = (e) => {
        const { name, value } = e.target;
        setErrorMsg('');
        setFormData((prev) => ({
            ...prev,
            [name]: value
        }));
    }

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (
            !formData?.name?.trim() ||
            !formData?.category ||
            !formData?.description?.trim() ||
            !skills.trim() ||
            !objectives.trim() ||
            !formData?.budget ||
            !formData?.deadline
        ) {
            setErrorMsg("Please fill in all required fields marked with *");
            return;
        }

        if (!user?._id) {
            setErrorMsg("You must be logged in as a client to post a project.");
            return;
        }

        const skArray = skills.split(",").map(item => item.trim()).filter(Boolean);
        const obArray = objectives.split(",").map(item => item.trim()).filter(Boolean);

        const projectData = new FormData();
        projectData.append("name", formData.name.trim());
        projectData.append("category", formData.category);
        projectData.append("description", formData.description.trim());
        projectData.append("skills", JSON.stringify(skArray));
        projectData.append("objectives", JSON.stringify(obArray));
        projectData.append("budget", formData.budget);
        projectData.append("deadline", formData.deadline);
        projectData.append("client", user._id);
        if (file) {
            projectData.append("file", file);
        }

        setIsSubmitting(true);
        setErrorMsg("");

        try {
            const res = await fetch(`${BACKEND_URL}/upload/project`, {
                method: "POST",
                body: projectData
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data.message || "Failed to post project");
            }
            if (data?.pj?._id && setProjectdata) {
                setProjectdata((prev) => {
                    const list = Array.isArray(prev) ? prev : [];
                    if (list.some((p) => String(p._id) === String(data.pj._id))) return list;
                    return [data.pj, ...list];
                });
            }
            if (fetchProjects) {
                await fetchProjects();
            }
            navigate("/app/clientdashboard");
        } catch (err) {
            console.error("Project posting error:", err);
            setErrorMsg(err.message || "Error posting project. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    //     const handleSubmit = async (e) => {
    //     e.preventDefault();

    //     if (
    //         !formData?.name ||
    //         !formData?.category ||
    //         !formData?.description ||
    //         !skills ||
    //         !objectives ||
    //         !formData?.budget ||
    //         !formData?.deadline
    //     ) {
    //         setErrorMsg("Some input fields are empty");
    //         return;
    //     }

    //     let skArray = skills.split(",").map(item => item.trim());
    //     let obArray = objectives.split(",").map(item => item.trim());

    //     console.log("formdata", formData);

    //     // FormData
    //     const projectData = new FormData();

    //     projectData.append("name", formData?.name);
    //     projectData.append("category", formData?.category);
    //     projectData.append("description", formData?.description);

    //     projectData.append("skills", JSON.stringify(skArray));
    //     projectData.append("objectives", JSON.stringify(obArray));

    //     projectData.append("budget", formData?.budget);
    //     projectData.append("deadline", formData?.deadline);
    //     projectData.append("client", user?._id || client);

    //     // Append project files
    //     profile.forEach((file) => {
    //         projectData.append("file", file);
    //     });

    //     console.log("Project data New Formdata---");

    //     for (let item of projectData.entries()) {
    //         console.log(item[0], item[1]);
    //     }

    //     try {
    //         const res = await fetch("http://localhost:4000/upload/project", {
    //             method: "POST",
    //             body: projectData
    //         });

    //         if (!res.ok) {
    //             throw Error("Failed to post project");
    //         }

    //         const data = await res.json();

    //         console.log("Project Response:", data);

    //         navigate("/app/clientdashboard");

    //     } catch (err) {
    //         console.log(err);
    //     }
    // };

    //     const handleSubmit = async (e) => {

    //         setFormData((prev) => ({
    //             ...prev,
    //             client: client

    //         }));



    //         if (formData.length === 0 || skills.length === 0) {
    //             setError(true);

    //             return;
    //         }

    //         let skArray = skills.split(",")
    //         console.log(skArray)
    //         // console.log(skArray[0]); // 1st skill
    //         // console.log(skArray[1]); // 2nd skill
    //         // console.log(skArray[2]); // 3rd skill
    //         // console.log(skArray[3]); // 4th skill


    //           let obArray = objectives.split(",")
    //         console.log(obArray)

    //         // console.log(formData);



    //         try{
    //         const res = await fetch("http://localhost:4000/upload/project", {
    //             method: "POST",
    //             headers: { "content-type": "application/json" },
    //             body: JSON.stringify(
    //                 // formData
    //                 {
    //                     name: formData?.name,
    //                     category: formData?.category,
    //                     description: formData?.description,
    //                     // skills: formData?.skills,
    //                     skills: skArray,
    //                     objectives:obArray,
    //                     budget: formData?.budget,
    //                     deadline: formData?.deadline,
    //                     // file: formData?.file,
    //                     file: "testing",
    //                     client: user._id,



    //                     //     //     // name: "freelance Hub",
    //                     //     //     // category: "fullstack",
    //                     //     //     // description: "this is testing static data",
    //                     //     //     // skills: ["reactjs", "nodejs", "express"],
    //                     //     //     // budget: 12360,
    //                     //     //     // deadline: Date.now(),
    //                     //     //     // file: "file.pdf",
    //                     //     //     // client: client,
    //                 })
    //         })

    //         console.log(res);
    //         if(!res.ok){
    //             throw Error("Failed to post project")
    //         }

    //         const data = await res.json();
    //         console.log(data);

    //          navigate("/app/clientdashboard");
    //     } 
    //     catch (error) {
    //       console.error("Error posting project:", error);
    //     }
    //   };

    // console.log(res.json());



    return (
        <div className="dashboard">
            {isSubmitting && (
                <LoadingScreen
                    variant="overlay"
                    title="Publishing Project..."
                    subtitle="Posting your requirements and notifying freelancers"
                />
            )}


            {/* <!-- =====================================================
          SIDEBAR
    ====================================================== --> */}




            {/* <!-- =====================================================
         MAIN CONTENT
    ====================================================== --> */}

            <main className="main-content">


                {/* <!-- PAGE HEADER --> */}

                <header className="page-header">


                    <div className="header-left">


                        {/* <a href="client-dashboard.html" className="back-link">

                        <i className="fa-solid fa-arrow-left"></i>

                        Back to Dashboard

                    </a>  */}


                        <h1>Post a New Project</h1>


                        <p>
                            Tell freelancers what you need and find the right
                            person for your project.
                        </p>


                    </div>


                </header>



                {/* <!-- =================================================
             FORM
        ================================================== --> */}

                <form className="project-form" >


                    {/* <!-- =================================================
                 BASIC INFORMATION
            ================================================== --> */}

                    <section className="form-card">


                        <div className="form-card-header">

                            <div className="section-icon">

                                <i className="fa-solid fa-file-lines"></i>

                            </div>


                            <div>

                                <h2>Project Information</h2>

                                <p>
                                    Start with the basic details of your project.
                                </p>

                            </div>

                        </div>



                        <div className="form-body">


                            {/* <!-- PROJECT TITLE --> */}

                            <div className="form-group full-width">

                                <label htmlFor="project-title">

                                    Project Title

                                    <span>*</span>

                                </label>


                                <input type="text"
                                    id="project-title"
                                    name="name"
                                    value={formData?.name}
                                    onChange={handleChange}
                                    placeholder="e.g. E-commerce Website Development" />


                                <small>
                                    Use a clear title that describes what you need.
                                </small>

                            </div>



                            {/* <!-- CATEGORY --> */}

                            <div className="form-group">

                                <label htmlFor="category">

                                    Project Category

                                    <span>*</span>

                                </label>


                                <div className="select-wrapper">

                                    <select id="category"
                                        name="category"
                                        value={formData?.category}
                                        onChange={handleChange}>

                                        <option value="">
                                            Select a category
                                        </option>

                                        <option>
                                            Web Development
                                        </option>

                                        <option>
                                            UI/UX Design
                                        </option>

                                        <option>
                                            Mobile App Development
                                        </option>

                                        <option>
                                            API Development
                                        </option>

                                        <option>
                                            Graphic Design
                                        </option>

                                        <option>
                                            Digital Marketing
                                        </option>

                                        <option>
                                            Content Writing
                                        </option>

                                    </select>


                                    <i className="fa-solid fa-chevron-down"></i>

                                </div>

                            </div>



                            {/* <!-- EXPERIENCE --> */}

                            {/* <div className="form-group">

                                <label for="experience">

                                    Experience Level

                                    <span>*</span>

                                </label>


                                <div className="select-wrapper">

                                    <select id="experience" name="experience">

                                        <option value="">
                                            Select experience level
                                        </option>

                                        <option>
                                            Beginner
                                        </option>

                                        <option>
                                            Intermediate
                                        </option>

                                        <option>
                                            Expert
                                        </option>

                                    </select>


                                    <i className="fa-solid fa-chevron-down"></i>

                                </div>

                            </div> */}



                            {/* <!-- DESCRIPTION --> */}

                            <div className="form-group full-width">

                                <label htmlFor="description">

                                    Project Description

                                    <span>*</span>

                                </label>


                                <textarea id="description"
                                    name="description"
                                    value={formData?.description}
                                    onChange={handleChange}
                                    rows="7"
                                    placeholder="Describe your project, requirements, goals and what you expect from the freelancer..."></textarea>


                                <small>
                                    Include important requirements, features and
                                    expected deliverables.
                                </small>

                            </div>



                            {/* <!-- SKILLS --> */}

                            <div className="form-group full-width">

                                <label htmlFor="skills">

                                    Skills Required

                                    <span>*</span>

                                </label>


                                {/* <input type="text"
                                    id="skills"
                                    name="skills"
                                    value={formData?.skills}
                                    onChange={(e) => {
                                        setSkills(e.target.value)
                                    }}
                                    placeholder="e.g. React.js, Node.js, MongoDB, JavaScript" /> */}

                                <input type="text"
                                    id="skills"
                                    name="skills"
                                    value={skills}
                                    onChange={(e) => setSkills(e.target.value)}
                                    placeholder="e.g. React.js, Node.js, MongoDB, JavaScript" />


                                <small>
                                    Separate multiple skills with commas.
                                </small>

                            </div>

                            <div className="form-group full-width">

                                <label htmlFor="skills">

                                    Project Objectives

                                    <span>*</span>

                                </label>


                                {/* <input type="text"
                                    id="skills"
                                    name="skills"
                                    value={formData?.objectives}
                                    onChange={(e) => {
                                        setObjectives(e.target.value)
                                    }}
                                    placeholder="e.g. Build a modern and user-friendly e-commerce website , 
Implement product, category and inventory management." /> */}


                                <input type="text"
                                    id="objectives"
                                    name="objectives"
                                    value={objectives}
                                    onChange={(e) => setObjectives(e.target.value)}
                                    placeholder="e.g. Build a modern and user-friendly e-commerce website" />


                                <small>
                                    Separate multiple objectives with commas.
                                </small>

                            </div>


                        </div>


                    </section>



                    {/* <!-- =================================================
                 BUDGET & TIMELINE
            ================================================== --> */}

                    <section className="form-card">


                        <div className="form-card-header">

                            <div className="section-icon green">

                                <i className="fa-solid fa-indian-rupee-sign"></i>

                            </div>


                            <div>

                                <h2>Budget & Timeline</h2>

                                <p>
                                    Set your budget and expected completion date.
                                </p>

                            </div>

                        </div>



                        <div className="form-body">


                            {/* <!-- PROJECT TYPE --> */}

                            <div className="form-group">

                                <label>

                                    Project Type

                                    <span>*</span>

                                </label>


                                <div className="fixed-budget-option">

                                    <div className="fixed-budget-icon">

                                        <i className="fa-solid fa-indian-rupee-sign"></i>

                                    </div>


                                    <div>

                                        <strong>Fixed Budget</strong>

                                        <small>
                                            Pay a fixed amount for the completed project.
                                        </small>

                                    </div>

                                </div>

                            </div>



                            {/* <!-- BUDGET --> */}

                            <div className="form-group">

                                <label htmlFor="budget">

                                    Budget

                                    <span>*</span>

                                </label>


                                <div className="input-with-icon">

                                    <span>₹</span>

                                    <input type="number" id="budget"
                                        name="budget"
                                        value={formData?.budget}
                                        onChange={handleChange}
                                        placeholder="45000" />

                                </div>


                                <small>
                                    Enter the approximate amount you are willing to spend.
                                </small>

                            </div>



                            {/* <!-- DEADLINE --> */}

                            <div className="form-group">

                                <label htmlFor="deadline">

                                    Deadline

                                    <span>*</span>

                                </label>


                                <div className="input-with-icon calendar-input">

                                    <input
                                        type="date"
                                        id="deadline"
                                        name="deadline"
                                        value={formData?.deadline}
                                        onChange={handleChange}


                                    />



                                    <i className="fa-regular fa-calendar"></i>

                                </div>

                            </div>



                            {/* <!-- HOURS --> */}

                            {/* <div className="form-group">

                                <label for="hours">

                                    Expected Hours

                                    <span className="optional">
                                        Optional
                                    </span>

                                </label>


                                <input type="number" id="hours" name="hours" placeholder="e.g. 80" />


                                <small>
                                    Useful when hiring on an hourly basis.
                                </small>

                            </div>
 */}

                        </div>


                    </section>



                    {/* <!-- =================================================
                 ATTACHMENTS
            ================================================== --> */}

                    <section className="form-card">


                        <div className="form-card-header">

                            <div className="section-icon purple">

                                <i className="fa-solid fa-paperclip"></i>

                            </div>


                            <div>

                                <h2>Project Files</h2>

                                <p>
                                    Add files that can help freelancers understand
                                    your requirements.
                                </p>

                            </div>

                        </div>



                        <div className="form-body">


                            <div className="upload-area">


                                <i className="fa-solid fa-cloud-arrow-up"></i>


                                <h3>
                                    Upload project files
                                </h3>


                                <p>
                                    Add designs, documents, references or other
                                    useful project files.
                                </p>


                                <label htmlFor="project-file" className="upload-btn">

                                    <i className="fa-solid fa-upload"></i>

                                    Choose Files

                                </label>


                                {/* <input type="file" id="project-file"
                                    name="file"
                                    value={formData?.file}
                                    onChange={handleChange} multiple /> */}

                                {/* <input type="file"
                                    id="project-file"
                                    name="file"
                                    onChange={(e) => setProfile(Array.from(e.target.files))}
                                    multiple /> */}

                                <input
                                    type="file"
                                    id="project-file"
                                    name="file"
                                    onChange={(e) => {
                                        if (e.target.files && e.target.files[0]) {
                                            setFile(e.target.files[0]);
                                        }
                                    }}
                                />

                                {file && (
                                    <p style={{ marginTop: "8px", fontSize: "13px", color: "#16a34a", fontWeight: "600" }}>
                                        <i className="fa-solid fa-file-circle-check"></i> Selected: {file.name}
                                    </p>
                                )}


                                <small>
                                    Supported files: PDF, DOC, DOCX, JPG, PNG, ZIP
                                </small>


                            </div>


                        </div>


                    </section>


                    {errorMsg && <span style={{ color: "red", display: "block", marginBottom: "12px", fontWeight: "500" }}>{errorMsg}</span>}
                    {/* <!-- =================================================
                 FORM ACTIONS
            ================================================== --> */}

                    <div className="form-actions">


                        <button type="button" className="cancel-btn" onClick={() => navigate("/app/clientdashboard")}>

                            Cancel

                        </button>


                        <button type="submit" disabled={isSubmitting} className="submit-btn" onClick={handleSubmit}>

                            <i className={isSubmitting ? "fa-solid fa-spinner fa-spin" : "fa-solid fa-paper-plane"}></i>

                            {isSubmitting ? "Posting..." : "Post Project"}

                        </button>


                    </div>


                </form>


            </main>


        </div>

    )
}