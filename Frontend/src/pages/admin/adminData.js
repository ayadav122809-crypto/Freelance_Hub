import { BACKEND_URL, getAdminToken, getAuthHeaders } from "../../config/api";
// Pure Frontend In-Memory & LocalStorage Data Store
// Aligned directly with existing Freelancer and Client profiles and projects

const INITIAL_USERS = [
    {
        id: 1,
        name: "Ayush Yadav",
        email: "ayushyadav@freelancehub.com",
        role: "Freelancer",
        title: "Full Stack Developer",
        status: "Active",
        joinDate: "Jan 15, 2026",
        projectsCount: 6,
        phone: "+91 98765 43210",
        location: "Gujarat, India",
        skills: "React, Node.js, JavaScript, MERN Stack",
        bio: "Full Stack Developer specializing in modern web applications, MERN stack development and scalable digital solutions."
    },
    {
        id: 2,
        name: "Vishwam Bhatt",
        email: "vishwam.bhatt@techstore.in",
        role: "Client",
        title: "Founder, TechStore India",
        status: "Active",
        joinDate: "Feb 02, 2026",
        projectsCount: 4,
        phone: "+91 91234 56789",
        location: "Gujarat, India",
        skills: "Project Management, E-Commerce, Retail Tech",
        bio: "Founder & Product Lead at TechStore India. Hiring top-tier dev talent for high-scale digital commerce."
    },
    {
        id: 3,
        name: "Creative Minds Inc.",
        email: "contact@creativeminds.io",
        role: "Client",
        title: "Design & Media Agency",
        status: "Active",
        joinDate: "Jan 20, 2026",
        projectsCount: 5,
        phone: "+91 98220 11223",
        location: "Mumbai, India",
        skills: "Branding, Marketing, Product Direction",
        bio: "Creative studio building brand identities and interactive portfolio experiences."
    },
    {
        id: 4,
        name: "Global Logistics",
        email: "operations@globallogistics.com",
        role: "Client",
        title: "Supply Chain & Freight",
        status: "Active",
        joinDate: "Feb 18, 2026",
        projectsCount: 3,
        phone: "+91 98331 44556",
        location: "Delhi, India",
        skills: "Enterprise Logistics, API Integrations, Fleet Tech",
        bio: "Logistics provider scaling internal order routing and external tracking APIs."
    },
    {
        id: 5,
        name: "Priya Sharma",
        email: "priya.uiux@creative.co",
        role: "Freelancer",
        title: "UI/UX & Product Designer",
        status: "Active",
        joinDate: "Feb 10, 2026",
        projectsCount: 8,
        phone: "+91 99887 76655",
        location: "Delhi, India",
        skills: "Figma, Adobe XD, UI/UX, Design Systems",
        bio: "Award-winning Product Designer crafting intuitive digital and mobile interfaces."
    },
    {
        id: 6,
        name: "Rahul Verma",
        email: "rahul.verma@finedgelabs.com",
        role: "Client",
        title: "VP Engineering, FinEdge Labs",
        status: "Pending",
        joinDate: "Mar 01, 2026",
        projectsCount: 1,
        phone: "+91 98112 23344",
        location: "Hyderabad, India",
        skills: "FinTech, Security, Banking APIs",
        bio: "Building next-generation financial services and mobile micro-investing experiences."
    },
    {
        id: 7,
        name: "Sneha Patel",
        email: "sneha.ai@neuralhub.org",
        role: "Freelancer",
        title: "AI & ML Specialist",
        status: "Active",
        joinDate: "Mar 12, 2026",
        projectsCount: 4,
        phone: "+91 97334 55667",
        location: "Pune, India",
        skills: "Python, PyTorch, LangChain, OpenAI APIs",
        bio: "AI Engineer building intelligent support agents, chatbots, and NLP workflows."
    }
];

