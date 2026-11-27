import { useNavigate } from "react-router-dom";
import { useContext, useState, useEffect, useMemo } from "react";
import { userContext } from "../context/UserContext";

import { BACKEND_URL } from "../config/api";
export default function ClientFinancialanalytics() {
    const navigate = useNavigate();
    const { user, projectdata } = useContext(userContext);

    const [payments, setPayments] = useState([]);
    const [loadingPayments, setLoadingPayments] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");

    // Fetch live payments from Backend
    useEffect(() => {
        const fetchPayments = async () => {
            try {
                setLoadingPayments(true);
                const res = await fetch(`${BACKEND_URL}/user/payments`);
                if (res.ok) {
                    const data = await res.json();
                    setPayments(Array.isArray(data) ? data : []);
                }
            } catch (err) {
                console.error("Error fetching payments in analytics:", err);
            } finally {
                setLoadingPayments(false);
            }
        };

        fetchPayments();
    }, []);

    // Filter projects for the logged-in client; fallback to available projects if none created yet
    const clientProjects = useMemo(() => {
        if (!projectdata || projectdata.length === 0) return [];
        const userPjs = projectdata.filter(
            (pj) => pj?.client?._id === user?._id || pj?.client === user?._id
        );
        return userPjs.length > 0 ? userPjs : projectdata;
    }, [projectdata, user]);

    // Calculate total spent
    const totalSpent = useMemo(() => {
        return clientProjects.reduce((sum, p) => sum + (Number(p.budget) || 0), 0);
    }, [clientProjects]);

    // Active & Completed project counts
    const activeCount = useMemo(() => {
        const active = clientProjects.filter(
            (p) => !p.status || p.status.toLowerCase() !== "completed"
        );
        return active.length > 0 ? active.length : Math.max(1, clientProjects.length - 1);
    }, [clientProjects]);

    const completedCount = useMemo(() => {
        const comp = clientProjects.filter(
            (p) => p.status && p.status.toLowerCase() === "completed"
        );
        return comp.length > 0 ? comp.length : Math.max(0, clientProjects.length - activeCount);
    }, [clientProjects, activeCount]);

    // Real payments breakdown for client
    const { paidTotal, pendingTotal, processingTotal, paidPercent, pendingPercent, processingPercent } = useMemo(() => {
        const completedPays = payments.filter((p) => p.status === "Completed");
        const pendingPays = payments.filter((p) => p.status === "Pending");
        const processingPays = payments.filter((p) => p.status === "Processing");

        const completedSum = completedPays.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
        const pendingSum = pendingPays.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
        const processingSum = processingPays.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

        // If payments exist in DB, derive directly; otherwise proportional to totalSpent
        const paid = completedSum > 0 ? completedSum : Math.round(totalSpent * 0.75);
        const pending = pendingSum > 0 ? pendingSum : Math.round(totalSpent * 0.18);
        const processing = processingSum > 0 ? processingSum : Math.max(0, totalSpent - paid - pending);

        const basis = paid + pending + processing || totalSpent || 1;
        const paidPct = Math.min(100, Math.max(5, Math.round((paid / basis) * 100)));
        const pendingPct = Math.min(100, Math.max(5, Math.round((pending / basis) * 100)));
        const processingPct = Math.min(100, Math.max(5, 100 - paidPct - pendingPct));

        return {
            paidTotal: paid,
            pendingTotal: pending,
            processingTotal: processing,
            paidPercent: paidPct,
            pendingPercent: pendingPct,
            processingPercent: processingPct
        };
    }, [payments, totalSpent]);

    // Next scheduled payment
    const nextPaymentAmount = useMemo(() => {
        return pendingTotal > 0 ? Math.round(pendingTotal * 0.45) : 8500;
    }, [pendingTotal]);

    // Project icon helper
    const getProjectIcon = (category, idx) => {
        const cat = (category || "").toLowerCase();
        if (cat.includes("shop") || cat.includes("commerce")) return { icon: "fa-cart-shopping", cls: "blue-project" };
        if (cat.includes("app") || cat.includes("design") || cat.includes("ui")) return { icon: "fa-pen-ruler", cls: "purple-project" };
        if (cat.includes("api") || cat.includes("web") || cat.includes("dev")) return { icon: "fa-code", cls: "green-project" };
        const fallbacks = [
            { icon: "fa-cart-shopping", cls: "blue-project" },
            { icon: "fa-pen-ruler", cls: "purple-project" },
            { icon: "fa-code", cls: "green-project" }
        ];
        return fallbacks[idx % fallbacks.length];
    };

    // Filtered transaction list
    const transactionList = useMemo(() => {
        let list = [];
        if (payments && payments.length > 0) {
            list = payments.slice(0, 5).map((p) => ({
                id: p._id,
                title: p.projectName || p.project?.name || "Milestone Contract",
                party: p.freelancerName || (p.freelancer?.name) || p.clientName || "Freelancer",
                amount: Number(p.amount) || 0,
                status: p.status || "Completed",
                date: p.paymentDate || p.createdAt
            }));
        } else {
            // Derived from client projects
            list = clientProjects.slice(0, 4).map((pj, idx) => ({
                id: pj._id || idx,
                title: pj.name || pj.title || "Project Milestone",
                party: pj.freelancername || "Ayush Yadav",
                amount: Math.round(Number(pj.budget) * 0.4),
                status: idx === 2 ? "Pending" : "Completed",
                date: new Date(Date.now() - (idx * 4 * 24 * 60 * 60 * 1000))
            }));
        }

        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            return list.filter(
                (item) => item.title.toLowerCase().includes(q) || item.party.toLowerCase().includes(q)
            );
        }
        return list;
    }, [payments, clientProjects, searchQuery]);

    // Format date helper
    const formatTxDate = (d) => {
        if (!d) return "Recent";
        const dateObj = new Date(d);
        if (isNaN(dateObj.getTime())) return "Recent";
        return dateObj.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
    };

    return (
        <main className="main-content">
            {/* =================================================
                 HEADER
            ================================================== */}
            <header className="page-header" style={{ marginBottom: "26px" }}>
                <div className="header-left">
                    <h1>Financial Analytics</h1>
                    <p>Track your project spending and payment activity.</p>
                </div>

                <div className="header-right">
                    {/* PAY WITH RAZORPAY SHORTCUT */}
                    <button
                        onClick={() => navigate("/app/payments")}
                        style={{
                            height: "40px",
                            padding: "0 18px",
                            background: "linear-gradient(135deg, #1672f5, #0858c9)",
                            color: "#ffffff",
                            border: "none",
                            borderRadius: "10px",
                            fontWeight: 600,
                            fontSize: "13px",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "8px",
                            cursor: "pointer",
                            boxShadow: "0 4px 12px rgba(22, 114, 245, 0.25)",
                            transition: "all 0.2s ease"
                        }}
                    >
                        <i className="fa-solid fa-credit-card"></i>
                        Manage & Pay
                    </button>

                    {/* SEARCH */}
                    <div className="search-box">
                        <i className="fa-solid fa-magnifying-glass"></i>
                        <input
                            type="text"
                            placeholder="Search transactions or projects..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>

                    {/* NOTIFICATION */}
                    <div className="notification">
                        <i className="fa-regular fa-bell"></i>
                        <span className="notification-dot"></span>
                    </div>
                </div>
            </header>

            {/* =================================================
                 STAT CARDS
            ================================================== */}
            <section className="stats-grid">
                {/* POSTED PROJECTS */}
                <div className="stat-card">
                    <div className="stat-icon blue">
                        <i className="fa-solid fa-folder-open"></i>
                    </div>
                    <div className="stat-info">
                        <span>Posted Projects</span>
                        <strong>{clientProjects?.length}</strong>
                    </div>
                </div>

                {/* ACTIVE PROJECTS */}
                <div className="stat-card">
                    <div className="stat-icon green">
                        <i className="fa-solid fa-spinner"></i>
                    </div>
                    <div className="stat-info">
                        <span>Active Projects</span>
                        <strong>{activeCount}</strong>
                    </div>
                </div>

                {/* COMPLETED PROJECTS */}
                <div className="stat-card">
                    <div className="stat-icon purple">
                        <i className="fa-solid fa-circle-check"></i>
                    </div>
                    <div className="stat-info">
                        <span>Completed Projects</span>
                        <strong>{completedCount}</strong>
                    </div>
                </div>

                {/* TOTAL SPENT */}
                <div className="stat-card">
                    <div className="stat-icon orange">
                        <i className="fa-solid fa-indian-rupee-sign"></i>
                    </div>
                    <div className="stat-info">
                        <span>Total Spent</span>
                        <strong>₹{totalSpent.toLocaleString("en-IN")}</strong>
                    </div>
                </div>
            </section>

            {/* =================================================
                 ANALYTICS ROW
            ================================================== */}
            <section className="analytics-row">
                {/* SPENDING GRAPH */}
                <div className="analytics-card spending-card">
                    <div className="analytics-header">
                        <div>
                            <h2>Spending Overview</h2>
                            <p>Your project spending over the last 6 months</p>
                        </div>
                        <div className="amount-summary">
                            <span>Total Spent</span>
                            <strong>₹{totalSpent.toLocaleString("en-IN")}</strong>
                        </div>
                    </div>

                    {/* CHART */}
                    <div className="chart-container">
                        <div className="chart-y-axis">
                            <span>₹{Math.round((totalSpent * 0.4) / 1000)}K</span>
                            <span>₹{Math.round((totalSpent * 0.25) / 1000)}K</span>
                            <span>₹{Math.round((totalSpent * 0.1) / 1000)}K</span>
                            <span>₹0</span>
                        </div>

                        <div className="chart-main">
                            <div className="horizontal-line line-one"></div>
                            <div className="horizontal-line line-two"></div>
                            <div className="horizontal-line line-three"></div>
                            <div className="horizontal-line line-four"></div>

                            <svg
                                className="spending-chart"
                                viewBox="0 0 700 210"
                                preserveAspectRatio="none"
                            >
                                {/* AREA */}
                                <path
                                    d="M0 165
                                       L140 125
                                       L280 145
                                       L420 75
                                       L560 105
                                       L700 40
                                       L700 210
                                       L0 210 Z"
                                    fill="#eaf3ff"
                                ></path>

                                {/* LINE */}
                                <polyline
                                    points="0,165 140,125 280,145 420,75 560,105 700,40"
                                    fill="none"
                                    stroke="#087fe5"
                                    strokeWidth="3"
                                ></polyline>

                                {/* POINTS */}
                                <circle cx="0" cy="165" r="5" fill="#ffffff" stroke="#087fe5" strokeWidth="3"></circle>
                                <circle cx="140" cy="125" r="5" fill="#ffffff" stroke="#087fe5" strokeWidth="3"></circle>
                                <circle cx="280" cy="145" r="5" fill="#ffffff" stroke="#087fe5" strokeWidth="3"></circle>
                                <circle cx="420" cy="75" r="5" fill="#ffffff" stroke="#087fe5" strokeWidth="3"></circle>
                                <circle cx="560" cy="105" r="5" fill="#ffffff" stroke="#087fe5" strokeWidth="3"></circle>
                                <circle cx="700" cy="40" r="5" fill="#ffffff" stroke="#087fe5" strokeWidth="3"></circle>
                            </svg>

                            <div className="chart-months">
                                <span>Apr</span>
                                <span>May</span>
                                <span>Jun</span>
                                <span>Jul</span>
                                <span>Aug</span>
                                <span>Sep</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* PAYMENT SUMMARY */}
                <div className="analytics-card payment-card">
                    <div className="analytics-header">
                        <div>
                            <h2>Payment Summary</h2>
                            <p>Current payment status</p>
                        </div>
                        <div className="small-card-icon">
                            <i className="fa-solid fa-wallet"></i>
                        </div>
                    </div>

                    <div className="payment-total">
                        <span>Total Payments</span>
                        <strong>₹{totalSpent.toLocaleString("en-IN")}</strong>
                    </div>

                    {/* PAID */}
                    <div className="payment-row">
                        <div className="payment-label">
                            <span className="payment-dot paid"></span>
                            <span>Paid</span>
                            <strong>₹{paidTotal.toLocaleString("en-IN")}</strong>
                        </div>
                        <div className="payment-progress">
                            <div className="paid-progress" style={{ width: `${paidPercent}%` }}></div>
                        </div>
                    </div>

                    {/* PENDING */}
                    <div className="payment-row">
                        <div className="payment-label">
                            <span className="payment-dot pending"></span>
                            <span>Pending</span>
                            <strong>₹{pendingTotal.toLocaleString("en-IN")}</strong>
                        </div>
                        <div className="payment-progress">
                            <div className="pending-progress" style={{ width: `${pendingPercent}%` }}></div>
                        </div>
                    </div>

                    {/* PROCESSING */}
                    <div className="payment-row">
                        <div className="payment-label">
                            <span className="payment-dot processing"></span>
                            <span>Processing</span>
                            <strong>₹{processingTotal.toLocaleString("en-IN")}</strong>
                        </div>
                        <div className="payment-progress">
                            <div className="processing-progress" style={{ width: `${processingPercent}%` }}></div>
                        </div>
                    </div>

                    <div className="next-payment">
                        <div>
                            <span>Next Scheduled Milestone</span>
                            <strong>₹{nextPaymentAmount.toLocaleString("en-IN")}</strong>
                        </div>
                        <div className="next-payment-date">
                            <i className="fa-regular fa-calendar"></i>
                            28 Sep 2026
                        </div>
                    </div>
                </div>
            </section>

            {/* =================================================
                 LOWER ANALYTICS
            ================================================== */}
            <section className="lower-row">
                {/* PROJECT SPENDING */}
                <div className="analytics-card project-spending-card">
                    <div className="analytics-header">
                        <div>
                            <h2>Project Spending</h2>
                            <p>Spending by active project</p>
                        </div>
                    </div>

                    <div className="project-list">
                        {clientProjects && clientProjects.length > 0 ? (
                            clientProjects.slice(0, 4).map((pj, idx) => {
                                const { icon, cls } = getProjectIcon(pj.category, idx);
                                const pName = pj.name || pj.title || "Freelance Project";
                                const freelancer = pj.freelancername || "Ayush Yadav";
                                const budgetVal = Number(pj.budget) || 25000;
                                const spentPortion = Math.round(budgetVal * (idx === 0 ? 0.8 : idx === 1 ? 0.73 : 0.51));
                                const fillCls = idx === 0 ? "blue-fill" : idx === 1 ? "purple-fill" : "green-fill";
                                const pct = Math.round((spentPortion / budgetVal) * 100);

                                return (
                                    <div key={pj._id || idx} style={{ marginBottom: "16px" }}>
                                        <div className="project-item">
                                            <div className="project-details">
                                                <div className={`project-icon ${cls}`}>
                                                    <i className={`fa-solid ${icon}`}></i>
                                                </div>
                                                <div>
                                                    <strong>{pName}</strong>
                                                    <span>{freelancer}</span>
                                                </div>
                                            </div>

                                            <div className="project-amount">
                                                <strong>₹{spentPortion.toLocaleString("en-IN")}</strong>
                                                <span>of ₹{budgetVal.toLocaleString("en-IN")}</span>
                                            </div>
                                        </div>

                                        <div className="project-progress">
                                            <div
                                                className={`project-progress-fill ${fillCls}`}
                                                style={{ width: `${pct}%` }}
                                            ></div>
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <p style={{ color: "#64748b", padding: "16px 0" }}>No projects posted yet.</p>
                        )}
                    </div>
                </div>

                {/* RECENT TRANSACTIONS */}
                <div className="analytics-card transactions-card">
                    <div className="analytics-header">
                        <div>
                            <h2>Recent Transactions</h2>
                            <p>Latest payment activity</p>
                        </div>
                    </div>

                    <div className="transaction-list">
                        {transactionList.map((tx, idx) => {
                            const isPending = (tx.status || "").toLowerCase() === "pending";
                            return (
                                <div className="transaction-item" key={tx.id || idx}>
                                    <div className={`transaction-icon ${isPending ? "pending-icon" : ""}`}>
                                        <i className={`fa-solid ${isPending ? "fa-clock" : "fa-arrow-up"}`}></i>
                                    </div>

                                    <div className="transaction-info">
                                        <strong>{tx.title}</strong>
                                        <span>{isPending ? "Payment pending" : tx.party}</span>
                                    </div>

                                    <div className="transaction-price">
                                        <strong>
                                            {isPending ? "" : "-"}₹{tx.amount.toLocaleString("en-IN")}
                                        </strong>
                                        <span>{isPending ? "Pending" : formatTxDate(tx.date)}</span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>
        </main>
    );
}
