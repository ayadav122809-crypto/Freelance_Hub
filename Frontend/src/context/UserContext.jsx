import { createContext, useEffect, useMemo, useState } from "react";
import socket from "../assets/sockets/socket";

import { BACKEND_URL } from "../config/api";
export const userContext = createContext(null);


export default function UserContextProvider({ children }) {

    const [user, setUser] = useState({});
    const [token, setToken] = useState(() => localStorage.getItem("userid") || "");
    const [projectdata, setProjectdata] = useState([]);
    const [freelancers, setFreelancers] = useState([]);
    const [isUpdate, setUpdate] = useState(null);

    async function projects() {
        await fetch(`${BACKEND_URL}/project/cards`)
            .then(res => res.json())
            .then(data => {
                setProjectdata(data);
                console.log(data)
            })
            .catch(err => console.log(err))
    }

    const fetchUser = async (explicitToken) => {
        const activeToken = explicitToken || localStorage.getItem("userid") || token;
        if (!activeToken) {
            setUser({});
            return;
        }

        try {
            const res = await fetch(`${BACKEND_URL}/user/auth`, {
                headers: { Authorization: `Bearer ${activeToken}` }
            });
            const data = await res.json();
            if (res.ok && data?.decode?.updateUser) {
                setUser(data.decode.updateUser);
            } else {
                // If token is invalid or expired, clear session and user
                localStorage.clear();
                sessionStorage.clear();
                setUser({});
                setToken("");
            }
        } catch (err) {
            console.error("fetchUser error:", err);
        }
    };

    const logout = () => {
        localStorage.clear();
        sessionStorage.clear();
        setUser({});
        setToken("");
        setProjectdata([]);
    };

    const loginUser = async (newToken, userData) => {
        localStorage.clear();
        sessionStorage.clear();
        if (newToken) {
            localStorage.setItem("userid", newToken);
            localStorage.setItem("token", newToken);
            setToken(newToken);
        }
        if (userData) {
            setUser(userData);
        }
        await fetchUser(newToken);
        await projects();
    };

    const getFreelancers = async () => {
        await fetch(`${BACKEND_URL}/users`)
            .then((res) => res.json())
            .then((data) => setFreelancers(data))
            .catch((err) => console.error(err));
    }


    useEffect(() => {
        fetchUser();
        projects();
        getFreelancers();

        const handleProjectHired = (data) => {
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
        };

        socket.on("project-hired", handleProjectHired);
        socket.on("project-progress-updated", handleProjectProgress);

        return () => {
            socket.off("project-hired", handleProjectHired);
            socket.off("project-progress-updated", handleProjectProgress);
        };
    }, [token, isUpdate])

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
            projectdata, 
            setProjectdata, 
            fetchProjects: projects, 
            setUpdate, 
            freelancers, 
            fetchUser, 
            logout, 
            loginUser 
        }}>
            {children}
        </userContext.Provider>
    )
}