const INITIAL_PROJECTS = [
    {
        id: 1,
        title: "E-commerce Website Development",
        category: "Website Development",
        clientName: "Vishwam Bhatt (TechStore India)",
        clientEmail: "vishwam.bhatt@techstore.in",
        freelancerName: "Ayush Yadav",
        budget: "₹45,000",
        rawBudget: 45000,
        status: "In Progress",
        postedDate: "Mar 05, 2026",
        deadline: "Apr 15, 2026",
        description: "Build a modern responsive React storefront with dynamic cart, checkout, and Stripe integration.",
        skills: "React, Node.js, Stripe, MongoDB"
    },
    {
        id: 2,
        title: "Portfolio Website Design",
        category: "Website Development",
        clientName: "Creative Minds Inc.",
        clientEmail: "contact@creativeminds.io",
        freelancerName: "Ayush Yadav",
        budget: "₹15,000",
        rawBudget: 15000,
        status: "In Progress",
        postedDate: "Mar 08, 2026",
        deadline: "Mar 25, 2026",
        description: "Create an interactive creative portfolio with sleek micro-animations and responsive gallery.",
        skills: "React, CSS Animations, Responsive Design"
    },
    {
        id: 3,
        title: "API Integration & Bug Fixing",
        category: "API Development",
        clientName: "Global Logistics",
        clientEmail: "operations@globallogistics.com",
        freelancerName: "Ayush Yadav",
        budget: "₹18,000",
        rawBudget: 18000,
        status: "In Progress",
        postedDate: "Mar 10, 2026",
        deadline: "Mar 30, 2026",
        description: "Resolve REST webhook timeouts and optimize shipment tracking database queries.",
        skills: "Node.js, Express, MongoDB, REST APIs"
    },
    {
        id: 4,
        title: "FinTech Mobile App UI/UX Redesign",
        category: "UI/UX Design",
        clientName: "Rahul Verma (FinEdge Labs)",
        clientEmail: "rahul.verma@finedgelabs.com",
        freelancerName: "Priya Sharma",
        budget: "₹32,000",
        rawBudget: 32000,
        status: "In Progress",
        postedDate: "Feb 28, 2026",
        deadline: "Apr 02, 2026",
        description: "Complete redesign of 25+ screens for next-generation consumer mobile banking application.",
        skills: "Figma, Design Systems, Mobile UI, Prototyping"
    },
    {
        id: 5,
        title: "AI Customer Support Chatbot",
        category: "AI & Machine Learning",
        clientName: "Vishwam Bhatt (TechStore India)",
        clientEmail: "support@techstore.in",
        freelancerName: "Sneha Patel",
        budget: "₹55,000",
        rawBudget: 55000,
        status: "Open",
        postedDate: "Mar 14, 2026",
        deadline: "May 01, 2026",
        description: "RAG-powered conversational assistant to handle order queries, refunds, and product recommendations.",
        skills: "Python, OpenAI API, LangChain, Vector DB"
    },
    {
        id: 6,
        title: "Brand Identity & Guidelines",
        category: "Graphic Design",
        clientName: "Creative Minds Inc.",
        clientEmail: "contact@creativeminds.io",
        freelancerName: "Priya Sharma",
        budget: "₹22,000",
        rawBudget: 22000,
        status: "Completed",
        postedDate: "Jan 10, 2026",
        deadline: "Feb 15, 2026",
        description: "Complete visual brand language including typography, color system, logos, and vector assets.",
        skills: "Branding, Illustrator, Photoshop, Typography"
    }
];

