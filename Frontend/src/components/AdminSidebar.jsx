import React, { useState, useEffect } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { Logo } from "../assets";

export default function AdminSidebar() {
    const navigate = useNavigate();

    const [adminName, setAdminName] = useState(() => {
        return localStorage.getItem("admin_name") || "Ayush Yadav";
    });

    useEffect(() => {
        const stored = localStorage.getItem("admin_name");
        if (stored) setAdminName(stored);
    }, []);

    // Compute dynamic initials (e.g. "Ayush Yadav" -> "AY")
    const getInitials = (name) => {
        if (!name) return "AY";
        const parts = name.trim().split(/\s+/).filter(Boolean);
        if (parts.length > 1) {
            return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
        }
        return parts[0].slice(0, 2).toUpperCase();
    };

    const initials = getInitials(adminName);

    const handleLogout = () => {
        localStorage.removeItem("admin_token");
        localStorage.removeItem("admin_name");
        localStorage.removeItem("admin_email");
        localStorage.removeItem("fh_admin_users");
        localStorage.removeItem("fh_admin_projects");
        navigate("/admin/login", { replace: true });
    };

    const navLinks = [
        {
            to: "/admin",
            name: "Dashboard",
            icon: <i className="fa-solid fa-chart-column"></i>,
            end: true
        },
        {
            to: "/admin/users",
            name: "Manage Users",
            icon: <i className="fa-solid fa-users-gear"></i>,
            end: false
        },
        {
            to: "/admin/projects",
            name: "Manage Projects",
            icon: <i className="fa-solid fa-folder-open"></i>,
            end: false
        }
    ];

    return (
        <div className="sidebar admin-sidebar">
            <aside>
                {/* 1. LOGO SECTION (Identical to main platform sidebar) */}
                <div className="freelancer-logo-section">
                    <div
                        className="freelancer-logo"
                        onClick={() => navigate("/admin")}
                        role="button"
                        tabIndex={0}
                    >
                        <div className="freelancer-logo-icon">
                            <img src={Logo} alt="Freelance Hub Logo" />
                        </div>
                        <div className="freelancer-logo-text">
                            <span className="logo-title-freelance">FREELANCE</span>
                            <span className="logo-title-hub">HUB</span>
                        </div>
                    </div>
                </div>

                {/* 2. ADMIN CONSOLE PILL */}
                <div className="admin-sidebar-badge-wrap">
                    <span className="admin-portal-pill">
                        <i className="fa-solid fa-shield-halved"></i> Admin Console
                    </span>
                </div>

                {/* 3. NAVIGATION MENU */}
                <nav className="admin-sidebar-menu">
                    {navLinks.map((link) => (
                        <NavLink
                            key={link.to}
                            end={link.end}
                            to={link.to}
                            className={({ isActive }) =>
                                isActive ? "active menu-item" : "menu-item"
                            }
                        >
                            <span className="menu-icon">{link.icon}</span>
                            <span className="menu-label">{link.name}</span>
                        </NavLink>
                    ))}
                </nav>

                {/* 4. ADMIN ACCOUNT PROFILE AT BOTTOM (Cleanly fitted inside sidebar) */}
                <div className="sidebar-bottom">
                    <div className="account-card admin-card">
                        <div className="account-avatar">
                            {initials}
                        </div>

                        <div className="account-info">
                            <strong>{adminName}</strong>
                            <span>Admin Account</span>
                        </div>

                        <button
                            type="button"
                            className="admin-logout-btn"
                            onClick={handleLogout}
                            title="Logout"
                            aria-label="Logout"
                        >
                            <i className="fa-solid fa-arrow-right-from-bracket"></i>
                        </button>
                    </div>
                </div>
            </aside>
        </div>
    );
}
