import { createContext, useEffect, useMemo, useState } from "react";
import socket, { connectSocket, disconnectSocket } from "../assets/sockets/socket";

import { BACKEND_URL } from "../config/api";
export const userContext = createContext(null);


export default function UserContextProvider({ children }) {

    const [user, setUser] = useState({});
    const [token, setToken] = useState(() => localStorage.getItem("token") || localStorage.getItem("userid") || "");
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [authLoading, setAuthLoading] = useState(() => Boolean(localStorage.getItem("token") || localStorage.getItem("userid")));
    const [projectdata, setProjectdata] = useState([]);
    const [projectsLoading, setProjectsLoading] = useState(() => Boolean(localStorage.getItem("token") || localStorage.getItem("userid")));
    const [freelancers, setFreelancers] = useState([]);
    const [freelancersLoading, setFreelancersLoading] = useState(() => Boolean(localStorage.getItem("token") || localStorage.getItem("userid")));
    const [notifications, setNotifications] = useState([]);
    const [isUpdate, setUpdate] = useState(null);

    async function projects(silent = false) {
        const activeToken = localStorage.getItem("token") || localStorage.getItem("userid") || token;
        if (!activeToken) {
            setProjectdata([]);
            setProjectsLoading(false);
            return;
        }
        if (!silent) setProjectsLoading(true);
        try {
            const res = await fetch(`${BACKEND_URL}/project/cards`, {
                headers: { Authorization: `Bearer ${activeToken}` }
            });
            const data = res.ok ? await res.json() : [];
            if (Array.isArray(data)) {
                setProjectdata(data);
            }
        } catch (err) {
            console.log(err);
        } finally {
            setProjectsLoading(false);
        }
    }

    const fetchUser = async (explicitToken) => {
        const activeToken = explicitToken || localStorage.getItem("token") || localStorage.getItem("userid") || token;
        if (!activeToken) {
            setUser({});
            setIsAuthenticated(false);
            setAuthLoading(false);
            disconnectSocket();
            return false;
        }

        try {
            const res = await fetch(`${BACKEND_URL}/user/auth`, {
                headers: { Authorization: `Bearer ${activeToken}` }
            });
            const data = await res.json().catch(() => ({}));
            if (res.ok && data?.decode?.updateUser?._id) {
                setUser(data.decode.updateUser);
                setToken(activeToken);
                setIsAuthenticated(true);
                setAuthLoading(false);
                connectSocket(activeToken);
                return true;
            } else {
                // If token is invalid or expired, clear session and user
                localStorage.removeItem("userid");
                localStorage.removeItem("token");
                sessionStorage.clear();
                setUser({});
                setToken("");
                setIsAuthenticated(false);
                setAuthLoading(false);
                disconnectSocket();
                return false;
            }
        } catch (err) {
            console.error("fetchUser error:", err);
            setIsAuthenticated(false);
            setAuthLoading(false);
            return false;
        }
    };

    const logout = () => {
        localStorage.removeItem("userid");
        localStorage.removeItem("token");
        sessionStorage.clear();
        setUser({});
        setToken("");
        setIsAuthenticated(false);
        setAuthLoading(false);
        setProjectdata([]);
        setProjectsLoading(false);
        setFreelancers([]);
        setFreelancersLoading(false);
        setNotifications([]);
        disconnectSocket();
    };

    const loginUser = async (newToken, userData) => {
        localStorage.clear();
        sessionStorage.clear();
        if (newToken) {
            localStorage.setItem("userid", newToken);
            localStorage.setItem("token", newToken);
            setToken(newToken);
            setAuthLoading(true);
        }
        if (userData?._id) {
            setUser(userData);
            setIsAuthenticated(true);
        }
        const ok = await fetchUser(newToken);
        if (ok) {
            await Promise.all([projects(false), getFreelancers(false)]);
        }
    };

    const getFreelancers = async (silent = false) => {
        const activeToken = localStorage.getItem("token") || localStorage.getItem("userid") || token;
        if (!activeToken) {
            setFreelancers([]);
            setFreelancersLoading(false);
            return;
        }
        if (!silent) setFreelancersLoading(true);
        try {
            const res = await fetch(`${BACKEND_URL}/users`, {
                headers: { Authorization: `Bearer ${activeToken}` }
            });
            const data = res.ok ? await res.json() : [];
            if (Array.isArray(data)) setFreelancers(data);
        } catch (err) {
            console.error(err);
        } finally {
            setFreelancersLoading(false);
        }
    }

    const fetchNotifications = async (explicitUser) => {
        const activeUser = explicitUser || user;
        const uid = activeUser?._id;
        const role = (activeUser?.role || "").toLowerCase();
        if (!uid) {
            setNotifications([]);
            return;
        }
        try {
            const res = await fetch(`${BACKEND_URL}/notifications/${uid}?role=${encodeURIComponent(role)}`);
            if (res.ok) {
                const data = await res.json();
                if (Array.isArray(data)) {
                    setNotifications(data);
                }
            }
        } catch (err) {
            console.error("fetchNotifications error:", err);
        }
    };

    const markNotificationRead = async (notifId) => {
        const uid = user?._id;
        if (!uid || !notifId) return;
        setNotifications((prev) =>
            prev.map((n) => (n._id === notifId ? { ...n, isRead: true } : n))
        );
        try {
            await fetch(`${BACKEND_URL}/notifications/${notifId}/read`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ userId: uid })
            });
        } catch (err) {
            console.error("markNotificationRead error:", err);
        }
    };

    const markAllNotificationsRead = async () => {
        const uid = user?._id;
        const role = (user?.role || "").toLowerCase();
        if (!uid) return;
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
        try {
            await fetch(`${BACKEND_URL}/notifications/read-all`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ userId: uid, role })
            });
        } catch (err) {
            console.error("markAllNotificationsRead error:", err);
        }
    };

    useEffect(() => {
        const uid = user?._id ? String(user._id) : null;
        const role = (user?.role || "").toLowerCase();
        if (!uid) {
            setNotifications([]);
            return;
        }

        fetchNotifications(user);

        // Poll every 10s + refresh immediately when tab regains focus
        const pollId = setInterval(() => {
            fetchNotifications(user);
        }, 10000);

        const handleFocusRefresh = () => {
            if (document.visibilityState === "visible" || !document.hidden) {
                fetchNotifications(user);
            }
        };
        window.addEventListener("focus", handleFocusRefresh);
        document.addEventListener("visibilitychange", handleFocusRefresh);

        const handleNewNotification = (notif) => {
            if (!notif) return;
            const recId = notif.recipient ? String(notif.recipient) : null;
            const recRole = (notif.recipientRole || "").toLowerCase();
            const isForMe =
                recId === uid ||
                (!recId && (recRole === role || recRole === "all"));

            if (isForMe) {
                setNotifications((prev) => {
                    if (prev.some((n) => n._id === notif._id)) return prev;
                    return [{ ...notif, isRead: false }, ...prev].slice(0, 30);
                });
                if (
                    notif.type === "new_project" ||
                    notif.type === "project_hired" ||
                    notif.type === "stage_completed"
                ) {
                    projects();
                }
            }
        };

        socket.on("new-notification", handleNewNotification);
        return () => {
            clearInterval(pollId);
            window.removeEventListener("focus", handleFocusRefresh);
            document.removeEventListener("visibilitychange", handleFocusRefresh);
            socket.off("new-notification", handleNewNotification);
        };
    }, [user?._id, user?.role]);

    const unreadCount = useMemo(
        () => notifications.filter((n) => !n.isRead).length,
        [notifications]
    );


    useEffect(() => {
        const handleExpired = (e) => {
            if (!e?.detail?.isAdmin) {
                logout();
            }
        };
        window.addEventListener("fh-auth-expired", handleExpired);
        return () => window.removeEventListener("fh-auth-expired", handleExpired);
    }, []);

    useEffect(() => {
        let active = true;
        (async () => {
            const ok = await fetchUser();
            if (ok && active) {
                projects();
                getFreelancers();
            }
        })();

        const handleProjectCreated = (data) => {
            if (data?.project?._id) {
                setProjectdata((prev) => {
                    const list = Array.isArray(prev) ? prev : [];
                    if (list.some((p) => String(p._id) === String(data.project._id))) return list;
                    return [data.project, ...list];
                });
            }
            projects();
        };

        const handleProjectsChanged = () => {
            projects();
        };

        const handleProjectHired = () => {
            // Real-time update when client hires a freelancer
            projects();
            fetchUser();
        };

        const handleProjectProgress = (data) => {
            setProjectdata(prev => (prev || []).map(p => p._id === data.projectId ? {
                ...p,
                progress: data.progress,
                stages: data.stages,
                status: data.status
            } : p));
            if (data.progress === 100 || String(data.status || "").toLowerCase() === "completed") {
                projects();
            }
        };

        const handleUsersChanged = (data) => {
            if (data?.user?._id && user?._id && String(data.user._id) === String(user._id)) {
                setUser(data.user);
            }
            getFreelancers();
        };

        socket.on("project-created", handleProjectCreated);
        socket.on("projects-changed", handleProjectsChanged);
        socket.on("project-application-created", handleProjectsChanged);
        socket.on("project-hired", handleProjectHired);
        socket.on("project-progress-updated", handleProjectProgress);
        socket.on("review-submitted", handleUsersChanged);
        socket.on("user-profile-updated", handleUsersChanged);
        socket.on("users-changed", handleUsersChanged);

        return () => {
            active = false;
            socket.off("project-created", handleProjectCreated);
            socket.off("projects-changed", handleProjectsChanged);
            socket.off("project-application-created", handleProjectsChanged);
            socket.off("project-hired", handleProjectHired);
            socket.off("project-progress-updated", handleProjectProgress);
            socket.off("review-submitted", handleUsersChanged);
            socket.off("user-profile-updated", handleUsersChanged);
            socket.off("users-changed", handleUsersChanged);
        };
    }, [token, isUpdate]);

    // Refresh projects & freelancers on tab focus + light background sync (works even on serverless)
    useEffect(() => {
        if (!isAuthenticated || !user?._id) return;

        const syncCoreLists = () => {
            projects(true);
            getFreelancers(true);
        };

        const syncPollId = setInterval(syncCoreLists, 15000);
        const onFocusOrVisible = () => {
            if (document.visibilityState === "visible" || !document.hidden) {
                syncCoreLists();
            }
        };
        window.addEventListener("focus", onFocusOrVisible);
        document.addEventListener("visibilitychange", onFocusOrVisible);

        return () => {
            clearInterval(syncPollId);
            window.removeEventListener("focus", onFocusOrVisible);
            document.removeEventListener("visibilitychange", onFocusOrVisible);
        };
    }, [isAuthenticated, user?._id]);

    useEffect(() => {
        if (!isAuthenticated || !user?._id) return;
        const emitOnline = () => {
            socket.emit("user-online", user._id);
        };
        if (socket.connected) emitOnline();
        socket.on("connect", emitOnline);
        return () => {
            socket.off("connect", emitOnline);
        };
    }, [isAuthenticated, user?._id]);

    useMemo(() => {
        // console.log("FH user");
        // console.log(user);

    }, [user])

    return (
        <userContext.Provider value={{ 
            user, 
            setUser, 
            token, 
            setToken,
            isAuthenticated,
            authLoading,
            projectdata, 
            projectsLoading,
            setProjectdata, 
            fetchProjects: () => projects(true), 
            fetchFreelancers: () => getFreelancers(true),
            setUpdate, 
            freelancers,
            freelancersLoading, 
            fetchUser, 
            logout, 
            loginUser,
            notifications,
            unreadCount,
            fetchNotifications,
            markNotificationRead,
            markAllNotificationsRead
        }}>
            {children}
        </userContext.Provider>
    )
}