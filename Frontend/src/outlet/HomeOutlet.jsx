import { useContext } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import { userContext } from "../context/UserContext";

const CLIENT_ONLY_PREFIXES = [
    "/app/clientdashboard",
    "/app/findfreelancers",
    "/app/clientmyprojects",
    "/app/clientchat",
    "/app/postprojects",
    "/app/ongoingprojects",
    "/app/clientprojectdetails",
    "/app/clientfreelancerprofile",
    "/app/clientprofile",
    "/app/clientfinancialanalytics"
];

const FREELANCER_ONLY_PREFIXES = [
    "/app/findwork",
    "/app/myprojects",
    "/app/chat",
    "/app/freelancerprofile",
    "/app/projectdetails"
];

export default function HomeOutlet() {
    const { user, token, isAuthenticated, authLoading } = useContext(userContext) || {};
    const location = useLocation();

    if (authLoading) {
        return (
            <div style={{
                minHeight: "100vh",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                background: "#f8fafc",
                color: "#475569",
                gap: "12px",
                fontFamily: "inherit"
            }}>
                <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: "28px", color: "#2563eb" }}></i>
                <p style={{ margin: 0, fontSize: "15px", fontWeight: "500" }}>Verifying your session...</p>
            </div>
        );
    }

    if (!isAuthenticated || !token || !user?._id) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    const role = (user.role || "").toLowerCase();
    const path = location.pathname.toLowerCase().replace(/\/+$/, "");

    if (role === "client") {
        const isFreelancerRoute =
            path === "/app" ||
            FREELANCER_ONLY_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
        if (isFreelancerRoute) {
            return <Navigate to="/app/clientdashboard" replace />;
        }
    } else if (role === "freelancer") {
        const isClientRoute = CLIENT_ONLY_PREFIXES.some(
            (prefix) => path === prefix || path.startsWith(`${prefix}/`)
        );
        if (isClientRoute) {
            return <Navigate to="/app" replace />;
        }
    }

    return (
        <div className="dashboard">
            <Sidebar />
            <Outlet />
        </div>
    );
}