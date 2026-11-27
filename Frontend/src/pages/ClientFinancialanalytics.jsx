import { useNavigate } from "react-router-dom";
import { useContext, useState, useEffect, useMemo } from "react";
import { userContext } from "../context/UserContext";
import socket from "../assets/sockets/socket";
import { BACKEND_URL } from "../config/api";

import NotificationBell from "../components/NotificationBell";
import LoadingScreen from "../components/LoadingScreen";
export default function ClientFinancialanalytics() {
    const navigate = useNavigate();
    const { user, projectdata, fetchProjects } = useContext(userContext);

    const [payments, setPayments] = useState([]);
    const [loadingPayments, setLoadingPayments] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");

    const currentUserId = user?._id ? String(user._id) : null;
    const currentUserName = (user?.username || user?.name || "").toLowerCase();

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

    useEffect(() => {
        fetchPayments();
        const handlePaymentCompleted = () => {
            fetchPayments();
            if (fetchProjects) fetchProjects();
        };
        const handleFocus = () => {
            if (document.visibilityState === "visible" || !document.hidden) {
                fetchPayments();
            }
        };
        socket.on("payment-completed", handlePaymentCompleted);
        socket.on("project-hired", handlePaymentCompleted);
        socket.on("project-created", handlePaymentCompleted);
        window.addEventListener("focus", handleFocus);
        return () => {
            socket.off("payment-completed", handlePaymentCompleted);
            socket.off("project-hired", handlePaymentCompleted);
            socket.off("project-created", handlePaymentCompleted);
            window.removeEventListener("focus", handleFocus);
        };
    }, []);

    // Strictly filter projects owned by the logged-in client
    const clientProjects = useMemo(() => {
        if (!projectdata || projectdata.length === 0 || !currentUserId) return [];
        return projectdata.filter((pj) => {
            const cId = pj?.client?._id ? String(pj.client._id) : (pj?.client ? String(pj.client) : null);
            return cId === currentUserId;
        });
    }, [projectdata, currentUserId]);

    // Strictly filter payments made by the logged-in client
    const clientPayments = useMemo(() => {
        if (!payments || payments.length === 0 || !currentUserId) return [];
        return payments.filter((p) => {
            const cId = p.client?._id ? String(p.client._id) : (p.client ? String(p.client) : null);
            const cName = (p.clientName || p.client?.username || p.client?.name || "").toLowerCase();
            const pClient = p.project?.client?._id ? String(p.project.client._id) : (p.project?.client ? String(p.project.client) : null);
            return cId === currentUserId || pClient === currentUserId || (currentUserName && cName === currentUserName);
        });
    }, [payments, currentUserId, currentUserName]);

    // Active & Completed project counts
    const activeCount = useMemo(() => {
        return clientProjects.filter(
            (p) => (p.status || "open").toLowerCase() !== "completed" && p.progress !== 100
        ).length;
    }, [clientProjects]);

    const completedCount = useMemo(() => {
        return clientProjects.filter(
            (p) => (p.status || "").toLowerCase() === "completed" || p.progress === 100
        ).length;
    }, [clientProjects]);

    // Total agreed budget across client's hired projects (and all posted projects)
    const hiredProjects = useMemo(() => {
        return clientProjects.filter((pj) => Boolean(pj.assignedFreelancer));
    }, [clientProjects]);

    const totalAgreedBudget = useMemo(() => {
        return hiredProjects.reduce((sum, p) => sum + (Number(p.budget) || 0), 0);
    }, [hiredProjects]);

    // Real payments breakdown for client (NO fake fallback percentages)
    const {
        paidTotal,
        pendingTotal,
        processingTotal,
        paidPercent,
        pendingPercent,
        processingPercent
    } = useMemo(() => {
        const completedPays = clientPayments.filter((p) => (p.status || "Completed") === "Completed");
        const processingPays = clientPayments.filter((p) => p.status === "Processing");
        const explicitPendingPays = clientPayments.filter((p) => p.status === "Pending");

        const paid = completedPays.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
        const processing = processingPays.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
        const explicitPending = explicitPendingPays.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

        // Remaining unpaid milestone dues across hired contracts
        const remainingContractDues = Math.max(0, totalAgreedBudget - paid - processing);
        const pending = remainingContractDues + explicitPending;

        const basis = paid + pending + processing;
        const paidPct = basis > 0 ? Math.round((paid / basis) * 100) : 0;
        const pendingPct = basis > 0 ? Math.round((pending / basis) * 100) : 0;
        const processingPct = basis > 0 ? Math.max(0, 100 - paidPct - pendingPct) : 0;

        return {
            paidTotal: paid,
            pendingTotal: pending,
            processingTotal: processing,
            paidPercent: paidPct,
            pendingPercent: pendingPct,
            processingPercent: processingPct
        };
    }, [clientPayments, totalAgreedBudget]);

    // Next scheduled milestone chunk from real unpaid hired project
    const { nextPaymentAmount, nextPaymentDateText } = useMemo(() => {
        for (const pj of hiredProjects) {
            const budget = Number(pj.budget) || 0;
            const paidForPj = clientPayments
                .filter((p) => {
                    const pid = p.project?._id ? String(p.project._id) : (p.project ? String(p.project) : null);
                    return pid === String(pj._id) && (p.status || "Completed") === "Completed";
                })
                .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
            const rem = Math.max(0, budget - paidForPj);
            if (rem > 0) {
                const chunk20 = Math.round(budget * 0.2);
                const amt = Math.min(rem, chunk20 > 0 ? chunk20 : rem);
                const deadlineText = pj.deadline
                    ? new Date(pj.deadline).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
                    : "Flexible";
                return { nextPaymentAmount: amt, nextPaymentDateText: deadlineText };
            }
        }
        return { nextPaymentAmount: 0, nextPaymentDateText: "All cleared" };
    }, [hiredProjects, clientPayments]);

    // Real last 6 months spending data for SVG chart
    const chartData = useMemo(() => {
        const now = new Date();
        const buckets = [];
        for (let i = 5; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            buckets.push({
                year: d.getFullYear(),
                month: d.getMonth(),
                label: d.toLocaleDateString("en-US", { month: "short" }),
                amount: 0
            });
        }

        clientPayments.forEach((p) => {
            if ((p.status || "Completed") !== "Completed") return;
            const dt = new Date(p.paymentDate || p.createdAt);
            if (isNaN(dt.getTime())) return;
            const target = buckets.find((b) => b.year === dt.getFullYear() && b.month === dt.getMonth());
            if (target) {
                target.amount += Number(p.amount) || 0;
            }
        });

        const maxVal = Math.max(...buckets.map((b) => b.amount), 0);
        const yMax = maxVal > 0 ? maxVal * 1.15 : 10000;
        const chartHeight = 200; // leave 10px padding at top
        const baseLineY = 205;
        const xPositions = [0, 140, 280, 420, 560, 700];

        const points = buckets.map((b, idx) => {
            const x = xPositions[idx];
            const ratio = yMax > 0 ? b.amount / yMax : 0;
            const y = maxVal > 0 ? Math.round(baseLineY - ratio * 170) : baseLineY;
            return { ...b, x, y };
        });

        const polylinePoints = points.map((pt) => `${pt.x},${pt.y}`).join(" ");
        const areaPath = `M${points[0].x} ${points[0].y} ` +
            points.slice(1).map((pt) => `L${pt.x} ${pt.y}`).join(" ") +
            ` L700 210 L0 210 Z`;

        const formatK = (val) => {
            if (val === 0) return "₹0";
            if (val >= 1000) return `₹${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}K`;
            return `₹${Math.round(val)}`;
        };

        const yLabels = [
            formatK(yMax),
            formatK(yMax * 0.66),
            formatK(yMax * 0.33),
            "₹0"
        ];

        return { points, polylinePoints, areaPath, yLabels };
    }, [clientPayments]);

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

    // Real filtered project spending list
    const projectSpendingList = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return clientProjects
            .map((pj) => {
                const budgetVal = Number(pj.budget) || 0;
                const spentPortion = clientPayments
                    .filter((p) => {
                        const pid = p.project?._id ? String(p.project._id) : (p.project ? String(p.project) : null);
                        return pid === String(pj._id) && (p.status || "Completed") === "Completed";
                    })
                    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

                const freelancer = pj.assignedFreelancer?.username || pj.freelancername || "Awaiting Freelancer";
                const pct = budgetVal > 0 ? Math.min(100, Math.round((spentPortion / budgetVal) * 100)) : 0;

                return {
                    ...pj,
                    budgetVal,
                    spentPortion,
                    freelancer,
                    pct
                };
            })
            .filter((pj) => {
                if (!q) return true;
                return (
                    (pj.name || "").toLowerCase().includes(q) ||
                    pj.freelancer.toLowerCase().includes(q) ||
                    (pj.category || "").toLowerCase().includes(q)
                );
            });
    }, [clientProjects, clientPayments, searchQuery]);

    // Real filtered transaction list (strictly from clientPayments)
    const transactionList = useMemo(() => {
        const list = clientPayments.map((p) => ({
            id: p._id,
            title: p.projectName || p.project?.name || "Project Payment",
            party: p.freelancerName || p.freelancer?.username || p.freelancer?.name || "Freelancer",
            amount: Number(p.amount) || 0,
            status: p.status || "Completed",
            date: p.paymentDate || p.createdAt,
            paymentType: p.paymentType || "Completed"
        }));

        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            return list.filter(
                (item) =>
                    item.title.toLowerCase().includes(q) ||
                    item.party.toLowerCase().includes(q) ||
                    item.paymentType.toLowerCase().includes(q)
            );
        }
        return list.slice(0, 6);
    }, [clientPayments, searchQuery]);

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
                    <p>Track your real project spending, milestones, and Razorpay payments.</p>
                </div>

                <div className="header-right">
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
                    <NotificationBell />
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
                        <strong>{clientProjects.length}</strong>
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

                {/* TOTAL SPENT (REAL COMPLETED PAYMENTS) */}
                <div className="stat-card">
                    <div className="stat-icon orange">
                        <i className="fa-solid fa-indian-rupee-sign"></i>
                    </div>
                    <div className="stat-info">
                        <span>Total Spent</span>
                        <strong>₹{paidTotal.toLocaleString("en-IN")}</strong>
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
                            <p>Your real Razorpay spending over the last 6 months</p>
                        </div>
                        <div className="amount-summary">
                            <span>Total Disbursed</span>
                            <strong>₹{paidTotal.toLocaleString("en-IN")}</strong>
                        </div>
                    </div>

                    {/* CHART */}
                    <div className="chart-container">
                        <div className="chart-y-axis">
                            {chartData.yLabels.map((lbl, i) => (
                                <span key={i}>{lbl}</span>
                            ))}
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
                                    d={chartData.areaPath}
                                    fill="#eaf3ff"
                                ></path>

                                {/* LINE */}
                                <polyline
                                    points={chartData.polylinePoints}
                                    fill="none"
                                    stroke="#087fe5"
                                    strokeWidth="3"
                                ></polyline>

                                {/* POINTS */}
                                {chartData.points.map((pt, idx) => (
                                    <circle
                                        key={idx}
                                        cx={pt.x}
                                        cy={pt.y}
                                        r="5"
                                        fill="#ffffff"
                                        stroke="#087fe5"
                                        strokeWidth="3"
                                    >
                                        <title>{`${pt.label}: ₹${pt.amount.toLocaleString("en-IN")}`}</title>
                                    </circle>
                                ))}
                            </svg>

                            <div className="chart-months">
                                {chartData.points.map((pt, idx) => (
                                    <span key={idx}>{pt.label}</span>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                {/* PAYMENT SUMMARY */}
                <div className="analytics-card payment-card">
                    <div className="analytics-header">
                        <div>
                            <h2>Payment Summary</h2>
                            <p>Contract budget vs disbursements</p>
                        </div>
                        <div className="small-card-icon">
                            <i className="fa-solid fa-wallet"></i>
                        </div>
                    </div>

                    <div className="payment-total">
                        <span>Total Hired Budget</span>
                        <strong>₹{totalAgreedBudget.toLocaleString("en-IN")}</strong>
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

                    {/* PENDING / REMAINING */}
                    <div className="payment-row">
                        <div className="payment-label">
                            <span className="payment-dot pending"></span>
                            <span>Remaining Dues</span>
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
                            <span>Next Milestone Chunk (20%)</span>
                            <strong>₹{nextPaymentAmount.toLocaleString("en-IN")}</strong>
                        </div>
                        <div className="next-payment-date">
                            <i className="fa-regular fa-calendar"></i>
                            {nextPaymentDateText}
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
                            <p>Real payments disbursed per project</p>
                        </div>
                    </div>

                    <div className="project-list">
                        {projectSpendingList.length > 0 ? (
                            projectSpendingList.slice(0, 5).map((pj, idx) => {
                                const { icon, cls } = getProjectIcon(pj.category, idx);
                                const fillCls = idx % 3 === 0 ? "blue-fill" : idx % 3 === 1 ? "purple-fill" : "green-fill";

                                return (
                                    <div
                                        key={pj._id || idx}
                                        style={{ marginBottom: "16px", cursor: "pointer" }}
                                        onClick={() => navigate(`/app/clientprojectdetails/${pj._id}`)}
                                    >
                                        <div className="project-item">
                                            <div className="project-details">
                                                <div className={`project-icon ${cls}`}>
                                                    <i className={`fa-solid ${icon}`}></i>
                                                </div>
                                                <div>
                                                    <strong>{pj.name}</strong>
                                                    <span>{pj.freelancer}</span>
                                                </div>
                                            </div>

                                            <div className="project-amount">
                                                <strong>₹{pj.spentPortion.toLocaleString("en-IN")}</strong>
                                                <span>of ₹{pj.budgetVal.toLocaleString("en-IN")}</span>
                                            </div>
                                        </div>

                                        <div className="project-progress">
                                            <div
                                                className={`project-progress-fill ${fillCls}`}
                                                style={{ width: `${pj.pct}%` }}
                                            ></div>
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <p style={{ color: "#64748b", padding: "16px 0", textAlign: "center" }}>
                                {searchQuery.trim() ? `No projects matched "${searchQuery}".` : "No projects posted yet."}
                            </p>
                        )}
                    </div>
                </div>

                {/* RECENT TRANSACTIONS */}
                <div className="analytics-card transactions-card">
                    <div className="analytics-header">
                        <div>
                            <h2>Recent Transactions</h2>
                            <p>Verified Razorpay payments made by you</p>
                        </div>
                    </div>

                    <div className="transaction-list">
                        {loadingPayments ? (
                            <LoadingScreen
                                variant="inline"
                                title="Loading Financial Data..."
                                subtitle="Calculating transaction overview and milestones"
                            />
                        ) : transactionList.length > 0 ? (
                            transactionList.map((tx, idx) => {
                                const isPending = (tx.status || "").toLowerCase() === "pending";
                                return (
                                    <div
                                        className="transaction-item"
                                        key={tx.id || idx}
                                        style={{ cursor: "pointer" }}
                                        onClick={() => navigate("/app/payments")}
                                    >
                                        <div className={`transaction-icon ${isPending ? "pending-icon" : ""}`}>
                                            <i className={`fa-solid ${isPending ? "fa-clock" : "fa-arrow-up"}`}></i>
                                        </div>

                                        <div className="transaction-info">
                                            <strong>{tx.title}</strong>
                                            <span>{isPending ? "Payment pending" : `Paid to ${tx.party}`}</span>
                                        </div>

                                        <div className="transaction-price">
                                            <strong>
                                                {isPending ? "" : "-"}₹{tx.amount.toLocaleString("en-IN")}
                                            </strong>
                                            <span>{isPending ? "Pending" : formatTxDate(tx.date)}</span>
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <div style={{ padding: "28px 16px", textAlign: "center", color: "#64748b" }}>
                                <i className="fa-solid fa-receipt" style={{ fontSize: "24px", color: "#94a3b8", display: "block", marginBottom: "8px" }}></i>
                                <p style={{ margin: "0 0 6px", fontWeight: 500 }}>
                                    {searchQuery.trim() ? `No transactions matched "${searchQuery}".` : "No payments disbursed yet"}
                                </p>
                                <small>Payments made from Project Details or Payments will appear here automatically.</small>
                            </div>
                        )}
                    </div>
                </div>
            </section>
        </main>
    );
}
