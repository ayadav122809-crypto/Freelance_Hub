import { NavLink, useNavigate, useLocation } from "react-router-dom"
import { Logo } from "../assets"
import "./Sidebar.css"
import { useContext, useState, useEffect } from "react";
import { userContext } from "../context/UserContext";
import { appContext, useAppContext } from "../context/AppContext";

import { BACKEND_URL } from "../config/api";
export default function Sidebar() {
    const navigate = useNavigate();
    const location = useLocation();

    const { user, setUser, logout } = useContext(userContext);
    const { dispatch } = useAppContext() || {};

    const [imgError, setImgError] = useState(false);

    useEffect(() => {
        setImgError(false);
    }, [user?.profileImg]);

    const profilePath = user?.role === "client" ? "/app/clientprofile" : "/app/freelancerprofile";

    const handleLogout = () => {
        // Purge ALL user data and keys from localStorage and sessionStorage
        localStorage.clear();
        sessionStorage.clear();
        if (logout) {
            logout();
        } else {
            if (setUser) setUser({});
        }
        if (dispatch) {
            dispatch({ type: "LOGOUT" });
        }
        navigate("/login");
    };

    // console.log("sidebar",user);
    
    // const {logedUser}=useContext(appContext);

    /*
    if (user.role=="client"){
    [client's navlinks]
    }else{
        [ freelancer's links]
        }
    
    
    */

    const NavLinks =
        user?.role == "client" ? [

            {
                navigate: '/app/clientdashboard',
                name: 'Dashboard',
                icon: <i className="fa-solid fa-chart-column"></i>
            },
            {
                navigate: '/app/findfreelancers',
                name: 'Find Freelancers',
                icon: <i className="fa-solid fa-users"></i>
            },
            {
                navigate: '/app/clientmyprojects',
                name: 'My Projects',
                icon: <i className="fa-regular fa-folder"></i>
            },
            {
                navigate: '/app/clientchat',
                name: 'Messages',
                icon: <i className="fa-regular fa-comment"></i>
            },
            {
                navigate: '/app/payments',
                name: 'Payments',
                icon: <i className="fa-regular fa-credit-card"></i>
            },
            {
                navigate: '/app/clientfinancialanalytics',
                name: 'Financial Analytics',
                icon: <i className="fa-solid fa-chart-line"></i>
            }

        ] : [
            {
                navigate: '/app',
                name: "Dashboard",
                icon: <i className="fa-solid fa-chart-column"></i>
            },
            {
                navigate: '/app/findwork',
                name: 'Find Work',
                icon: <i className="fa-solid fa-briefcase"></i>
            },
            {
                navigate: '/app/myprojects',
                name: 'My Projects',
                icon: <i className="fa-regular fa-folder"></i>
            },
            {
                navigate: '/app/chat',
                name: 'Messages',
                icon: <i className="fa-regular fa-comment"></i>
            },
            {
                navigate: '/app/payments',
                name: 'Payments',
                icon: <i className="fa-regular fa-credit-card"></i>
            },
        ]

        ;

    // Keep "Find Work" active when inspecting project details, matching the screenshot
    const isLinkActive = (path) => {
        if (path === '/app') {
            return location.pathname === '/app' || location.pathname === '/app/';
        }
        if (path === '/app/findwork') {
            return (
                location.pathname === '/app/findwork' ||
                location.pathname.startsWith('/app/projectdetails')
            );
        }
        return location.pathname.startsWith(path);
    };


    return !user?._id ? (
        <aside className="sidebar freelancer-sidebar" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
            <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: "22px", color: "#2563eb" }}></i>
        </aside>
    ) : (

        <aside className="sidebar freelancer-sidebar">
            <div className="freelancer-sidebar-inner">
                <div className="freelancer-sidebar-top">
                    {/* LOGO */}
                    <div className="freelancer-logo-section">
                        <div
                            className="freelancer-logo"
                            onClick={() => navigate('/app')}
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


                    {/* NAVIGATION */}
                    <nav className="freelancer-sidebar-menu">
                        {NavLinks.map((link) => {
                            const active = isLinkActive(link.navigate);
                            return (
                                <NavLink
                                    key={link.navigate}
                                    end='/app'
                                    to={link.navigate}
                                    className={`freelancer-menu-item menu-item ${active ? 'active' : ''}`}
                                >
                                    <span className="menu-icon">{link.icon}</span>
                                    <span className="menu-label">{link.name}</span>
                                </NavLink>
                            );
                        })}
                    </nav>
                </div>

                {/* BOTTOM USER ACCOUNT */}
                <div className="freelancer-sidebar-bottom sidebar-bottom">
                    <div className="freelancer-account-card account-card">
                        <div
                            className="freelancer-account-avatar account-avatar"
                            onClick={() => navigate(profilePath)}
                            title="View Profile"
                        >
                            {user?.profileImg && !imgError ? (
                                <img
                                    src={`${BACKEND_URL}/img/${user.profileImg}`}
                                    alt={user.username || "Profile"}
                                    onError={() => setImgError(true)}
                                />
                            ) : (
                                (() => {
                                    if (user?.username) {
                                        const parts = user.username.trim().split(/\s+/);
                                        if (parts.length > 1) {
                                            return (parts[0][0] + parts[1][0]).toUpperCase();
                                        } else {
                                            return parts[0][0].toUpperCase();
                                        }
                                    } else {
                                        return "?";
                                    }
                                })()
                            )}
                        </div>

                        <div
                            className="freelancer-account-info account-info"
                            onClick={() => navigate(profilePath)}
                            title="View Profile"
                        >
                            <strong className="freelancer-account-name">{user?.username}</strong>
                            <span className="freelancer-account-role">{user?.role}</span>
                        </div>

                        <button
                            type="button"
                            className="freelancer-account-logout account-arrow"
                            onClick={handleLogout}
                            title="Logout"
                            aria-label="Logout"
                        >
                            <i className="fa-solid fa-arrow-right-from-bracket"></i>
                        </button>
                    </div>
                </div>
            </div>
        </aside>
    );
}