export const mapDbUserToAdmin = (u) => {
    const roleCapitalized = u.role
        ? u.role.charAt(0).toUpperCase() + u.role.slice(1).toLowerCase()
        : "Freelancer";

    const statusVal = u.status
        ? u.status.charAt(0).toUpperCase() + u.status.slice(1).toLowerCase()
        : "Active";

    return {
        id: u._id || u.id,
        _id: u._id || u.id,
        name: u.username || u.name || "User",
        email: u.email || "",
        role: roleCapitalized,
        title: u.domain || (roleCapitalized === "Client" ? "Client Account" : "Freelancer"),
        status: statusVal,
        joinDate: u.createdAt
            ? new Date(u.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
            : "Recently",
        projectsCount: Array.isArray(u.project) ? u.project.length : 0,
        phone: u.phone || "+91 98765 43210",
        location: u.location || "India",
        skills: Array.isArray(u.skills) ? u.skills.join(", ") : (u.skills || ""),
        bio: u.description || u.bio || ""
    };
};

export const mapDbProjectToAdmin = (p) => {
    const clientName = p.client?.username || p.clientName || "Direct Client";
    const clientEmail = p.client?.email || p.clientEmail || "";
    const freelancerName = p.assignedFreelancer?.username || p.freelancerName || "Unassigned";
    const budgetNum = typeof p.budget === "number" ? p.budget : (Number(p.budget) || 0);

    return {
        id: p._id || p.id,
        _id: p._id || p.id,
        title: p.name || p.title || "Untitled Project",
        category: p.category || "General",
        clientName: clientName,
        clientEmail: clientEmail,
        freelancerName: freelancerName,
        budget: "₹" + budgetNum.toLocaleString("en-IN"),
        rawBudget: budgetNum,
        status: p.status || "Open",
        postedDate: p.createdAt
            ? new Date(p.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
            : "Recently",
        deadline: p.deadline
            ? new Date(p.deadline).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
            : "Open",
        description: p.description || "",
        skills: Array.isArray(p.skills) ? p.skills.join(", ") : (p.skills || "")
    };
};

export const fetchAdminUsers = async () => {
    if (!getAdminToken()) return [];
    try {
        const res = await fetch(`${BACKEND_URL}/freelancehub/admin/users`, {
            headers: getAuthHeaders({}, true)
        });
        if (res.status === 401 || res.status === 403) {
            return [];
        }
        if (res.ok) {
            const dbUsers = await res.json();
            if (Array.isArray(dbUsers)) {
                const mapped = dbUsers.map(mapDbUserToAdmin);
                localStorage.setItem("fh_admin_users", JSON.stringify(mapped));
                return mapped;
            }
        }
    } catch (err) {
        console.error("Error fetching real admin users:", err);
    }
    return getAdminUsers();
};

export const getAdminUsers = () => {
    try {
        const stored = localStorage.getItem("fh_admin_users");
        if (stored) {
            const parsed = JSON.parse(stored);
            if (Array.isArray(parsed) && parsed.length > 0) {
                const isDummy = parsed.some((u) => u.email === "ayushyadav@freelancehub.com");
                if (!isDummy) {
                    return parsed.map((u) => ({
                        ...u,
                        role: u.role || "Freelancer",
                        status: u.status || "Active",
                        name: u.name || "User"
                    }));
                }
            }
        }
    } catch (e) {
        console.error(e);
    }
    return [];
};

export const saveAdminUsers = (users) => {
    try {
        const sanitized = Array.isArray(users)
            ? users.map((u) => ({
                  ...u,
                  role: u.role || "Freelancer",
                  status: u.status || "Active",
                  name: u.name || "User"
              }))
            : [];
        localStorage.setItem("fh_admin_users", JSON.stringify(sanitized));
    } catch (e) {
        console.error(e);
    }
};

export const addAdminUser = async (userData) => {
    const userToSave = {
        ...userData,
        role: userData.role || "Freelancer",
        status: userData.status || "Active"
    };

    try {
        const res = await fetch(`${BACKEND_URL}/freelancehub/admin/users`, {
            method: "POST",
            headers: getAuthHeaders({ "Content-Type": "application/json" }, true),
            body: JSON.stringify(userToSave)
        });
        if (res.ok) {
            const data = await res.json();
            const created = data.user ? mapDbUserToAdmin(data.user) : null;
            if (created) {
                const current = getAdminUsers();
                const updated = [created, ...current.filter((u) => u.id !== created.id)];
                saveAdminUsers(updated);
                return updated;
            }
        }
    } catch (err) {
        console.error("Error creating user on backend:", err);
    }
    const current = getAdminUsers();
    const newUser = {
        ...userToSave,
        id: Date.now(),
        joinDate: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
        projectsCount: Number(userData.projectsCount) || 0
    };
    const updated = [newUser, ...current];
    saveAdminUsers(updated);
    return updated;
};

export const deleteAdminUser = async (id) => {
    // Attempt deleting from real MongoDB backend
    try {
        const res = await fetch(`${BACKEND_URL}/freelancehub/admin/users/${id}`, {
            method: "DELETE",
            headers: getAuthHeaders({}, true)
        });
        if (res.status === 401 || res.status === 403) {
            return [];
        }
    } catch (err) {
        console.error("Error deleting user from backend:", err);
    }

    const users = getAdminUsers();
    const updated = users.filter((u) => String(u.id) !== String(id) && String(u._id) !== String(id));
    saveAdminUsers(updated);
    return updated;
};

export const updateAdminUser = async (id, updatedUser) => {
    try {
        await fetch(`${BACKEND_URL}/freelancehub/admin/users/${id}`, {
            method: "PUT",
            headers: getAuthHeaders({ "Content-Type": "application/json" }, true),
            body: JSON.stringify(updatedUser)
        });
    } catch (err) {
        console.error("Error updating user on backend:", err);
    }

    const users = getAdminUsers();
    const updated = users.map((u) =>
        (String(u.id) === String(id) || String(u._id) === String(id)) ? { ...u, ...updatedUser } : u
    );
    saveAdminUsers(updated);
    return updated;
};

export const fetchAdminProjects = async () => {
    if (!getAdminToken()) return [];
    try {
        const res = await fetch(`${BACKEND_URL}/freelancehub/admin/projects`, {
            headers: getAuthHeaders({}, true)
        });
        if (res.status === 401 || res.status === 403) {
            return [];
        }
        if (res.ok) {
            const dbProjects = await res.json();
            if (Array.isArray(dbProjects)) {
                const mapped = dbProjects.map(mapDbProjectToAdmin);
                localStorage.setItem("fh_admin_projects", JSON.stringify(mapped));
                return mapped;
            }
        }
    } catch (err) {
        console.error("Error fetching real admin projects:", err);
    }
    return getAdminProjects();
};

export const getAdminProjects = () => {
    try {
        const stored = localStorage.getItem("fh_admin_projects");
        if (stored) {
            const parsed = JSON.parse(stored);
            if (Array.isArray(parsed) && parsed.length > 0) {
                const isDummy = parsed.some((p) => p.clientEmail === "vishwam.bhatt@techstore.in");
                if (!isDummy) {
                    return parsed.map((p) => ({
                        ...p,
                        status: p.status || "Open",
                        clientName: p.clientName || "Direct Client",
                        freelancerName: p.freelancerName || "Unassigned",
                        title: p.title || p.name || "Untitled Project"
                    }));
                }
            }
        }
    } catch (e) {
        console.error(e);
    }
    return [];
};

export const saveAdminProjects = (projects) => {
    try {
        const sanitized = Array.isArray(projects)
            ? projects.map((p) => ({
                  ...p,
                  status: p.status || "Open",
                  clientName: p.clientName || "Direct Client",
                  freelancerName: p.freelancerName || "Unassigned",
                  title: p.title || p.name || "Untitled Project"
              }))
            : [];
        localStorage.setItem("fh_admin_projects", JSON.stringify(sanitized));
    } catch (e) {
        console.error(e);
    }
};

export const addAdminProject = async (projectData) => {
    const projToSave = {
        ...projectData,
        status: projectData.status || "Open",
        clientName: projectData.clientName || "Direct Client",
        freelancerName: projectData.freelancerName || "Unassigned"
    };

    try {
        const res = await fetch(`${BACKEND_URL}/freelancehub/admin/projects`, {
            method: "POST",
            headers: getAuthHeaders({ "Content-Type": "application/json" }, true),
            body: JSON.stringify(projToSave)
        });
        if (res.ok) {
            const data = await res.json();
            const created = data.project ? mapDbProjectToAdmin(data.project) : null;
            if (created) {
                const current = getAdminProjects();
                const updated = [created, ...current.filter((p) => p.id !== created.id)];
                saveAdminProjects(updated);
                return updated;
            }
        }
    } catch (err) {
        console.error("Error creating project on backend:", err);
    }
    const current = getAdminProjects();
    const rawBudget = Number(projectData.budget) || 0;
    const newProj = {
        ...projToSave,
        id: Date.now(),
        rawBudget: rawBudget,
        budget: "₹" + rawBudget.toLocaleString("en-IN"),
        deadline: projectData.deadline || "Open",
        postedDate: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    };
    const updated = [newProj, ...current];
    saveAdminProjects(updated);
    return updated;
};

export const deleteAdminProject = async (id) => {
    try {
        const res = await fetch(`${BACKEND_URL}/freelancehub/admin/projects/${id}`, {
            method: "DELETE",
            headers: getAuthHeaders({}, true)
        });
        if (res.status === 401 || res.status === 403) {
            return [];
        }
    } catch (err) {
        console.error("Error deleting project from backend:", err);
    }

    const projects = getAdminProjects();
    const updated = projects.filter((p) => String(p.id) !== String(id) && String(p._id) !== String(id));
    saveAdminProjects(updated);
    return updated;
};

export const updateAdminProject = async (id, updatedProject) => {
    try {
        await fetch(`${BACKEND_URL}/freelancehub/admin/projects/${id}`, {
            method: "PUT",
            headers: getAuthHeaders({ "Content-Type": "application/json" }, true),
            body: JSON.stringify(updatedProject)
        });
    } catch (err) {
        console.error("Error updating project on backend:", err);
    }

    const projects = getAdminProjects();
    const updated = projects.map((p) =>
        (String(p.id) === String(id) || String(p._id) === String(id)) ? { ...p, ...updatedProject } : p
    );
    saveAdminProjects(updated);
    return updated;
};
