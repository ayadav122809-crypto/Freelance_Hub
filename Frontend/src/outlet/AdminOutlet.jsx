import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import AdminSidebar from "../components/AdminSidebar";
import { BACKEND_URL, getAdminToken } from "../config/api";
import "../pages/admin/admin.css";

export default function AdminOutlet() {
    const location = useLocation();
    const [status, setStatus] = useState(() => (getAdminToken() ? "checking" : "unauthenticated"));

    useEffect(() => {
        let active = true;
        const adminToken = getAdminToken();
        if (!adminToken) {
            setStatus("unauthenticated");
            return;
        }

        fetch(`${BACKEND_URL}/freelancehub/admin/auth`, {
            headers: { Authorization: `Bearer ${adminToken}` }
        })
            .then((res) => {
                if (!active) return;
                if (res.ok) {
                    setStatus("authenticated");
                } else {
                    localStorage.removeItem("admin_token");
                    localStorage.removeItem("admin_name");
                    localStorage.removeItem("admin_email");
                    setStatus("unauthenticated");
                }
            })
            .catch(() => {
                if (!active) return;
                setStatus("unauthenticated");
            });

        const handleExpired = (e) => {
            if (e?.detail?.isAdmin && active) {
                setStatus("unauthenticated");
            }
        };
        window.addEventListener("fh-auth-expired", handleExpired);
        return () => {
            active = false;
            window.removeEventListener("fh-auth-expired", handleExpired);
        };
    }, [location.pathname]);

    if (status === "checking") {
        return (
            <div style={{
                minHeight: "100vh",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                background: "#f8fafc",
                color: "#475569",
                gap: "12px"
            }}>
                <i className="fa-solid fa-shield-halved fa-pulse" style={{ fontSize: "28px", color: "#0284c7" }}></i>
                <p style={{ margin: 0, fontSize: "15px", fontWeight: "500" }}>Verifying administrator session...</p>
            </div>
        );
    }

    if (status !== "authenticated") {
        return <Navigate to="/admin/login" state={{ from: location }} replace />;
    }

    return (
        <div className="dashboard admin-dashboard-layout">
            <AdminSidebar />
            <Outlet />
        </div>
    );
}
