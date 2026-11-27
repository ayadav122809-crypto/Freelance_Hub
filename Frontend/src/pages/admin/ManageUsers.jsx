import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getAdminUsers, fetchAdminUsers, deleteAdminUser } from "./adminData";
import LoadingScreen from "../../components/LoadingScreen";

export default function ManageUsers() {
    const navigate = useNavigate();
    const [users, setUsers] = useState(() => getAdminUsers());
    const [searchQuery, setSearchQuery] = useState("");
    const [filterRole, setFilterRole] = useState("All");
    const [toastMessage, setToastMessage] = useState("");
    const [loadingUsers, setLoadingUsers] = useState(() => getAdminUsers().length === 0);

    useEffect(() => {
        try {
            const uCache = localStorage.getItem("fh_admin_users");
            if (uCache) {
                if (uCache.includes("ayushyadav@freelancehub.com")) {
                    localStorage.removeItem("fh_admin_users");
                } else {
                    const parsed = JSON.parse(uCache);
                    if (Array.isArray(parsed)) {
                        const sanitized = parsed.map((u) => ({
                            ...u,
                            role: u.role || "Freelancer",
                            status: u.status || "Active",
                            name: u.name || "User"
                        }));
                        localStorage.setItem("fh_admin_users", JSON.stringify(sanitized));
                        setUsers(sanitized);
                    }
                }
            }
        } catch (e) {
            console.error("Cache sanitize error:", e);
        }

        const refreshUsers = (isInitial = false) => {
            if (isInitial) setLoadingUsers(true);
            fetchAdminUsers().then((data) => {
                if (Array.isArray(data)) setUsers(data);
            }).catch(() => {
                setUsers(getAdminUsers());
            }).finally(() => {
                if (isInitial) setLoadingUsers(false);
            });
        };

        refreshUsers(true);
        const pollId = setInterval(refreshUsers, 15000);
        const onFocus = () => {
            if (document.visibilityState === "visible" || !document.hidden) {
                refreshUsers();
            }
        };
        window.addEventListener("focus", onFocus);
        return () => {
            clearInterval(pollId);
            window.removeEventListener("focus", onFocus);
        };
    }, []);

    const showToast = (msg) => {
        setToastMessage(msg);
        setTimeout(() => setToastMessage(""), 3500);
    };

    // Directly delete user
    const handleDelete = async (userId, userName) => {
        const updated = await deleteAdminUser(userId);
        setUsers(updated);
        showToast(`User "${userName}" was deleted successfully.`);
    };

    // Open Edit User form
    const handleEdit = (userId) => {
        navigate(`/admin/users/edit/${userId}`);
    };

    // Filter logic
    const filteredUsers = users.filter((u) => {
        const name = (u?.name || "").toLowerCase();
        const email = (u?.email || "").toLowerCase();
        const skills = (u?.skills || "").toLowerCase();
        const location = (u?.location || "").toLowerCase();
        const query = (searchQuery || "").toLowerCase();

        const matchesSearch =
            name.includes(query) ||
            email.includes(query) ||
            skills.includes(query) ||
            location.includes(query);

        const role = u?.role || "Freelancer";
        const status = u?.status || "Active";

        if (filterRole === "All") return matchesSearch;
        if (filterRole === "Freelancer") return matchesSearch && role === "Freelancer";
        if (filterRole === "Client") return matchesSearch && role === "Client";
        if (filterRole === "Active") return matchesSearch && status === "Active";
        if (filterRole === "Pending") return matchesSearch && status === "Pending";
        return matchesSearch;
    });

    return (
        <main className="main-content admin-main-content">
            {/* TOAST NOTIFICATION */}
            {toastMessage && (
                <div className="admin-toast">
                    <i className="fa-solid fa-circle-check"></i>
                    <span>{toastMessage}</span>
                    <button onClick={() => setToastMessage("")}><i className="fa-solid fa-xmark"></i></button>
                </div>
            )}

            {/* TOP HEADER */}
            <header className="top-header">
                <div className="header-title">
                    <h1>Manage Users</h1>
                    <p>
                        View, edit, and manage all registered freelancers and clients on Freelance Hub.
                    </p>
                </div>

                <div className="header-right">
                    <div className="search-box">
                        <i className="fa-solid fa-magnifying-glass"></i>
                        <input
                            type="text"
                            placeholder="Search by name, email, skill..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>

                    <div className="notification">
                        <i className="fa-regular fa-bell"></i>
                        <span className="notification-dot red-dot"></span>
                    </div>
                </div>
            </header>

            {/* FILTER TOOLBAR */}
            <section className="admin-toolbar">
                <div className="filter-chips">
                    {["All", "Freelancer", "Client", "Active", "Pending"].map((role) => (
                        <button
                            key={role}
                            className={`filter-chip ${filterRole === role ? "active" : ""}`}
                            onClick={() => setFilterRole(role)}
                        >
                            {role === "All" ? "All Users" : role}
                            <span className="chip-count">
                                {role === "All"
                                    ? users.length
                                    : role === "Freelancer" || role === "Client"
                                    ? users.filter((u) => u.role === role).length
                                    : users.filter((u) => u.status === role).length}
                            </span>
                        </button>
                    ))}
                </div>

                <div className="toolbar-actions">
                    <button
                        className="admin-primary-btn"
                        onClick={() => navigate("/admin/users/edit/new")}
                    >
                        <i className="fa-solid fa-user-plus"></i> Add New User
                    </button>
                </div>
            </section>

            {/* USERS DATA TABLE */}
            <section className="admin-panel-card">
                <div className="panel-header">
                    <div>
                        <h3>Platform Users Directory</h3>
                        <p>Showing {filteredUsers.length} users</p>
                    </div>
                </div>

                <div className="admin-table-container">
                    {loadingUsers && users.length === 0 ? (
                        <LoadingScreen
                            variant="inline"
                            title="Loading Users..."
                            subtitle="Fetching platform user directory"
                        />
                    ) : filteredUsers.length === 0 ? (
                        <div className="admin-empty-state">
                            <i className="fa-solid fa-user-slash"></i>
                            <h4>No users found</h4>
                            <p>Try adjusting your search query or role filter.</p>
                        </div>
                    ) : (
                        <table className="admin-table">
                            <thead>
                                <tr>
                                    <th style={{ width: "28%" }}>User Profile</th>
                                    <th style={{ width: "12%", textAlign: "center" }}>Role</th>
                                    <th style={{ width: "22%" }}>Contact &amp; Location</th>
                                    <th style={{ width: "12%", textAlign: "center" }}>Projects</th>
                                    <th style={{ width: "12%", textAlign: "center" }}>Status</th>
                                    <th style={{ width: "16%", textAlign: "center", minWidth: "165px" }}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredUsers.map((user) => {
                                    const uName = user?.name || "User";
                                    const uEmail = user?.email || "";
                                    const uRole = user?.role || "Freelancer";
                                    const uStatus = user?.status || "Active";
                                    const initials = uName
                                        .split(" ")
                                        .map((n) => n[0])
                                        .filter(Boolean)
                                        .slice(0, 2)
                                        .join("")
                                        .toUpperCase() || "U";

                                    return (
                                        <tr key={user.id || user._id}>
                                            <td>
                                                <div className="table-user-cell">
                                                    <div className="table-avatar">{initials}</div>
                                                    <div className="table-user-meta">
                                                        <strong>{uName}</strong>
                                                        <span className="user-email">{uEmail}</span>
                                                        {user.title && <span className="user-title">{user.title}</span>}
                                                    </div>
                                                </div>
                                            </td>

                                            <td style={{ textAlign: "center" }}>
                                                <span className={`role-badge role-${uRole.toLowerCase()}`}>
                                                    {uRole}
                                                </span>
                                            </td>

                                            <td>
                                                <div className="contact-details">
                                                    <span><i className="fa-solid fa-location-dot"></i> {user.location || "India"}</span>
                                                    <span className="table-subtext"><i className="fa-solid fa-phone"></i> {user.phone || "Not provided"}</span>
                                                </div>
                                            </td>

                                            <td style={{ textAlign: "center" }}>
                                                <span className="projects-count-pill">
                                                    <i className="fa-regular fa-folder"></i> {user.projectsCount || 0}
                                                </span>
                                            </td>

                                            <td style={{ textAlign: "center" }}>
                                                <span className={`status-pill pill-${uStatus.toLowerCase()}`}>
                                                    {uStatus}
                                                </span>
                                            </td>

                                        <td style={{ textAlign: "center" }}>
                                            <div className="table-action-btns">
                                                {/* EDIT BUTTON */}
                                                <button
                                                    className="action-btn edit-btn"
                                                    title="Edit User"
                                                    onClick={() => handleEdit(user.id)}
                                                >
                                                    <i className="fa-solid fa-pen-to-square"></i> Edit
                                                </button>

                                                {/* DIRECT DELETE BUTTON */}
                                                <button
                                                    className="action-btn delete-btn"
                                                    title="Directly Delete User"
                                                    onClick={() => handleDelete(user.id, user.name)}
                                                >
                                                    <i className="fa-solid fa-trash-can"></i> Delete
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                        </table>
                    )}
                </div>
            </section>
        </main>
    );
}
