import React, { useState, useEffect, useRef, useContext, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import socket from "../assets/sockets/socket";
import { userContext } from "../context/UserContext";

export default function ClientChat() {
    const navigate = useNavigate();
    const location = useLocation();
    const targetUserId = location.state?.selectedUserId;
    const { user } = useContext(userContext);

    const [allFreelancers, setAllFreelancers] = useState([]);
    const [recentContacts, setRecentContacts] = useState([]);
    const [onlineIds, setOnlineIds] = useState([]);

    const [selectedUser, setSelectedUser] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [messages, setMessages] = useState([]);
    const [messageInput, setMessageInput] = useState("");
    const [loadingContacts, setLoadingContacts] = useState(true);
    const [loadingMessages, setLoadingMessages] = useState(false);
    const [error, setError] = useState("");
    const [showOnlyOnline, setShowOnlyOnline] = useState(false);

    const messagesEndRef = useRef(null);

    const currentRoom = (user?._id && selectedUser?._id)
        ? [user._id.toString(), selectedUser._id.toString()].sort().join("_")
        : null;

    // ----- HELPERS -----
    const getInitials = (name) => {
        if (!name) return "?";
        const parts = name.trim().split(/\s+/);
        return parts.length > 1
            ? (parts[0][0] + parts[1][0]).toUpperCase()
            : parts[0][0].toUpperCase();
    };

    const isOnline = useCallback((uid) => onlineIds.includes(uid?.toString()), [onlineIds]);

    // ----- LOAD CONTACTS -----
    const loadContacts = useCallback(() => {
        if (!user?._id) return;
        setLoadingContacts(true);

        Promise.all([
            fetch(`http://localhost:4000/chat/users?role=freelancer&exclude=${user._id}`).then(r => r.json()),
            fetch(`http://localhost:4000/chat/contacts/${user._id}`).then(r => r.json())
        ])
            .then(async ([all, recent]) => {
                const allArr = Array.isArray(all) ? all : [];
                const recentArr = Array.isArray(recent) ? recent : [];
                setAllFreelancers(allArr);
                setRecentContacts(recentArr);

                if (targetUserId) {
                    let target = [...recentArr, ...allArr].find(u => (u._id === targetUserId || u._id?.toString() === targetUserId.toString()));
                    if (target) {
                        setSelectedUser(target);
                        return;
                    }
                    try {
                        const uRes = await fetch(`http://localhost:4000/users/${targetUserId}`);
                        const uData = await uRes.json();
                        const userObj = Array.isArray(uData) ? uData[0] : uData;
                        if (userObj && userObj._id) {
                            setSelectedUser(userObj);
                            setAllFreelancers(prev => [userObj, ...prev.filter(f => f._id !== userObj._id)]);
                            return;
                        }
                    } catch (e) {
                        console.error("Error fetching target user:", e);
                    }
                }

                if (!selectedUser) {
                    const first = recentArr[0] || allArr[0];
                    if (first) setSelectedUser(first);
                }
            })
            .catch(err => console.error("Error loading contacts:", err))
            .finally(() => setLoadingContacts(false));
    }, [user?._id, targetUserId]);

    useEffect(() => { loadContacts(); }, [loadContacts]);

    // ----- SOCKET: announce self as online -----
    useEffect(() => {
        if (!user?._id) return;
        socket.emit("user-online", user._id);

        const handleOnlineUsers = (ids) => setOnlineIds(ids);
        socket.on("online-users", handleOnlineUsers);

        return () => { socket.off("online-users", handleOnlineUsers); };
    }, [user?._id]);

    // ----- ROOM JOIN + LOAD HISTORY -----
    useEffect(() => {
        if (!currentRoom || !selectedUser?._id || !user?._id) return;
        socket.emit("join-room", currentRoom);

        setLoadingMessages(true);
        fetch(`http://localhost:4000/chat/messages/${user._id}/${selectedUser._id}`)
            .then(r => r.json())
            .then(data => { if (Array.isArray(data)) setMessages(data); })
            .catch(err => console.error("Error loading history:", err))
            .finally(() => setLoadingMessages(false));

        return () => { socket.emit("leave-room", currentRoom); };
    }, [currentRoom, selectedUser?._id, user?._id]);

    // ----- REAL-TIME MESSAGES -----
    useEffect(() => {
        const handler = (incoming) => {
            if (incoming?.room === currentRoom) {
                setMessages(prev => {
                    if (prev.some(m => m._id && m._id === incoming._id)) return prev;
                    return [...prev, incoming];
                });
                if (selectedUser) {
                    setRecentContacts(prev => {
                        const updated = {
                            ...(prev.find(c => c._id === selectedUser._id) || selectedUser),
                            lastMessage: incoming.text,
                            lastMessageAt: new Date().toISOString()
                        };
                        return [updated, ...prev.filter(c => c._id !== selectedUser._id)];
                    });
                }
            }
        };
        socket.on("receive-msg", handler);
        return () => { socket.off("receive-msg", handler); };
    }, [currentRoom, selectedUser]);

    useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

    // ----- SEND MESSAGE -----
    const sendMsg = async () => {
        if (!user?._id || !selectedUser?._id) {
            setError(!user?._id ? "You must be logged in." : "Select a contact first.");
            return;
        }
        const trimmed = messageInput.trim();
        if (!trimmed) { setError("Please enter a message!"); return; }
        setError("");

        try {
            const res = await fetch("http://localhost:4000/chat/messages", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ sender: user._id, receiver: selectedUser._id, text: trimmed })
            });
            if (!res.ok) { const e = await res.json(); setError(e.message || "Failed to send."); return; }
            const savedMsg = await res.json();

            setMessages(prev => [...prev, savedMsg]);
            socket.emit("send-msg", { ...savedMsg, room: currentRoom });
            setMessageInput("");

            setRecentContacts(prev => {
                const updated = {
                    ...(prev.find(c => c._id === selectedUser._id) || selectedUser),
                    lastMessage: trimmed,
                    lastMessageAt: new Date().toISOString()
                };
                return [updated, ...prev.filter(c => c._id !== selectedUser._id)];
            });
        } catch (err) {
            console.error(err);
            setError("Network error while sending.");
        }
    };

    // ----- MERGED CONTACTS (recent first, then all others) -----
    const recentIds = new Set(recentContacts.map(c => c._id?.toString()));
    const allOthers = allFreelancers.filter(c => !recentIds.has(c._id?.toString()));
    const mergedContacts = [...recentContacts, ...allOthers];

    const visibleContacts = (showOnlyOnline
        ? mergedContacts.filter(c => isOnline(c._id))
        : mergedContacts
    ).filter(c =>
        c.username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.domain?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // ----- AUTH GUARD -----
    if (!user || !user._id) {
        return (
            <main className="main-content">
                <div className="chat-auth-warning">
                    <div className="auth-warning-card">
                        <i className="fa-solid fa-lock auth-warning-icon"></i>
                        <h2>Authentication Required</h2>
                        <p>You must be logged in as a valid registered user to access messaging.</p>
                        <button className="auth-login-btn" onClick={() => navigate("/login")}>
                            Go to Login
                        </button>
                    </div>
                </div>
            </main>
        );
    }

    const onlineFmt = (uid) => isOnline(uid) ? "Online" : "Offline";

    return (
        <main className="main-content">
            <header className="top-header">
                <div>
                    <h1>Messages & Conversations</h1>
                    <p>Welcome {user.username || "Client"} — stay connected with your freelancers.</p>
                </div>
                <div className="header-right">
                    <div className="notification">
                        <i className="fa-regular fa-bell"></i>
                        <span className="notification-dot red-dot"></span>
                    </div>
                </div>
            </header>

            <section className="chat-container">
                {/* CONTACTS PANEL */}
                <div className="conversation-panel">
                    <div className="conversation-header">
                        <div>
                            <h2>Freelancers</h2>
                            <p>
                                <span className="online-count-badge">
                                    {allFreelancers.filter(c => isOnline(c._id)).length} online
                                </span>
                            </p>
                        </div>
                        <button
                            className={`online-filter-btn ${showOnlyOnline ? "active" : ""}`}
                            onClick={() => setShowOnlyOnline(v => !v)}
                            title={showOnlyOnline ? "Show all" : "Show online only"}
                        >
                            <i className="fa-solid fa-circle" style={{ color: showOnlyOnline ? "#22c55e" : "#94a3b8", fontSize: "8px", marginRight: "5px" }}></i>
                            {showOnlyOnline ? "Online only" : "All"}
                        </button>
                    </div>

                    <div className="conversation-search">
                        <i className="fa-solid fa-magnifying-glass"></i>
                        <input
                            type="text"
                            placeholder="Search freelancers..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>

                    <div className="conversation-list" style={{ overflowY: "auto", maxHeight: "calc(100vh - 280px)" }}>
                        {loadingContacts ? (
                            <p className="chat-list-status">Loading freelancers...</p>
                        ) : visibleContacts.length === 0 ? (
                            <p className="chat-list-status">
                                {showOnlyOnline ? "No freelancers are currently online." : "No freelancers found."}
                            </p>
                        ) : (
                            visibleContacts.map((freelancer) => {
                                const isSelected = selectedUser?._id === freelancer._id;
                                const online = isOnline(freelancer._id);
                                return (
                                    <div
                                        key={freelancer._id}
                                        className={`conversation ${isSelected ? "active" : ""}`}
                                        onClick={() => setSelectedUser(freelancer)}
                                        style={{ cursor: "pointer" }}
                                    >
                                        <div className="chat-contact-avatar">
                                            {freelancer.profileImg ? (
                                                <img
                                                    src={`http://localhost:4000/img/${freelancer.profileImg}`}
                                                    alt={freelancer.username}
                                                    onError={(e) => { e.target.style.display = "none"; e.target.nextSibling.style.display = "flex"; }}
                                                />
                                            ) : null}
                                            <span style={{ display: freelancer.profileImg ? "none" : "flex" }}>
                                                {getInitials(freelancer.username)}
                                            </span>
                                            <span className={`presence-dot ${online ? "is-online" : "is-offline"}`}></span>
                                        </div>

                                        <div className="conversation-info">
                                            <div className="conversation-name">
                                                <h3>{freelancer.username}</h3>
                                                <span className={`status-label ${online ? "online" : "offline"}`}>
                                                    {online ? "Online" : "Offline"}
                                                </span>
                                            </div>
                                            <p className="last-message-preview">
                                                {freelancer.lastMessage || freelancer.domain || freelancer.email}
                                            </p>
                                            {freelancer.lastMessageAt && (
                                                <span className="last-message-time">
                                                    {new Date(freelancer.lastMessageAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>

                {/* CHAT AREA */}
                <div className="chat-area">
                    {selectedUser ? (
                        <div className="chat-header">
                            <div className="selected-freelancer">
                                <div className="chat-contact-avatar large">
                                    {selectedUser.profileImg ? (
                                        <img
                                            src={`http://localhost:4000/img/${selectedUser.profileImg}`}
                                            alt={selectedUser.username}
                                            onError={(e) => { e.target.style.display = "none"; e.target.nextSibling.style.display = "flex"; }}
                                        />
                                    ) : null}
                                    <span style={{ display: selectedUser.profileImg ? "none" : "flex" }}>
                                        {getInitials(selectedUser.username)}
                                    </span>
                                    <span className={`presence-dot ${isOnline(selectedUser._id) ? "is-online" : "is-offline"}`}></span>
                                </div>

                                <div>
                                    <h2>{selectedUser.username}</h2>
                                    <p>
                                        <span className={`status-dot ${isOnline(selectedUser._id) ? "" : "offline"}`}></span>
                                        {onlineFmt(selectedUser._id)} · Freelancer
                                    </p>
                                </div>
                            </div>

                            <div className="chat-actions">
                                <button title="Call" type="button"><i className="fa-solid fa-phone"></i></button>
                                <button title="More" type="button"><i className="fa-solid fa-ellipsis-vertical"></i></button>
                            </div>
                        </div>
                    ) : (
                        <div className="chat-header">
                            <p style={{ color: "#64748b" }}>Select a freelancer to start chatting</p>
                        </div>
                    )}

                    <div className={`chat-messages ${messages.length > 0 ? "has-messages" : ""}`}>
                        {loadingMessages ? (
                            <p style={{ color: "#64748b", margin: "auto" }}>Loading history...</p>
                        ) : messages.length === 0 ? (
                            <div className="empty-chat">
                                <div className="empty-icon"><i className="fa-regular fa-comments"></i></div>
                                <h3>Start a conversation</h3>
                                <p>Send a message to {selectedUser?.username || "a freelancer"} to discuss your project.</p>
                            </div>
                        ) : (
                            <div className="messages-scroll-area">
                                {messages.map((msg, idx) => {
                                    const senderId = typeof msg.sender === "object" ? msg.sender?._id : msg.sender;
                                    const isSelf = senderId?.toString() === user._id?.toString();
                                    const timeStr = msg.createdAt
                                        ? new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                                        : (msg.time || "");
                                    return (
                                        <div key={msg._id || idx} className={`message-bubble-wrapper ${isSelf ? "self" : "other"}`}>
                                            <div className="message-bubble">
                                                {!isSelf && <div className="message-sender-name">{msg.sender?.username || selectedUser?.username}</div>}
                                                <div className="message-text">{msg.text}</div>
                                                <div className="message-timestamp">{timeStr}</div>
                                            </div>
                                        </div>
                                    );
                                })}
                                <div ref={messagesEndRef} />
                            </div>
                        )}
                    </div>

                    <div className="message-area">
                        <button className="attachment-btn" title="Attach file" type="button">
                            <i className="fa-solid fa-paperclip"></i>
                        </button>
                        <button className="image-btn" title="Add image" type="button">
                            <i className="fa-regular fa-image"></i>
                        </button>
                        <input
                            type="text"
                            placeholder={selectedUser ? `Message ${selectedUser.username}...` : "Select a freelancer first..."}
                            value={messageInput}
                            disabled={!selectedUser}
                            onChange={(e) => { setMessageInput(e.target.value); setError(""); }}
                            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); sendMsg(); } }}
                        />
                        {error && <span style={{ color: "red", fontSize: "12px", margin: "0 4px" }}>{error}</span>}
                        <button className="send-btn" onClick={sendMsg} title="Send" type="button" disabled={!selectedUser}>
                            <i className="fa-solid fa-paper-plane"></i>
                        </button>
                    </div>
                </div>
            </section>
        </main>
    );
}
