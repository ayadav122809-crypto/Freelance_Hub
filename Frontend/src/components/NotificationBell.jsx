import React, { useContext, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { userContext } from "../context/UserContext";

function formatNotifTime(dateStr) {
    if (!dateStr) return "Just now";
    const ts = new Date(dateStr).getTime();
    if (isNaN(ts)) return "Recently";
    const diffMs = Date.now() - ts;
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days === 1) return "Yesterday";
    if (days < 7) return `${days}d ago`;
    return new Date(ts).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function getNotifStyle(type) {
    switch (type) {
        case "new_project":
            return { icon: "fa-solid fa-briefcase", bg: "#eff6ff", color: "#2563eb" };
        case "project_hired":
            return { icon: "fa-solid fa-circle-check", bg: "#dcfce7", color: "#16a34a" };
        case "payment_received":
            return { icon: "fa-solid fa-indian-rupee-sign", bg: "#ecfdf5", color: "#059669" };
        case "stage_completed":
            return { icon: "fa-solid fa-list-check", bg: "#f3e8ff", color: "#7c3aed" };
        case "new_application":
            return { icon: "fa-solid fa-user-plus", bg: "#fef3c7", color: "#d97706" };
        case "new_message":
            return { icon: "fa-regular fa-comment-dots", bg: "#e0f2fe", color: "#0284c7" };
        default:
            return { icon: "fa-regular fa-bell", bg: "#f1f5f9", color: "#475569" };
    }
}

export default function NotificationBell({ dotClassName = "notification-dot" }) {
    const navigate = useNavigate();
    const {
        notifications = [],
        unreadCount = 0,
        markNotificationRead,
        markAllNotificationsRead,
        fetchNotifications
    } = useContext(userContext);

    const [open, setOpen] = useState(false);
    const wrapperRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
                setOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleToggle = () => {
        const next = !open;
        setOpen(next);
        if (next && fetchNotifications) {
            fetchNotifications();
        }
    };

    const handleNotifClick = async (notif) => {
        if (!notif.isRead && markNotificationRead) {
            await markNotificationRead(notif._id);
        }
        setOpen(false);
        if (notif.link) {
            navigate(notif.link);
        }
    };

    return (
        <div ref={wrapperRef} style={{ position: "relative", display: "inline-block" }}>
            <div
                className="notification"
                onClick={handleToggle}
                role="button"
                tabIndex={0}
                title="Notifications"
                style={{ cursor: "pointer", position: "relative" }}
            >
                <i className="fa-regular fa-bell"></i>
                {unreadCount > 0 && (
                    <span
                        className={dotClassName}
                        style={{
                            position: "absolute",
                            top: "-4px",
                            right: "-4px",
                            minWidth: "18px",
                            height: "18px",
                            padding: "0 5px",
                            borderRadius: "999px",
                            background: "#ef4444",
                            color: "#ffffff",
                            fontSize: "10px",
                            fontWeight: "700",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            border: "2px solid #ffffff",
                            lineHeight: 1
                        }}
                    >
                        {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                )}
            </div>

            {open && (
                <div
                    style={{
                        position: "absolute",
                        top: "calc(100% + 10px)",
                        right: 0,
                        width: "360px",
                        maxWidth: "90vw",
                        background: "#ffffff",
                        borderRadius: "14px",
                        border: "1px solid #e2e8f0",
                        boxShadow: "0 18px 40px rgba(15, 23, 42, 0.16)",
                        zIndex: 9999,
                        overflow: "hidden"
                    }}
                >
                    <div
                        style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            padding: "14px 16px",
                            borderBottom: "1px solid #f1f5f9",
                            background: "#f8fafc"
                        }}
                    >
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <strong style={{ fontSize: "14px", color: "#0f172a" }}>Notifications</strong>
                            {unreadCount > 0 && (
                                <span
                                    style={{
                                        fontSize: "11px",
                                        fontWeight: "700",
                                        background: "#fee2e2",
                                        color: "#dc2626",
                                        padding: "2px 7px",
                                        borderRadius: "10px"
                                    }}
                                >
                                    {unreadCount} new
                                </span>
                            )}
                        </div>
                        {unreadCount > 0 && (
                            <button
                                type="button"
                                onClick={() => markAllNotificationsRead && markAllNotificationsRead()}
                                style={{
                                    border: "none",
                                    background: "transparent",
                                    color: "#2563eb",
                                    fontSize: "12px",
                                    fontWeight: "600",
                                    cursor: "pointer"
                                }}
                            >
                                Mark all read
                            </button>
                        )}
                    </div>

                    <div style={{ maxHeight: "380px", overflowY: "auto" }}>
                        {notifications.length === 0 ? (
                            <div style={{ padding: "32px 16px", textAlign: "center", color: "#64748b" }}>
                                <i className="fa-regular fa-bell-slash" style={{ fontSize: "24px", color: "#94a3b8", display: "block", marginBottom: "8px" }}></i>
                                <p style={{ margin: "0 0 4px", fontWeight: "600", color: "#334155", fontSize: "13.5px" }}>
                                    No notifications yet
                                </p>
                                <small style={{ fontSize: "12px" }}>
                                    Updates about projects, stages, payments, and messages will show here.
                                </small>
                            </div>
                        ) : (
                            notifications.map((notif) => {
                                const styleMeta = getNotifStyle(notif.type);
                                return (
                                    <div
                                        key={notif._id}
                                        onClick={() => handleNotifClick(notif)}
                                        style={{
                                            display: "flex",
                                            alignItems: "flex-start",
                                            gap: "12px",
                                            padding: "12px 16px",
                                            borderBottom: "1px solid #f1f5f9",
                                            background: notif.isRead ? "#ffffff" : "#f0f7ff",
                                            cursor: "pointer",
                                            transition: "background 0.15s ease"
                                        }}
                                    >
                                        <div
                                            style={{
                                                width: "36px",
                                                height: "36px",
                                                minWidth: "36px",
                                                borderRadius: "10px",
                                                background: styleMeta.bg,
                                                color: styleMeta.color,
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "center",
                                                fontSize: "14px",
                                                marginTop: "2px"
                                            }}
                                        >
                                            <i className={styleMeta.icon}></i>
                                        </div>
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "6px" }}>
                                                <strong style={{ fontSize: "13px", color: "#0f172a" }}>
                                                    {notif.title}
                                                </strong>
                                                {!notif.isRead && (
                                                    <span
                                                        style={{
                                                            width: "7px",
                                                            height: "7px",
                                                            minWidth: "7px",
                                                            borderRadius: "50%",
                                                            background: "#2563eb"
                                                        }}
                                                    ></span>
                                                )}
                                            </div>
                                            <p style={{ margin: "3px 0 4px", fontSize: "12px", color: "#475569", lineHeight: 1.4 }}>
                                                {notif.message}
                                            </p>
                                            <small style={{ fontSize: "11px", color: "#94a3b8" }}>
                                                {formatNotifTime(notif.createdAt)}
                                            </small>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
