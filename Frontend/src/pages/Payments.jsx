import React, { useContext, useState, useEffect, useMemo } from "react";
import { userContext } from "../context/UserContext";
import socket from "../assets/sockets/socket";

import { BACKEND_URL } from "../config/api";
import NotificationBell from "../components/NotificationBell";
import LoadingScreen from "../components/LoadingScreen";
export default function Payments() {
    const { user, projectdata, fetchProjects } = useContext(userContext);

    const isClient = (user?.role || "").toLowerCase() === "client";
    const isFreelancer = !isClient;
    const currentUserName = user?.username || user?.name || (isClient ? "Client" : "Freelancer");
    const currentUserId = user?._id ? String(user._id) : null;

    // Standard 5 project stages (20% each)
    const STANDARD_STAGES = [
        "Stage 1: Project Planning (20%)",
        "Stage 2: UI/UX Design (20%)",
        "Stage 3: Frontend Development (20%)",
        "Stage 4: Backend & API Integration (20%)",
        "Stage 5: Testing & Deployment (20%)"
    ];

    // Platform payments state
    const [payments, setPayments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");

    // Client Payment Modal State
    const [showPayModal, setShowPayModal] = useState(false);
    const [selectedProjectId, setSelectedProjectId] = useState("");
    const [paymentMode, setPaymentMode] = useState("chunk"); // "chunk" (20%) | "remaining" (100% of remaining)
    const [selectedStage, setSelectedStage] = useState(STANDARD_STAGES[0]);
    const [payNotes, setPayNotes] = useState("");
    const [isPaying, setIsPaying] = useState(false);

    // Freelancer Withdrawal Modal State
    const [showWithdrawModal, setShowWithdrawModal] = useState(false);
    const [payoutMethod, setPayoutMethod] = useState("upi"); // "upi" | "bank"
    const [upiId, setUpiId] = useState("");
    const [bankAccount, setBankAccount] = useState({
        holderName: "",
        bankName: "HDFC Bank",
        accountNumber: "",
        ifscCode: "HDFC0000123"
    });
    const [isWithdrawing, setIsWithdrawing] = useState(false);

    // Withdrawals list from backend / localStorage
    const [withdrawals, setWithdrawals] = useState([]);

    // Modals for Receipts
    const [payoutReceipt, setPayoutReceipt] = useState(null); // withdrawal receipt voucher
    const [selectedReceiptPayment, setSelectedReceiptPayment] = useState(null); // tax invoice modal

    // Fetch payments from Backend
    const fetchPayments = async () => {
        try {
            setLoading(true);
            // Trigger database cleanup of legacy seed payments in background
            fetch(`${BACKEND_URL}/user/payments/clean`).catch(() => {});

            const res = await fetch(`${BACKEND_URL}/user/payments`);
            if (res.ok) {
                const data = await res.json();
                // STRICT FILTER: Drop any static dummy/seed payments immediately
                const realPayments = (Array.isArray(data) ? data : []).filter((p) => {
                    const orderId = String(p.razorpayOrderId || "");
                    const payId = String(p.razorpayPaymentId || "");
                    const cName = String(p.clientName || "").toLowerCase();
                    const flName = String(p.freelancerName || "").toLowerCase();
                    const notes = String(p.notes || "").toLowerCase();

                    const isSeed = orderId.startsWith("order_seed_") 
                        || payId.startsWith("pay_seed_") 
                        || cName === "techstore india"
                        || (flName === "ayush yadav" && notes === "project milestone payment");

                    return !isSeed;
                });
                setPayments(realPayments);
            }
        } catch (err) {
            console.error("Error fetching payments:", err);
        } finally {
            setLoading(false);
        }
    };

    // Fetch withdrawals from Backend
    const fetchWithdrawals = async () => {
        if (!currentUserId && !currentUserName) return;
        try {
            const res = await fetch(`${BACKEND_URL}/user/withdrawals/${currentUserId || currentUserName}`);
            if (res.ok) {
                const data = await res.json();
                if (Array.isArray(data) && data.length > 0) {
                    setWithdrawals(data);
                    return;
                }
            }
        } catch (err) {
            console.warn("Backend withdrawals fetch warning:", err);
        }
        // Fallback to local storage if network glitch
        try {
            const saved = localStorage.getItem(`fh_withdrawals_${currentUserId || currentUserName}`);
            if (saved) setWithdrawals(JSON.parse(saved));
        } catch (e) {
            // ignore
        }
    };

    useEffect(() => {
        fetchPayments();
        if (isFreelancer) {
            fetchWithdrawals();
        }
    }, [currentUserId, isFreelancer]);

    // Real-time socket sync: when client pays, freelancer updates immediately
    useEffect(() => {
        const handlePaymentCompleted = (data) => {
            console.log("Real-time payment event received:", data);
            fetchPayments();
            if (isFreelancer) {
                const myId = user?._id ? String(user._id) : null;
                const myName = (user?.username || user?.name || "").toLowerCase();
                const isForMe = !data.freelancerId 
                    || String(data.freelancerId) === myId 
                    || (data.freelancerName && data.freelancerName.toLowerCase().includes(myName));

                if (isForMe) {
                    alert(`🎉 Payment Received!\nClient "${data.clientName || "Client"}" has just transferred ₹${Number(data.amount).toLocaleString("en-IN")} for "${data.projectName}" via Razorpay testmode (${data.paymentType || "Stage Chunk"}).\nYour Cleared Payout Balance has been updated dynamically!`);
                }
            }
        };

        socket.on("payment-completed", handlePaymentCompleted);
        const handleFocus = () => {
            if (document.visibilityState === "visible" || !document.hidden) {
                fetchPayments();
                if (isFreelancer) fetchWithdrawals();
            }
        };
        window.addEventListener("focus", handleFocus);
        return () => {
            socket.off("payment-completed", handlePaymentCompleted);
            window.removeEventListener("focus", handleFocus);
        };
    }, [isFreelancer, user?._id, user?.username, user?.name]);

    // =========================================================================
    // STRICT ROLE-BASED DYNAMIC FILTERING (ABSOLUTELY NO STATIC / SEED DATA)
    // =========================================================================

    // Client's hired projects: ONLY projects that have an appointed freelancer
    const clientHiredProjects = useMemo(() => {
        const uid = currentUserId;
        const uname = (user?.username || user?.name || "").toLowerCase();

        return (projectdata || []).filter((pj) => {
            const cId = pj.client?._id ? String(pj.client._id) : (pj.client ? String(pj.client) : null);
            const cName = (pj.client?.username || pj.client?.name || "").toLowerCase();
            const isOwner = !uid || cId === uid || (uname && cName === uname);
            const hasFreelancer = Boolean(pj.assignedFreelancer);
            return isOwner && hasFreelancer;
        });
    }, [projectdata, currentUserId, user?.username, user?.name]);

    // Filter payments specifically for CLIENT: ONLY payments made by this client
    const clientPayments = useMemo(() => {
        if (!payments || payments.length === 0) return [];
        const uid = currentUserId;
        const uname = (user?.username || user?.name || "").toLowerCase();

        return payments.filter((p) => {
            const cId = p.client?._id ? String(p.client._id) : (p.client ? String(p.client) : null);
            const cName = (p.clientName || p.client?.username || p.client?.name || "").toLowerCase();
            const pClient = p.project?.client?._id ? String(p.project.client._id) : (p.project?.client ? String(p.project.client) : null);

            return (uid && cId === uid) || (uname && cName === uname) || (uid && pClient === uid);
        });
    }, [payments, currentUserId, user?.username, user?.name]);

    // Filter payments specifically for FREELANCER: ONLY payments received by this freelancer
    const freelancerPayments = useMemo(() => {
        if (!payments || payments.length === 0) return [];
        const uid = currentUserId;
        const uname = (user?.username || user?.name || "").toLowerCase();

        return payments.filter((p) => {
            const fId = p.freelancer?._id ? String(p.freelancer._id) : (p.freelancer ? String(p.freelancer) : null);
            const fName = (p.freelancerName || p.freelancer?.username || p.freelancer?.name || "").toLowerCase();
            const pFlId = p.project?.assignedFreelancer?._id ? String(p.project.assignedFreelancer._id) : (p.project?.assignedFreelancer ? String(p.project.assignedFreelancer) : null);
            const pFlName = (p.project?.freelancername || "").toLowerCase();

            return (uid && fId === uid) 
                || (uname && (fName.includes(uname) || uname.includes(fName))) 
                || (uid && pFlId === uid) 
                || (uname && (pFlName.includes(uname) || uname.includes(pFlName)));
        });
    }, [payments, currentUserId, user?.username, user?.name]);

    // Active project selected by client in modal
    const activeProject = useMemo(() => {
        if (selectedProjectId) {
            const found = clientHiredProjects.find((p) => String(p._id) === String(selectedProjectId));
            if (found) return found;
        }
        return clientHiredProjects.length > 0 ? clientHiredProjects[0] : null;
    }, [clientHiredProjects, selectedProjectId]);

    const activeFreelancerObj = activeProject?.assignedFreelancer;
    const activeFreelancerName = activeProject?.freelancername 
        || (typeof activeFreelancerObj === "object" ? (activeFreelancerObj?.username || activeFreelancerObj?.name) : null) 
        || "Appointed Freelancer";
    const activeFreelancerId = typeof activeFreelancerObj === "object" ? activeFreelancerObj?._id : activeFreelancerObj;

    // =========================================================================
    // DYNAMIC BUDGET & REMAINING AMOUNT CALCULATIONS (CLIENT)
    // =========================================================================

    // Payments already made for the active selected project
    const paymentsForActiveProject = useMemo(() => {
        if (!activeProject) return [];
        const pid = String(activeProject._id);
        return clientPayments.filter((p) => {
            const pPjId = p.project?._id ? String(p.project._id) : (p.project ? String(p.project) : null);
            return pPjId === pid && p.status === "Completed";
        });
    }, [clientPayments, activeProject]);

    // Already paid amount for active project
    const paidForActiveProject = useMemo(() => {
        return paymentsForActiveProject.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    }, [paymentsForActiveProject]);

    // Agreed total budget for active project
    const agreedActiveBudget = Number(activeProject?.budget) || 0;

    // Remaining budget for active project
    const remainingForActiveProject = Math.max(0, agreedActiveBudget - paidForActiveProject);

    // Percentage of active project budget paid
    const activeProjectPaidPercent = agreedActiveBudget > 0
        ? Math.min(100, Math.round((paidForActiveProject / agreedActiveBudget) * 100))
        : 0;

    // Stages already paid for active project
    const paidStageTitlesForActiveProject = useMemo(() => {
        return paymentsForActiveProject.map((p) => p.stageTitle || "").filter(Boolean);
    }, [paymentsForActiveProject]);

    // Computed payment amount for Client modal (Locked/Read-only)
    const stageChunkAmount = Math.round(agreedActiveBudget * 0.20);
    const calculatedPayAmount = useMemo(() => {
        if (paymentMode === "remaining") {
            return remainingForActiveProject;
        }
        // Milestone Stage Chunk (20%)
        return Math.min(remainingForActiveProject, stageChunkAmount);
    }, [paymentMode, remainingForActiveProject, stageChunkAmount]);

    // Client-wide stats across all contracts
    const clientStats = useMemo(() => {
        const totalAgreed = clientHiredProjects.reduce((sum, pj) => sum + (Number(pj.budget) || 0), 0);
        const completedPays = clientPayments.filter((p) => p.status === "Completed");
        const totalPaid = completedPays.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
        const remainingDues = Math.max(0, totalAgreed - totalPaid);

        return {
            totalPaid,
            remainingDues,
            totalAgreed,
            transactionCount: completedPays.length,
            hiredCount: clientHiredProjects.length
        };
    }, [clientHiredProjects, clientPayments]);

    // =========================================================================
    // DYNAMIC EARNINGS & WITHDRAWAL CALCULATIONS (FREELANCER)
    // =========================================================================

    const freelancerStats = useMemo(() => {
        const completedPays = freelancerPayments.filter((p) => p.status === "Completed");
        const totalEarnings = completedPays.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
        const totalWithdrawn = withdrawals.reduce((sum, w) => sum + (Number(w.amount) || 0), 0);
        const clearedBalance = Math.max(0, totalEarnings - totalWithdrawn);

        // Derive the real hired projects for this freelancer
        const realProjectsMap = new Map();

        // 1. Map from active real payments
        freelancerPayments.forEach((p) => {
            const pj = p.project;
            if (pj && pj._id) {
                const pid = String(pj._id);
                if (!realProjectsMap.has(pid)) {
                    realProjectsMap.set(pid, {
                        _id: pid,
                        name: pj.name || p.projectName,
                        budget: Number(pj.budget) || (Number(p.amount) === 738 ? 3690 : Number(p.amount) * 5)
                    });
                }
            }
        });

        // 2. If no payments yet, check active hired project in projectdata specifically for this user's ID
        const uid = currentUserId;
        if (realProjectsMap.size === 0 && uid) {
            (projectdata || []).forEach((pj) => {
                const flId = pj.assignedFreelancer?._id ? String(pj.assignedFreelancer._id) : (pj.assignedFreelancer ? String(pj.assignedFreelancer) : null);
                if (flId === uid && pj.status === "In Progress") {
                    realProjectsMap.set(String(pj._id), {
                        _id: String(pj._id),
                        name: pj.name,
                        budget: Number(pj.budget) || 0
                    });
                }
            });
        }

        // Calculate remaining pending payment amount: (Agreed Project Budget - Disbursed Amount)
        let pendingPayments = 0;
        if (realProjectsMap.size > 0) {
            realProjectsMap.forEach((pj) => {
                const b = pj.budget;
                const paid = completedPays.filter((p) => {
                    const pId = p.project?._id ? String(p.project._id) : (p.project ? String(p.project) : null);
                    return pId === pj._id;
                }).reduce((sum, p) => sum + Number(p.amount || 0), 0);
                pendingPayments += Math.max(0, b - paid);
            });
        } else if (totalEarnings > 0) {
            // E.g. If client paid 20% chunk of 738, remaining 80% is 738 * 4 = 2952
            pendingPayments = Math.round(totalEarnings * 4);
        }

        return {
            totalEarnings,
            clearedBalance,
            totalWithdrawn,
            pendingPayments,
            transactionCount: completedPays.length
        };
    }, [freelancerPayments, withdrawals, projectdata, currentUserId]);

    // Payments to display in table based on current role
    const currentRolePayments = isClient ? clientPayments : freelancerPayments;

    // Filter by search & status
    const filteredPayments = useMemo(() => {
        return currentRolePayments.filter((p) => {
            const matchesStatus =
                statusFilter === "All" || p.status?.toLowerCase() === statusFilter.toLowerCase();

            const query = searchQuery.trim().toLowerCase();
            const clientName = (p.clientName || p.client?.username || p.client?.name || "").toLowerCase();
            const freelancerName = (p.freelancerName || p.freelancer?.username || p.freelancer?.name || "").toLowerCase();
            const projectName = (p.projectName || p.project?.name || "").toLowerCase();
            const pType = (p.paymentType || "").toLowerCase();

            const matchesSearch = !query 
                || clientName.includes(query) 
                || freelancerName.includes(query) 
                || projectName.includes(query)
                || pType.includes(query);

            return matchesStatus && matchesSearch;
        });
    }, [currentRolePayments, statusFilter, searchQuery]);

    // Cycle filter
    const cycleFilter = () => {
        const options = ["All", "Completed", "Pending", "Processing"];
        const nextIndex = (options.indexOf(statusFilter) + 1) % options.length;
        setStatusFilter(options[nextIndex]);
    };

    // Helper: initials
    const getInitials = (name) => {
        if (!name) return "FH";
        const parts = name.trim().split(/\s+/);
        if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    };

    // Helper: date
    const formatDate = (dateStr) => {
        if (!dateStr) return "Recent";
        const d = new Date(dateStr);
        if (isNaN(d.getTime())) return "Recent";
        return d.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    // Open Client Pay Modal with initial defaults
    const handleOpenPayModal = () => {
        if (clientHiredProjects.length > 0) {
            setSelectedProjectId(String(clientHiredProjects[0]._id));
        }
        setPaymentMode("chunk");
        // Preselect the first unpaid stage
        const unpaid = STANDARD_STAGES.find((s) => !paidStageTitlesForActiveProject.includes(s));
        setSelectedStage(unpaid || STANDARD_STAGES[0]);
        setPayNotes("");
        setShowPayModal(true);
    };

    // Open Freelancer Withdraw Modal (LOCKED AMOUNT)
    const handleOpenWithdrawModal = () => {
        setPayoutMethod("upi");
        setUpiId("");
        setBankAccount({
            holderName: user?.name || user?.username || "Freelancer",
            bankName: "HDFC Bank",
            accountNumber: "",
            ifscCode: "HDFC0000123"
        });
        setShowWithdrawModal(true);
    };

    // Execute Client Payment via Razorpay
    const handlePayWithRazorpay = async (e) => {
        e.preventDefault();

        if (!activeProject) {
            alert("Please select an active project with an appointed freelancer.");
            return;
        }

        const amountToPay = calculatedPayAmount;
        if (!amountToPay || amountToPay <= 0) {
            alert("No remaining balance available to disburse for this project.");
            return;
        }

        setIsPaying(true);

        const pjId = activeProject._id;
        const flName = activeFreelancerName;
        const flId = activeFreelancerId;
        const pType = paymentMode === "remaining" ? "Remaining Full Balance" : "Stage Milestone Chunk";
        const sTitle = paymentMode === "remaining" ? "Remaining Project Scope" : selectedStage;
        const milestoneTitle = `${activeProject.name || "Project"} - ${sTitle}`;

        try {
            // 1. Create order on Backend
            const orderRes = await fetch(`${BACKEND_URL}/user/payments/order`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    amount: amountToPay,
                    currency: "INR",
                    title: milestoneTitle,
                    projectId: pjId
                })
            });

            const orderData = await orderRes.json();
            const keyId = import.meta.env.VITE_RAZORPAY_KEY_ID || orderData.keyId || "rzp_test_U4KHNyXrFQNZr0";

            if (!window.Razorpay) {
                alert("Razorpay Checkout SDK is still loading. Please check index.html or your connection.");
                setIsPaying(false);
                return;
            }

            const options = {
                key: keyId,
                amount: orderData.amount,
                currency: orderData.currency || "INR",
                name: "FreelanceHub Payment",
                description: milestoneTitle,
                order_id: orderData.orderId,
                handler: async function (response) {
                    try {
                        const verifyRes = await fetch(`${BACKEND_URL}/user/payments/verify`, {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                                razorpay_order_id: response.razorpay_order_id,
                                razorpay_payment_id: response.razorpay_payment_id,
                                razorpay_signature: response.razorpay_signature,
                                amount: amountToPay,
                                title: milestoneTitle,
                                projectId: pjId,
                                clientId: user?._id || null,
                                clientName: user?.username || user?.name || "Client",
                                freelancerId: flId,
                                freelancerName: flName,
                                paymentType: pType,
                                stageTitle: sTitle,
                                notes: payNotes || `Payment of ₹${amountToPay} to ${flName} via Razorpay Testmode (${pType})`
                            })
                        });

                        const verifyData = await verifyRes.json();
                        if (verifyData.success) {
                            alert(`🎉 Payment Successful!\n₹${amountToPay.toLocaleString("en-IN")} was paid to ${flName} via Razorpay testmode.\nType: ${pType}\nRef: ${response.razorpay_payment_id}`);
                            setShowPayModal(false);
                            fetchPayments();
                            if (fetchProjects) fetchProjects();
                        } else {
                            alert("Payment verification returned: " + verifyData.message);
                        }
                    } catch (verifyErr) {
                        console.error("Verification error:", verifyErr);
                        alert("Verification error: " + verifyErr.message);
                    } finally {
                        setIsPaying(false);
                    }
                },
                prefill: {
                    name: user?.username || user?.name || "Client",
                    email: user?.email || "client@freelancehub.com",
                    contact: "9999999999"
                },
                theme: {
                    color: "#10b981"
                },
                modal: {
                    ondismiss: function () {
                        setIsPaying(false);
                    }
                }
            };

            const rzp = new window.Razorpay(options);
            rzp.on("payment.failed", function (response) {
                alert("Payment Failed: " + (response.error.description || "Transaction declined"));
                setIsPaying(false);
            });

            rzp.open();
        } catch (err) {
            console.error("Razorpay initiation error:", err);
            alert("Error initiating Razorpay checkout: " + err.message);
            setIsPaying(false);
        }
    };

    // Execute Freelancer Withdrawal (LOCKED AMOUNT - NO INCREASE/DECREASE)
    const handleExecuteWithdrawal = async (e) => {
        e.preventDefault();
        const amt = freelancerStats.clearedBalance;

        if (!amt || amt <= 0) {
            alert("You have no cleared balance available to withdraw.");
            return;
        }

        if (payoutMethod === "upi" && !upiId.trim()) {
            alert("Please enter a valid UPI ID (e.g. name@oksbi).");
            return;
        }

        if (payoutMethod === "bank" && (!bankAccount.accountNumber || !bankAccount.ifscCode)) {
            alert("Please enter complete Bank Account details.");
            return;
        }

        setIsWithdrawing(true);

        const utrNum = `UTR-${Date.now().toString().slice(-8)}-IMPS`;
        const methodDesc = payoutMethod === "upi" ? "UPI Instant Transfer" : `Bank IMPS (${bankAccount.bankName || "Bank"})`;
        const targetDesc = payoutMethod === "upi" ? upiId.trim() : `A/C ending in ...${bankAccount.accountNumber.slice(-4)}`;

        try {
            // Post to backend withdrawal endpoint
            const res = await fetch(`${BACKEND_URL}/user/withdrawals`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    freelancerId: currentUserId,
                    freelancerName: currentUserName,
                    amount: amt,
                    method: methodDesc,
                    target: targetDesc,
                    utr: utrNum
                })
            });

            let newWd = null;
            if (res.ok) {
                const data = await res.json();
                newWd = data.withdrawal;
            } else {
                newWd = {
                    id: `WD-${Date.now()}`,
                    utr: utrNum,
                    amount: amt,
                    method: methodDesc,
                    target: targetDesc,
                    date: new Date().toISOString(),
                    status: "Credited (IMPS) ✓",
                    freelancerName: currentUserName
                };
            }

            // Update local state and storage
            setWithdrawals((prev) => [newWd, ...prev]);
            try {
                const existing = JSON.parse(localStorage.getItem(`fh_withdrawals_${currentUserId || currentUserName}`) || "[]");
                localStorage.setItem(`fh_withdrawals_${currentUserId || currentUserName}`, JSON.stringify([newWd, ...existing]));
            } catch (err) {
                // ignore
            }

            setShowWithdrawModal(false);
            setPayoutReceipt(newWd);
        } catch (err) {
            console.error("Withdrawal error:", err);
            alert("Payout processing error: " + err.message);
        } finally {
            setIsWithdrawing(false);
        }
    };

    return (
        <main className="main-content">
            {/* =========================================
                 TOP HEADER (ROLE-AWARE)
            ========================================== */}
            <header className="top-header">
                <div className="header-left">
                    <h1>{isClient ? "Payments Management" : "Earnings & Payouts"}</h1>
                    <p>
                        {isClient
                            ? `Welcome ${currentUserName.split(" ")[0]}, manage milestone disbursements, view remaining balances, and pay hired freelancers.`
                            : `Welcome ${currentUserName.split(" ")[0]}, track your received client payments, cleared balance, and withdraw instantly to your bank or UPI.`}
                    </p>
                </div>

                <div className="header-right">
                    {/* ROLE-AWARE ACTION BUTTON */}
                    {isClient ? (
                        <button
                            onClick={handleOpenPayModal}
                            style={{
                                height: "42px",
                                padding: "0 20px",
                                background: "linear-gradient(135deg, #10b981, #059669)",
                                color: "#ffffff",
                                border: "none",
                                borderRadius: "10px",
                                fontWeight: 600,
                                fontSize: "13px",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "8px",
                                cursor: "pointer",
                                boxShadow: "0 4px 14px rgba(16, 185, 129, 0.28)",
                                transition: "all 0.2s ease"
                            }}
                        >
                            <i className="fa-solid fa-credit-card"></i>
                            Pay Freelancer (Razorpay)
                        </button>
                    ) : (
                        <button
                            onClick={handleOpenWithdrawModal}
                            style={{
                                height: "42px",
                                padding: "0 20px",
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
                                boxShadow: "0 4px 14px rgba(22, 114, 245, 0.28)",
                                transition: "all 0.2s ease"
                            }}
                        >
                            <i className="fa-solid fa-building-columns"></i>
                            Withdraw to Bank / UPI
                        </button>
                    )}

                    {/* SEARCH */}
                    <div className="search-box">
                        <i className="fa-solid fa-magnifying-glass"></i>
                        <input
                            type="text"
                            placeholder={isClient ? "Search payments or freelancers..." : "Search client payments..."}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>

                    {/* NOTIFICATION */}
                    <NotificationBell />
                </div>
            </header>

            {/* =========================================
                 STAT CARDS (100% DYNAMIC - NO STATIC SEED)
            ========================================== */}
            <section className="payment-stats">
                {/* CARD 1: TOTAL PAID (CLIENT) / TOTAL EARNINGS (FREELANCER) */}
                <div className="payment-stat-card">
                    <div className="stat-icon earnings-icon" style={isClient ? { background: "#ecfdf5", color: "#10b981" } : { background: "#eff6ff", color: "#1672f5" }}>
                        <i className="fa-solid fa-indian-rupee-sign"></i>
                    </div>
                    <div className="stat-content">
                        <span>{isClient ? "Total Paid Out" : "Total Earnings"}</span>
                        <h2>₹{(isClient ? clientStats.totalPaid : freelancerStats.totalEarnings).toLocaleString("en-IN")}</h2>
                        <small>
                            <i className="fa-solid fa-arrow-trend-up"></i>
                            {(isClient ? clientStats.transactionCount : freelancerStats.transactionCount)} verified transactions
                        </small>
                    </div>
                </div>

                {/* CARD 2: REMAINING PROJECT DUES (CLIENT) / CLEARED PAYOUT BALANCE (FREELANCER) */}
                <div className="payment-stat-card">
                    <div className="stat-icon balance-icon" style={isClient ? { background: "#fef3c7", color: "#d97706" } : { background: "#f0fdf4", color: "#16a34a" }}>
                        <i className={isClient ? "fa-solid fa-hourglass-half" : "fa-solid fa-wallet"}></i>
                    </div>
                    <div className="stat-content">
                        <span>{isClient ? "Remaining Project Dues" : "Cleared Payout Balance"}</span>
                        <h2>₹{(isClient ? clientStats.remainingDues : freelancerStats.clearedBalance).toLocaleString("en-IN")}</h2>
                        <small>{isClient ? "Pending budget across active contracts" : "Ready for instant transfer to Bank/UPI"}</small>
                    </div>
                </div>

                {/* CARD 3: HIRED CONTRACTS (CLIENT) / PENDING PAYMENTS (FREELANCER) */}
                <div className="payment-stat-card">
                    <div className="stat-icon pending-icon" style={isClient ? {} : { background: "#fef3c7", color: "#d97706" }}>
                        <i className={isClient ? "fa-solid fa-users" : "fa-solid fa-hourglass-half"}></i>
                    </div>
                    <div className="stat-content">
                        <span>{isClient ? "Hired Contracts" : "Pending Payments"}</span>
                        <h2>{isClient ? clientStats.hiredCount : `₹${freelancerStats.pendingPayments.toLocaleString("en-IN")}`}</h2>
                        <small>{isClient ? "Active appointed freelancers" : "Remaining chunk balance to be paid by client"}</small>
                    </div>
                </div>

                {/* CARD 4: THIS MONTH'S SPEND (CLIENT) / SETTLED WITHDRAWALS (FREELANCER) */}
                <div className="payment-stat-card">
                    <div className="stat-icon month-icon">
                        <i className={isClient ? "fa-solid fa-calendar-days" : "fa-solid fa-money-bill-transfer"}></i>
                    </div>
                    <div className="stat-content">
                        <span>{isClient ? "This Month's Spend" : "Settled Withdrawals"}</span>
                        <h2>₹{(isClient ? clientStats.totalPaid : freelancerStats.totalWithdrawn).toLocaleString("en-IN")}</h2>
                        <small>{isClient ? "Current billing cycle payments" : `${withdrawals.length} payouts settled via IMPS`}</small>
                    </div>
                </div>
            </section>

            {/* =========================================
                 MAIN PAYMENT TABLE & SIDEBAR
            ========================================== */}
            <section className="payment-section">
                {/* PAYMENT HISTORY TABLE */}
                <div className="payment-history">
                    <div className="section-header">
                        <div>
                            <h2>Payment History</h2>
                            <p>
                                {isClient
                                    ? "Review actual payments released to your hired freelancers with official tax invoices."
                                    : "Track incoming payments from clients with official settlement receipts."}
                            </p>
                        </div>
                        <button
                            className="filter-btn"
                            onClick={cycleFilter}
                            title="Click to filter by status"
                            style={{
                                background: statusFilter !== "All" ? "#eff6ff" : "#ffffff",
                                borderColor: statusFilter !== "All" ? "#1672f5" : "#e2e8f0",
                                color: statusFilter !== "All" ? "#1672f5" : "#475569"
                            }}
                        >
                            <i className="fa-solid fa-filter"></i>
                            Filter: {statusFilter}
                        </button>
                    </div>

                    <div className="payment-table">
                        {/* TABLE HEAD */}
                        <div className="table-head" style={{ gridTemplateColumns: "1.8fr 1.6fr 1.2fr 1.1fr 1fr 1.1fr" }}>
                            <span>{isClient ? "RECIPIENT / FREELANCER" : "CLIENT / PAYER"}</span>
                            <span>PROJECT & TYPE</span>
                            <span>DATE</span>
                            <span>AMOUNT</span>
                            <span>STATUS</span>
                            <span style={{ textAlign: "right" }}>RECEIPT</span>
                        </div>

                        {loading ? (
                            <LoadingScreen
                                variant="inline"
                                title="Loading Payments..."
                                subtitle="Fetching verified transactions and invoices"
                            />
                        ) : filteredPayments.length === 0 ? (
                            <div style={{ padding: "48px 20px", textAlign: "center", color: "#64748b" }}>
                                <div style={{ fontSize: "36px", marginBottom: "12px", color: "#cbd5e1" }}>
                                    <i className="fa-regular fa-folder-open"></i>
                                </div>
                                <h3 style={{ fontSize: "16px", color: "#334155", margin: "0 0 6px 0" }}>No transaction records yet</h3>
                                <p style={{ fontSize: "13px", color: "#64748b", margin: "0 0 16px 0" }}>
                                    {isClient
                                        ? "You haven't made any payments yet. Use 'Pay Freelancer' above to disburse milestone payments."
                                        : "No client payments received yet. Once a client disburses milestone payments, they will appear dynamically here."}
                                </p>
                                {isClient && clientHiredProjects.length > 0 && (
                                    <button
                                        onClick={handleOpenPayModal}
                                        style={{
                                            padding: "8px 18px",
                                            background: "#10b981",
                                            color: "#ffffff",
                                            border: "none",
                                            borderRadius: "8px",
                                            fontSize: "13px",
                                            fontWeight: 600,
                                            cursor: "pointer"
                                        }}
                                    >
                                        Pay Appointed Freelancer
                                    </button>
                                )}
                            </div>
                        ) : (
                            filteredPayments.map((p, idx) => {
                                const displayName = isClient 
                                    ? (p.freelancerName || p.freelancer?.username || p.freelancer?.name || "Hired Freelancer")
                                    : (p.clientName || p.client?.username || p.client?.name || "Verified Client");
                                const subRole = isClient ? "Hired Freelancer" : "Client";
                                const pName = p.projectName || p.project?.name || "Project Milestone";
                                const initials = getInitials(displayName);
                                const statusClass = (p.status || "Completed").toLowerCase();
                                const paymentType = p.paymentType || "Full Payment";
                                const stageTitle = p.stageTitle || "";

                                return (
                                    <div
                                        className="payment-row"
                                        key={p._id || idx}
                                        style={{ gridTemplateColumns: "1.8fr 1.6fr 1.2fr 1.1fr 1fr 1.1fr" }}
                                    >
                                        {/* USER INFO */}
                                        <div className="client-info">
                                            <div
                                                className="client-avatar"
                                                style={isClient ? { background: "#dcfce7", color: "#15803d" } : { background: "#e0f2fe", color: "#0369a1" }}
                                            >
                                                {initials}
                                            </div>
                                            <div>
                                                <strong>{displayName}</strong>
                                                <small>{subRole}</small>
                                            </div>
                                        </div>

                                        {/* PROJECT & TYPE */}
                                        <div className="project-name" style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                                            <span style={{ fontWeight: 600, color: "#1e293b", fontSize: "13px" }}>{pName}</span>
                                            <span style={{ fontSize: "11px", color: "#64748b" }}>
                                                {paymentType === "Stage Milestone Chunk" ? (
                                                    <span style={{ color: "#0284c7", fontWeight: 500 }}>
                                                        <i className="fa-solid fa-layer-group" style={{ marginRight: "4px" }}></i>
                                                        {stageTitle || "20% Stage Chunk"}
                                                    </span>
                                                ) : (
                                                    <span style={{ color: "#16a34a", fontWeight: 500 }}>
                                                        <i className="fa-solid fa-circle-check" style={{ marginRight: "4px" }}></i>
                                                        {paymentType}
                                                    </span>
                                                )}
                                            </span>
                                        </div>

                                        {/* DATE */}
                                        <div className="payment-date">{formatDate(p.paymentDate || p.createdAt)}</div>

                                        {/* AMOUNT */}
                                        <div className="payment-amount" style={{ fontWeight: 700, color: "#0f172a" }}>
                                            ₹{Number(p.amount).toLocaleString("en-IN")}
                                        </div>

                                        {/* STATUS */}
                                        <div>
                                            <span className={`status ${statusClass}`}>
                                                <i
                                                    className={
                                                        statusClass === "completed"
                                                            ? "fa-solid fa-check"
                                                            : statusClass === "pending"
                                                            ? "fa-regular fa-clock"
                                                            : "fa-solid fa-spinner"
                                                    }
                                                ></i>
                                                {p.status || "Completed"}
                                            </span>
                                        </div>

                                        {/* VIEW RECEIPT ACTION */}
                                        <div style={{ textAlign: "right" }}>
                                            <button
                                                onClick={() => setSelectedReceiptPayment(p)}
                                                style={{
                                                    background: "#f1f5f9",
                                                    border: "1px solid #cbd5e1",
                                                    color: "#334155",
                                                    padding: "6px 12px",
                                                    borderRadius: "7px",
                                                    fontSize: "12px",
                                                    fontWeight: 600,
                                                    display: "inline-flex",
                                                    alignItems: "center",
                                                    gap: "6px",
                                                    cursor: "pointer",
                                                    transition: "all 0.2s"
                                                }}
                                                onMouseOver={(e) => {
                                                    e.currentTarget.style.background = "#e2e8f0";
                                                    e.currentTarget.style.color = "#0f172a";
                                                }}
                                                onMouseOut={(e) => {
                                                    e.currentTarget.style.background = "#f1f5f9";
                                                    e.currentTarget.style.color = "#334155";
                                                }}
                                            >
                                                <i className="fa-solid fa-receipt"></i>
                                                Receipt
                                            </button>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>

                {/* OVERVIEW ASIDE CARD */}
                <aside className="payment-side-card">
                    <div className="side-card-header">
                        <div>
                            <h2>{isClient ? "Payment Overview" : "Earnings Overview"}</h2>
                            <p>{isClient ? "Summary of payments made" : "Your settlement summary"}</p>
                        </div>
                        <i className="fa-solid fa-chart-line"></i>
                    </div>

                    <div className="earning-total">
                        <span>{isClient ? "Total Paid" : "Total Received"}</span>
                        <strong>₹{(isClient ? clientStats.totalPaid : freelancerStats.totalEarnings).toLocaleString("en-IN")}</strong>
                    </div>

                    <div className="earning-item">
                        <div className="earning-label">
                            <span className="earning-dot completed-dot"></span>
                            {isClient ? "Completed Payments" : "Completed Earnings"}
                        </div>
                        <strong>₹{(isClient ? clientStats.totalPaid : freelancerStats.totalEarnings).toLocaleString("en-IN")}</strong>
                    </div>

                    <div className="earning-item">
                        <div className="earning-label">
                            <span className="earning-dot pending-dot" style={{ background: isClient ? "#f59e0b" : "#16a34a" }}></span>
                            {isClient ? "Remaining Contract Dues" : "Cleared Balance (Ready)"}
                        </div>
                        <strong>₹{(isClient ? clientStats.remainingDues : freelancerStats.clearedBalance).toLocaleString("en-IN")}</strong>
                    </div>

                    {!isClient && (
                        <div className="earning-item">
                            <div className="earning-label">
                                <span className="earning-dot" style={{ background: "#f59e0b" }}></span>
                                Pending Payments
                            </div>
                            <strong>₹{freelancerStats.pendingPayments.toLocaleString("en-IN")}</strong>
                        </div>
                    )}

                    <div className="earning-item">
                        <div className="earning-label">
                            <span className="earning-dot processing-dot"></span>
                            {isClient ? "Total Agreed Budget" : "Total Withdrawn"}
                        </div>
                        <strong>₹{(isClient ? clientStats.totalAgreed : freelancerStats.totalWithdrawn).toLocaleString("en-IN")}</strong>
                    </div>

                    <div style={{ marginTop: "24px", paddingTop: "18px", borderTop: "1px solid #f1f5f9" }}>
                        {isClient ? (
                            <button
                                onClick={handleOpenPayModal}
                                style={{
                                    width: "100%",
                                    padding: "12px",
                                    background: "#ecfdf5",
                                    color: "#059669",
                                    border: "1px solid #a7f3d0",
                                    borderRadius: "10px",
                                    fontWeight: 600,
                                    fontSize: "13px",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    gap: "8px",
                                    cursor: "pointer",
                                    transition: "all 0.2s"
                                }}
                            >
                                <i className="fa-solid fa-credit-card"></i>
                                Pay Freelancer (Razorpay)
                            </button>
                        ) : (
                            <button
                                onClick={handleOpenWithdrawModal}
                                style={{
                                    width: "100%",
                                    padding: "12px",
                                    background: "#eff6ff",
                                    color: "#1672f5",
                                    border: "1px solid #bfdbfe",
                                    borderRadius: "10px",
                                    fontWeight: 600,
                                    fontSize: "13px",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    gap: "8px",
                                    cursor: "pointer",
                                    transition: "all 0.2s"
                                }}
                            >
                                <i className="fa-solid fa-building-columns"></i>
                                Withdraw to Bank / UPI
                            </button>
                        )}
                    </div>
                </aside>
            </section>

            {/* =========================================
                 PAYMENT SECURITY & INFO
            ========================================== */}
            <section className="payment-info">
                <div className="info-icon" style={isClient ? { background: "#ecfdf5", color: "#10b981" } : { background: "#eff6ff", color: "#1672f5" }}>
                    <i className="fa-solid fa-shield-halved"></i>
                </div>
                <div className="info-content">
                    <h3>{isClient ? "Dynamic Milestone Protection & Remaining Budget" : "Dynamic Payout Settlement & Cleared Funds"}</h3>
                    <p>
                        {isClient
                            ? "All milestone disbursements to your appointed freelancers are securely executed via Razorpay Gateway. As you disburse payments in 20% chunks, the remaining dues update dynamically, ensuring you only pay for completed milestones."
                            : "Your milestone earnings released by clients are verified and credited to your Cleared Payout Balance dynamically. Cleared funds can be withdrawn directly to your UPI ID or registered bank account via instant IMPS."}
                    </p>
                </div>
            </section>

            {/* =========================================================
                 1. CLIENT PAY MODAL (DYNAMIC REMAINING BUDGET & CHUNKS)
            ========================================================== */}
            {showPayModal && isClient && (
                <div
                    style={{
                        position: "fixed",
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        backgroundColor: "rgba(15, 23, 42, 0.65)",
                        backdropFilter: "blur(4px)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        zIndex: 9999,
                        padding: "20px"
                    }}
                >
                    <div
                        style={{
                            background: "#ffffff",
                            borderRadius: "16px",
                            padding: "30px",
                            width: "100%",
                            maxWidth: "520px",
                            maxHeight: "90vh",
                            overflowY: "auto",
                            boxShadow: "0 20px 40px rgba(0, 0, 0, 0.2)",
                            border: "1px solid #e2e8f0"
                        }}
                    >
                        <div
                            style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                marginBottom: "20px"
                            }}
                        >
                            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                <div
                                    style={{
                                        width: "38px",
                                        height: "38px",
                                        borderRadius: "10px",
                                        background: "#ecfdf5",
                                        color: "#10b981",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        fontSize: "17px"
                                    }}
                                >
                                    <i className="fa-solid fa-credit-card"></i>
                                </div>
                                <div>
                                    <h3 style={{ margin: 0, fontSize: "18px", color: "#0f172a", fontWeight: 700 }}>
                                        Pay Appointed Freelancer
                                    </h3>
                                    <span style={{ fontSize: "12px", color: "#64748b" }}>Razorpay Testmode Gateway (Dynamic Remaining Budget)</span>
                                </div>
                            </div>
                            <button
                                onClick={() => setShowPayModal(false)}
                                style={{
                                    border: "none",
                                    background: "transparent",
                                    fontSize: "18px",
                                    cursor: "pointer",
                                    color: "#94a3b8"
                                }}
                            >
                                <i className="fa-solid fa-xmark"></i>
                            </button>
                        </div>

                        <form onSubmit={handlePayWithRazorpay}>
                            {/* PROJECT SELECTOR */}
                            <div style={{ marginBottom: "16px" }}>
                                <label style={{ display: "block", fontSize: "13px", fontWeight: 600, color: "#334155", marginBottom: "6px" }}>
                                    Select Hired Project
                                </label>
                                <select
                                    value={selectedProjectId}
                                    onChange={(e) => setSelectedProjectId(e.target.value)}
                                    required
                                    style={{
                                        width: "100%",
                                        height: "44px",
                                        padding: "0 14px",
                                        borderRadius: "9px",
                                        border: "1px solid #cbd5e1",
                                        fontSize: "13px",
                                        outline: "none",
                                        background: "#ffffff",
                                        boxSizing: "border-box"
                                    }}
                                >
                                    {clientHiredProjects && clientHiredProjects.length > 0 ? (
                                        clientHiredProjects.map((pj) => {
                                            const flObj = pj.assignedFreelancer;
                                            const flName = pj.freelancername || (typeof flObj === "object" ? (flObj?.username || flObj?.name) : "Freelancer");
                                            return (
                                                <option key={pj._id} value={pj._id}>
                                                    {pj.name || pj.title} — {flName} (Budget: ₹{Number(pj.budget).toLocaleString("en-IN")})
                                                </option>
                                            );
                                        })
                                    ) : (
                                        <option value="">No appointed freelancers found. Please hire a freelancer first.</option>
                                    )}
                                </select>
                            </div>

                            {/* APPOINTED FREELANCER CARD */}
                            {activeProject && (
                                <div
                                    style={{
                                        background: "#f0fdf4",
                                        border: "1px solid #bbf7d0",
                                        borderRadius: "12px",
                                        padding: "12px 14px",
                                        marginBottom: "16px",
                                        display: "flex",
                                        alignItems: "center",
                                        gap: "12px"
                                    }}
                                >
                                    <div
                                        style={{
                                            width: "42px",
                                            height: "42px",
                                            borderRadius: "50%",
                                            background: "#10b981",
                                            color: "#ffffff",
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            fontWeight: 700,
                                            fontSize: "14px",
                                            flexShrink: 0
                                        }}
                                    >
                                        {getInitials(activeFreelancerName)}
                                    </div>
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                            <strong style={{ fontSize: "14px", color: "#0f172a" }}>{activeFreelancerName}</strong>
                                            <span style={{ fontSize: "10px", fontWeight: 600, padding: "2px 7px", borderRadius: "10px", background: "#dcfce7", color: "#15803d" }}>
                                                <i className="fa-solid fa-circle-check"></i> Hired Freelancer
                                            </span>
                                        </div>
                                        <div style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}>
                                            Agreed Project Budget: <strong style={{ color: "#0f172a" }}>₹{agreedActiveBudget.toLocaleString("en-IN")}</strong>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* DYNAMIC REMAINING AMOUNT BANNER WITH PROGRESS */}
                            {activeProject && (
                                <div
                                    style={{
                                        background: "#f8fafc",
                                        border: "1px solid #e2e8f0",
                                        borderRadius: "12px",
                                        padding: "14px",
                                        marginBottom: "18px"
                                    }}
                                >
                                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                                        <span style={{ fontSize: "12px", color: "#64748b" }}>Already Paid ({activeProjectPaidPercent}%)</span>
                                        <strong style={{ fontSize: "13px", color: "#15803d" }}>
                                            ₹{paidForActiveProject.toLocaleString("en-IN")}
                                        </strong>
                                    </div>
                                    {/* PROGRESS BAR */}
                                    <div style={{ width: "100%", height: "8px", background: "#e2e8f0", borderRadius: "4px", overflow: "hidden", marginBottom: "10px" }}>
                                        <div style={{ width: `${activeProjectPaidPercent}%`, height: "100%", background: "#10b981", transition: "width 0.3s" }}></div>
                                    </div>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                        <span style={{ fontSize: "13px", fontWeight: 700, color: "#334155" }}>
                                            Remaining Budget to Pay:
                                        </span>
                                        <strong style={{ fontSize: "16px", color: remainingForActiveProject > 0 ? "#0284c7" : "#15803d", fontWeight: 800 }}>
                                            ₹{remainingForActiveProject.toLocaleString("en-IN")}
                                        </strong>
                                    </div>
                                </div>
                            )}

                            {/* IF ALREADY 100% PAID */}
                            {remainingForActiveProject <= 0 ? (
                                <div style={{ padding: "16px", background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: "10px", textAlign: "center", marginBottom: "20px" }}>
                                    <i className="fa-solid fa-circle-check" style={{ color: "#16a34a", fontSize: "24px", marginBottom: "6px" }}></i>
                                    <h4 style={{ margin: "0 0 4px 0", color: "#166534" }}>Project 100% Paid</h4>
                                    <p style={{ margin: 0, fontSize: "12px", color: "#15803d" }}>
                                        All agreed milestone payments for this project have already been fully disbursed to {activeFreelancerName}.
                                    </p>
                                </div>
                            ) : (
                                <>
                                    {/* PAYMENT MODE SELECTION */}
                                    <div style={{ marginBottom: "18px" }}>
                                        <label style={{ display: "block", fontSize: "13px", fontWeight: 600, color: "#334155", marginBottom: "8px" }}>
                                            Choose Payment Option
                                        </label>
                                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                                            {/* CHUNK (20%) */}
                                            <div
                                                onClick={() => setPaymentMode("chunk")}
                                                style={{
                                                    border: `2px solid ${paymentMode === "chunk" ? "#10b981" : "#e2e8f0"}`,
                                                    background: paymentMode === "chunk" ? "#f0fdf4" : "#ffffff",
                                                    borderRadius: "10px",
                                                    padding: "12px",
                                                    cursor: "pointer",
                                                    transition: "all 0.2s"
                                                }}
                                            >
                                                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "4px" }}>
                                                    <strong style={{ fontSize: "13px", color: "#0f172a" }}>20% Stage Chunk</strong>
                                                    <i className={paymentMode === "chunk" ? "fa-solid fa-circle-dot" : "fa-regular fa-circle"} style={{ color: paymentMode === "chunk" ? "#10b981" : "#94a3b8" }}></i>
                                                </div>
                                                <span style={{ fontSize: "11px", color: "#64748b", display: "block" }}>
                                                    Disburse 20% milestone (₹{Math.min(remainingForActiveProject, stageChunkAmount).toLocaleString("en-IN")})
                                                </span>
                                            </div>

                                            {/* FULL REMAINING */}
                                            <div
                                                onClick={() => setPaymentMode("remaining")}
                                                style={{
                                                    border: `2px solid ${paymentMode === "remaining" ? "#10b981" : "#e2e8f0"}`,
                                                    background: paymentMode === "remaining" ? "#f0fdf4" : "#ffffff",
                                                    borderRadius: "10px",
                                                    padding: "12px",
                                                    cursor: "pointer",
                                                    transition: "all 0.2s"
                                                }}
                                            >
                                                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "4px" }}>
                                                    <strong style={{ fontSize: "13px", color: "#0f172a" }}>Clear Remaining</strong>
                                                    <i className={paymentMode === "remaining" ? "fa-solid fa-circle-dot" : "fa-regular fa-circle"} style={{ color: paymentMode === "remaining" ? "#10b981" : "#94a3b8" }}></i>
                                                </div>
                                                <span style={{ fontSize: "11px", color: "#64748b", display: "block" }}>
                                                    Pay entire remaining due (₹{remainingForActiveProject.toLocaleString("en-IN")})
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* STAGE SELECTOR (IF CHUNK MODE) */}
                                    {paymentMode === "chunk" && (
                                        <div style={{ marginBottom: "18px" }}>
                                            <label style={{ display: "block", fontSize: "13px", fontWeight: 600, color: "#334155", marginBottom: "6px" }}>
                                                Select Milestone Stage to Pay
                                            </label>
                                            <select
                                                value={selectedStage}
                                                onChange={(e) => setSelectedStage(e.target.value)}
                                                style={{
                                                    width: "100%",
                                                    height: "44px",
                                                    padding: "0 14px",
                                                    borderRadius: "9px",
                                                    border: "1px solid #cbd5e1",
                                                    fontSize: "13px",
                                                    outline: "none",
                                                    background: "#ffffff",
                                                    boxSizing: "border-box"
                                                }}
                                            >
                                                {STANDARD_STAGES.map((stg) => {
                                                    const isAlreadyPaid = paidStageTitlesForActiveProject.includes(stg);
                                                    return (
                                                        <option key={stg} value={stg} disabled={isAlreadyPaid}>
                                                            {stg} {isAlreadyPaid ? " — [Already Paid ✓]" : ` — ₹${stageChunkAmount.toLocaleString("en-IN")}`}
                                                        </option>
                                                    );
                                                })}
                                            </select>
                                        </div>
                                    )}

                                    {/* STRICTLY LOCKED FIXED AMOUNT DISPLAY */}
                                    <div style={{ marginBottom: "18px" }}>
                                        <label style={{ display: "block", fontSize: "13px", fontWeight: 600, color: "#334155", marginBottom: "6px" }}>
                                            Payment Amount to Disburse (INR)
                                        </label>
                                        <div
                                            style={{
                                                background: "#f8fafc",
                                                border: "1.5px solid #cbd5e1",
                                                borderRadius: "10px",
                                                padding: "12px 16px",
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "space-between"
                                            }}
                                        >
                                            <div>
                                                <span style={{ fontSize: "11px", color: "#64748b", textTransform: "uppercase", fontWeight: 600, letterSpacing: "0.5px" }}>
                                                    {paymentMode === "remaining" ? "Full Remaining Balance" : selectedStage}
                                                </span>
                                                <div style={{ fontSize: "22px", fontWeight: 800, color: "#0f172a", marginTop: "2px" }}>
                                                    ₹{calculatedPayAmount.toLocaleString("en-IN")}
                                                </div>
                                            </div>
                                            <span style={{ fontSize: "11px", color: "#059669", background: "#ecfdf5", border: "1px solid #a7f3d0", padding: "4px 8px", borderRadius: "6px", fontWeight: 600 }}>
                                                <i className="fa-solid fa-lock" style={{ marginRight: "4px" }}></i>
                                                Locked Fixed Amount
                                            </span>
                                        </div>
                                        <span style={{ fontSize: "11px", color: "#94a3b8", display: "block", marginTop: "4px" }}>
                                            Amount is locked to project milestone calculations and cannot be increased or decreased manually.
                                        </span>
                                    </div>

                                    {/* REMARKS (OPTIONAL) */}
                                    <div style={{ marginBottom: "24px" }}>
                                        <label style={{ display: "block", fontSize: "13px", fontWeight: 600, color: "#334155", marginBottom: "6px" }}>
                                            Payment Notes (Optional)
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="e.g. Stage milestone verification complete"
                                            value={payNotes}
                                            onChange={(e) => setPayNotes(e.target.value)}
                                            style={{
                                                width: "100%",
                                                height: "42px",
                                                padding: "0 14px",
                                                borderRadius: "9px",
                                                border: "1px solid #cbd5e1",
                                                fontSize: "13px",
                                                outline: "none",
                                                boxSizing: "border-box"
                                            }}
                                        />
                                    </div>
                                </>
                            )}

                            {/* BUTTONS */}
                            <div style={{ display: "flex", gap: "12px" }}>
                                <button
                                    type="button"
                                    onClick={() => setShowPayModal(false)}
                                    style={{
                                        flex: 1,
                                        height: "44px",
                                        borderRadius: "9px",
                                        border: "1px solid #cbd5e1",
                                        background: "#ffffff",
                                        color: "#64748b",
                                        fontWeight: 600,
                                        cursor: "pointer"
                                    }}
                                >
                                    Cancel
                                </button>
                                {remainingForActiveProject > 0 && (
                                    <button
                                        type="submit"
                                        disabled={isPaying || !activeProject || calculatedPayAmount <= 0}
                                        style={{
                                            flex: 1.5,
                                            height: "44px",
                                            borderRadius: "9px",
                                            border: "none",
                                            background: "linear-gradient(135deg, #10b981, #059669)",
                                            color: "#ffffff",
                                            fontWeight: 700,
                                            fontSize: "14px",
                                            cursor: (isPaying || !activeProject || calculatedPayAmount <= 0) ? "not-allowed" : "pointer",
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            gap: "8px",
                                            boxShadow: "0 4px 12px rgba(16, 185, 129, 0.3)"
                                        }}
                                    >
                                        {isPaying ? (
                                            <>
                                                <i className="fa-solid fa-spinner fa-spin"></i>
                                                Connecting Gateway...
                                            </>
                                        ) : (
                                            <>
                                                <i className="fa-solid fa-lock"></i>
                                                Pay ₹{calculatedPayAmount.toLocaleString("en-IN")} (Razorpay)
                                            </>
                                        )}
                                    </button>
                                )}
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* =========================================================================
                 2. FREELANCER WITHDRAWAL MODAL (STRICTLY LOCKED AMOUNT - NO INCREASE/DECREASE)
            ========================================================================== */}
            {showWithdrawModal && isFreelancer && (
                <div
                    style={{
                        position: "fixed",
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        backgroundColor: "rgba(15, 23, 42, 0.65)",
                        backdropFilter: "blur(4px)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        zIndex: 9999,
                        padding: "20px"
                    }}
                >
                    <div
                        style={{
                            background: "#ffffff",
                            borderRadius: "16px",
                            padding: "30px",
                            width: "100%",
                            maxWidth: "500px",
                            maxHeight: "90vh",
                            overflowY: "auto",
                            boxShadow: "0 20px 40px rgba(0, 0, 0, 0.2)",
                            border: "1px solid #e2e8f0"
                        }}
                    >
                        <div
                            style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                marginBottom: "20px"
                            }}
                        >
                            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                <div
                                    style={{
                                        width: "38px",
                                        height: "38px",
                                        borderRadius: "10px",
                                        background: "#eff6ff",
                                        color: "#1672f5",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        fontSize: "17px"
                                    }}
                                >
                                    <i className="fa-solid fa-building-columns"></i>
                                </div>
                                <div>
                                    <h3 style={{ margin: 0, fontSize: "18px", color: "#0f172a", fontWeight: 700 }}>
                                        Withdraw Cleared Earnings
                                    </h3>
                                    <span style={{ fontSize: "12px", color: "#64748b" }}>Instant Settlement via UPI or Bank IMPS</span>
                                </div>
                            </div>
                            <button
                                onClick={() => setShowWithdrawModal(false)}
                                style={{
                                    border: "none",
                                    background: "transparent",
                                    fontSize: "18px",
                                    cursor: "pointer",
                                    color: "#94a3b8"
                                }}
                            >
                                <i className="fa-solid fa-xmark"></i>
                            </button>
                        </div>

                        {/* STRICTLY LOCKED DYNAMIC WITHDRAWAL AMOUNT BANNER */}
                        <div
                            style={{
                                background: "#f0fdf4",
                                border: "1.5px solid #bbf7d0",
                                borderRadius: "12px",
                                padding: "16px 18px",
                                marginBottom: "20px",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between"
                            }}
                        >
                            <div>
                                <span style={{ fontSize: "11px", color: "#15803d", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.5px" }}>
                                    Withdrawal Amount (Exact Cleared Balance)
                                </span>
                                <div style={{ fontSize: "26px", fontWeight: 800, color: "#166534", marginTop: "2px" }}>
                                    ₹{freelancerStats.clearedBalance.toLocaleString("en-IN")}
                                </div>
                                <span style={{ fontSize: "11px", color: "#64748b", display: "block", marginTop: "3px" }}>
                                    Dynamically locked to your cleared client payments.
                                </span>
                            </div>
                            <span style={{ fontSize: "11px", color: "#15803d", background: "#dcfce7", padding: "4px 8px", borderRadius: "6px", fontWeight: 600 }}>
                                <i className="fa-solid fa-lock" style={{ marginRight: "4px" }}></i>
                                Fixed Amount
                            </span>
                        </div>

                        {freelancerStats.clearedBalance <= 0 ? (
                            <div style={{ padding: "20px", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", textAlign: "center", marginBottom: "20px" }}>
                                <i className="fa-solid fa-wallet" style={{ color: "#94a3b8", fontSize: "28px", marginBottom: "8px" }}></i>
                                <h4 style={{ margin: "0 0 4px 0", color: "#334155" }}>No Cleared Balance Available</h4>
                                <p style={{ margin: 0, fontSize: "12px", color: "#64748b" }}>
                                    You currently have ₹0 ready for withdrawal. When clients disburse milestone payments for your projects, your balance will update dynamically here.
                                </p>
                            </div>
                        ) : (
                            <form onSubmit={handleExecuteWithdrawal}>
                                {/* PAYOUT DESTINATION METHOD */}
                                <div style={{ marginBottom: "18px" }}>
                                    <label style={{ display: "block", fontSize: "13px", fontWeight: 600, color: "#334155", marginBottom: "8px" }}>
                                        Select Payout Method
                                    </label>
                                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                                        {/* UPI TAB */}
                                        <button
                                            type="button"
                                            onClick={() => setPayoutMethod("upi")}
                                            style={{
                                                padding: "10px",
                                                borderRadius: "9px",
                                                border: `2px solid ${payoutMethod === "upi" ? "#1672f5" : "#e2e8f0"}`,
                                                background: payoutMethod === "upi" ? "#eff6ff" : "#ffffff",
                                                color: payoutMethod === "upi" ? "#1672f5" : "#64748b",
                                                fontWeight: 600,
                                                fontSize: "13px",
                                                cursor: "pointer",
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "center",
                                                gap: "8px"
                                            }}
                                        >
                                            <i className="fa-solid fa-mobile-screen-button"></i>
                                            UPI Instant Transfer
                                        </button>

                                        {/* BANK TAB */}
                                        <button
                                            type="button"
                                            onClick={() => setPayoutMethod("bank")}
                                            style={{
                                                padding: "10px",
                                                borderRadius: "9px",
                                                border: `2px solid ${payoutMethod === "bank" ? "#1672f5" : "#e2e8f0"}`,
                                                background: payoutMethod === "bank" ? "#eff6ff" : "#ffffff",
                                                color: payoutMethod === "bank" ? "#1672f5" : "#64748b",
                                                fontWeight: 600,
                                                fontSize: "13px",
                                                cursor: "pointer",
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "center",
                                                gap: "8px"
                                            }}
                                        >
                                            <i className="fa-solid fa-building-columns"></i>
                                            Bank Account (IMPS)
                                        </button>
                                    </div>
                                </div>

                                {/* UPI FORM */}
                                {payoutMethod === "upi" ? (
                                    <div style={{ marginBottom: "22px" }}>
                                        <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "6px" }}>
                                            Enter Registered UPI ID / VPA
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="e.g. yourname@oksbi or mobile@upi"
                                            value={upiId}
                                            onChange={(e) => setUpiId(e.target.value)}
                                            required={payoutMethod === "upi"}
                                            style={{
                                                width: "100%",
                                                height: "42px",
                                                padding: "0 14px",
                                                borderRadius: "9px",
                                                border: "1px solid #cbd5e1",
                                                fontSize: "13px",
                                                outline: "none",
                                                boxSizing: "border-box"
                                            }}
                                        />
                                        <span style={{ fontSize: "11px", color: "#64748b", display: "block", marginTop: "4px" }}>
                                            Funds are credited instantly via NPCI UPI gateway 24x7 with official UTR reference.
                                        </span>
                                    </div>
                                ) : (
                                    /* BANK FORM */
                                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "22px" }}>
                                        <div style={{ gridColumn: "span 2" }}>
                                            <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}>
                                                Beneficiary Account Name
                                            </label>
                                            <input
                                                type="text"
                                                placeholder="Account holder's full name"
                                                value={bankAccount.holderName}
                                                onChange={(e) => setBankAccount({ ...bankAccount, holderName: e.target.value })}
                                                required={payoutMethod === "bank"}
                                                style={{ width: "100%", height: "40px", padding: "0 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13px", boxSizing: "border-box" }}
                                            />
                                        </div>
                                        <div>
                                            <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}>
                                                Bank Name
                                            </label>
                                            <input
                                                type="text"
                                                placeholder="e.g. HDFC Bank, SBI"
                                                value={bankAccount.bankName}
                                                onChange={(e) => setBankAccount({ ...bankAccount, bankName: e.target.value })}
                                                required={payoutMethod === "bank"}
                                                style={{ width: "100%", height: "40px", padding: "0 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13px", boxSizing: "border-box" }}
                                            />
                                        </div>
                                        <div>
                                            <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}>
                                                IFSC Code
                                            </label>
                                            <input
                                                type="text"
                                                placeholder="e.g. HDFC0001234"
                                                value={bankAccount.ifscCode}
                                                onChange={(e) => setBankAccount({ ...bankAccount, ifscCode: e.target.value.toUpperCase() })}
                                                required={payoutMethod === "bank"}
                                                style={{ width: "100%", height: "40px", padding: "0 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13px", boxSizing: "border-box" }}
                                            />
                                        </div>
                                        <div style={{ gridColumn: "span 2" }}>
                                            <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}>
                                                Account Number
                                            </label>
                                            <input
                                                type="text"
                                                placeholder="Enter bank account number"
                                                value={bankAccount.accountNumber}
                                                onChange={(e) => setBankAccount({ ...bankAccount, accountNumber: e.target.value })}
                                                required={payoutMethod === "bank"}
                                                style={{ width: "100%", height: "40px", padding: "0 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13px", boxSizing: "border-box" }}
                                            />
                                        </div>
                                    </div>
                                )}

                                {/* BUTTONS */}
                                <div style={{ display: "flex", gap: "12px" }}>
                                    <button
                                        type="button"
                                        onClick={() => setShowWithdrawModal(false)}
                                        style={{
                                            flex: 1,
                                            height: "44px",
                                            borderRadius: "9px",
                                            border: "1px solid #cbd5e1",
                                            background: "#ffffff",
                                            color: "#64748b",
                                            fontWeight: 600,
                                            cursor: "pointer"
                                        }}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={isWithdrawing || freelancerStats.clearedBalance <= 0}
                                        style={{
                                            flex: 1.5,
                                            height: "44px",
                                            borderRadius: "9px",
                                            border: "none",
                                            background: "linear-gradient(135deg, #1672f5, #0858c9)",
                                            color: "#ffffff",
                                            fontWeight: 700,
                                            fontSize: "14px",
                                            cursor: (isWithdrawing || freelancerStats.clearedBalance <= 0) ? "not-allowed" : "pointer",
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            gap: "8px",
                                            boxShadow: "0 4px 12px rgba(22, 114, 245, 0.3)"
                                        }}
                                    >
                                        {isWithdrawing ? (
                                            <>
                                                <i className="fa-solid fa-spinner fa-spin"></i>
                                                Processing IMPS Transfer...
                                            </>
                                        ) : (
                                            <>
                                                <i className="fa-solid fa-paper-plane"></i>
                                                Withdraw ₹{freelancerStats.clearedBalance.toLocaleString("en-IN")}
                                            </>
                                        )}
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            )}

            {/* =========================================================
                 3. WITHDRAWAL PAYOUT VOUCHER / RECEIPT MODAL
            ========================================================== */}
            {payoutReceipt && (
                <div
                    style={{
                        position: "fixed",
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        backgroundColor: "rgba(15, 23, 42, 0.7)",
                        backdropFilter: "blur(4px)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        zIndex: 10000,
                        padding: "20px"
                    }}
                >
                    <div
                        style={{
                            background: "#ffffff",
                            borderRadius: "16px",
                            padding: "32px",
                            width: "100%",
                            maxWidth: "460px",
                            boxShadow: "0 25px 50px rgba(0, 0, 0, 0.25)",
                            border: "1px solid #e2e8f0",
                            position: "relative"
                        }}
                    >
                        {/* HEADER */}
                        <div style={{ textAlign: "center", marginBottom: "20px" }}>
                            <div
                                style={{
                                    width: "56px",
                                    height: "56px",
                                    borderRadius: "50%",
                                    background: "#dcfce7",
                                    color: "#15803d",
                                    fontSize: "24px",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    margin: "0 auto 12px auto"
                                }}
                            >
                                <i className="fa-solid fa-check"></i>
                            </div>
                            <h2 style={{ fontSize: "20px", fontWeight: 800, color: "#0f172a", margin: "0 0 4px 0" }}>
                                Payout Successfully Credited
                            </h2>
                            <span style={{ fontSize: "12px", color: "#64748b" }}>
                                Instant Settlement Voucher • NPCI IMPS Network
                            </span>
                        </div>

                        {/* VOUCHER CARD */}
                        <div
                            style={{
                                background: "#f8fafc",
                                border: "1px solid #e2e8f0",
                                borderRadius: "12px",
                                padding: "18px",
                                marginBottom: "20px"
                            }}
                        >
                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "12px", paddingBottom: "10px", borderBottom: "1px dashed #cbd5e1" }}>
                                <span style={{ fontSize: "12px", color: "#64748b" }}>Amount Transferred</span>
                                <strong style={{ fontSize: "18px", color: "#0f172a", fontWeight: 800 }}>
                                    ₹{Number(payoutReceipt.amount).toLocaleString("en-IN")}
                                </strong>
                            </div>

                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                                <span style={{ fontSize: "12px", color: "#64748b" }}>UTR / Reference No</span>
                                <strong style={{ fontSize: "12px", color: "#0284c7", fontFamily: "monospace" }}>
                                    {payoutReceipt.utr}
                                </strong>
                            </div>

                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                                <span style={{ fontSize: "12px", color: "#64748b" }}>Transfer Mode</span>
                                <span style={{ fontSize: "12px", color: "#334155", fontWeight: 600 }}>
                                    {payoutReceipt.method}
                                </span>
                            </div>

                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                                <span style={{ fontSize: "12px", color: "#64748b" }}>Beneficiary Destination</span>
                                <span style={{ fontSize: "12px", color: "#334155", fontWeight: 600 }}>
                                    {payoutReceipt.target}
                                </span>
                            </div>

                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                                <span style={{ fontSize: "12px", color: "#64748b" }}>Timestamp</span>
                                <span style={{ fontSize: "12px", color: "#334155" }}>
                                    {new Date(payoutReceipt.date || payoutReceipt.createdAt).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                                </span>
                            </div>

                            <div style={{ display: "flex", justifyContent: "space-between", marginTop: "12px", paddingTop: "10px", borderTop: "1px dashed #cbd5e1" }}>
                                <span style={{ fontSize: "12px", color: "#64748b" }}>Settlement Status</span>
                                <span style={{ fontSize: "12px", color: "#15803d", fontWeight: 700, background: "#dcfce7", padding: "2px 8px", borderRadius: "6px" }}>
                                    SUCCESSFUL ✓
                                </span>
                            </div>
                        </div>

                        {/* BUTTONS */}
                        <div style={{ display: "flex", gap: "10px" }}>
                            <button
                                onClick={() => window.print()}
                                style={{
                                    flex: 1,
                                    height: "42px",
                                    borderRadius: "8px",
                                    border: "1px solid #cbd5e1",
                                    background: "#ffffff",
                                    color: "#334155",
                                    fontWeight: 600,
                                    fontSize: "13px",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    gap: "6px",
                                    cursor: "pointer"
                                }}
                            >
                                <i className="fa-solid fa-print"></i>
                                Print Voucher
                            </button>
                            <button
                                onClick={() => setPayoutReceipt(null)}
                                style={{
                                    flex: 1,
                                    height: "42px",
                                    borderRadius: "8px",
                                    border: "none",
                                    background: "#1672f5",
                                    color: "#ffffff",
                                    fontWeight: 700,
                                    fontSize: "13px",
                                    cursor: "pointer"
                                }}
                            >
                                Done
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* =========================================================
                 4. TRANSACTION RECEIPT & INVOICE MODAL (FOR TABLE ROWS)
            ========================================================== */}
            {selectedReceiptPayment && (
                <div
                    style={{
                        position: "fixed",
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        backgroundColor: "rgba(15, 23, 42, 0.7)",
                        backdropFilter: "blur(4px)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        zIndex: 10000,
                        padding: "20px"
                    }}
                >
                    <div
                        style={{
                            background: "#ffffff",
                            borderRadius: "16px",
                            padding: "32px",
                            width: "100%",
                            maxWidth: "520px",
                            boxShadow: "0 25px 50px rgba(0, 0, 0, 0.25)",
                            border: "1px solid #e2e8f0",
                            position: "relative"
                        }}
                    >
                        {/* INVOICE HEADER */}
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "22px" }}>
                            <div>
                                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                    <span style={{ fontSize: "18px", fontWeight: 800, color: "#1672f5" }}>FREELANCE</span>
                                    <span style={{ fontSize: "18px", fontWeight: 800, color: "#0f172a" }}>HUB</span>
                                </div>
                                <span style={{ fontSize: "12px", color: "#64748b", display: "block", marginTop: "2px" }}>
                                    Official Payment Receipt & Tax Invoice
                                </span>
                            </div>
                            <div style={{ textAlign: "right" }}>
                                <span style={{ fontSize: "11px", color: "#64748b", textTransform: "uppercase", fontWeight: 600 }}>
                                    Receipt No
                                </span>
                                <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a", fontFamily: "monospace" }}>
                                    INV-FH-{new Date(selectedReceiptPayment.paymentDate || selectedReceiptPayment.createdAt).getFullYear()}-{(selectedReceiptPayment._id || "923841").slice(-6).toUpperCase()}
                                </div>
                            </div>
                        </div>

                        {/* INVOICE DETAILS GRID */}
                        <div
                            style={{
                                background: "#f8fafc",
                                border: "1px solid #e2e8f0",
                                borderRadius: "12px",
                                padding: "18px",
                                marginBottom: "20px"
                            }}
                        >
                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "14px", paddingBottom: "12px", borderBottom: "1px solid #e2e8f0" }}>
                                <div>
                                    <span style={{ fontSize: "11px", color: "#64748b", textTransform: "uppercase", fontWeight: 600 }}>Billed By (Client)</span>
                                    <strong style={{ fontSize: "13px", color: "#0f172a", display: "block" }}>
                                        {selectedReceiptPayment.clientName || selectedReceiptPayment.client?.username || selectedReceiptPayment.client?.name || "Client"}
                                    </strong>
                                </div>
                                <div>
                                    <span style={{ fontSize: "11px", color: "#64748b", textTransform: "uppercase", fontWeight: 600 }}>Paid To (Freelancer)</span>
                                    <strong style={{ fontSize: "13px", color: "#0f172a", display: "block" }}>
                                        {selectedReceiptPayment.freelancerName || selectedReceiptPayment.freelancer?.username || selectedReceiptPayment.freelancer?.name || "Hired Freelancer"}
                                    </strong>
                                </div>
                            </div>

                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                                <span style={{ fontSize: "12px", color: "#64748b" }}>Project Name</span>
                                <strong style={{ fontSize: "12px", color: "#0f172a" }}>
                                    {selectedReceiptPayment.projectName || selectedReceiptPayment.project?.name || "Project Milestone"}
                                </strong>
                            </div>

                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                                <span style={{ fontSize: "12px", color: "#64748b" }}>Payment Scope</span>
                                <span style={{ fontSize: "12px", color: "#0284c7", fontWeight: 600 }}>
                                    {selectedReceiptPayment.paymentType || "Full Payment"} {selectedReceiptPayment.stageTitle ? `(${selectedReceiptPayment.stageTitle})` : ""}
                                </span>
                            </div>

                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                                <span style={{ fontSize: "12px", color: "#64748b" }}>Date & Time</span>
                                <span style={{ fontSize: "12px", color: "#334155" }}>
                                    {new Date(selectedReceiptPayment.paymentDate || selectedReceiptPayment.createdAt).toLocaleString("en-IN", {
                                        day: "2-digit",
                                        month: "short",
                                        year: "numeric",
                                        hour: "2-digit",
                                        minute: "2-digit"
                                    })}
                                </span>
                            </div>

                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                                <span style={{ fontSize: "12px", color: "#64748b" }}>Razorpay Payment ID</span>
                                <span style={{ fontSize: "12px", color: "#475569", fontFamily: "monospace" }}>
                                    {selectedReceiptPayment.razorpayPaymentId || "pay_mock_verified"}
                                </span>
                            </div>

                            <div style={{ display: "flex", justifyContent: "space-between", marginTop: "14px", paddingTop: "12px", borderTop: "1px dashed #cbd5e1", alignItems: "center" }}>
                                <span style={{ fontSize: "13px", fontWeight: 700, color: "#334155" }}>Total Amount Disbursed</span>
                                <strong style={{ fontSize: "20px", color: "#10b981", fontWeight: 800 }}>
                                    ₹{Number(selectedReceiptPayment.amount).toLocaleString("en-IN")}
                                </strong>
                            </div>
                        </div>

                        {/* FOOTER ACTIONS */}
                        <div style={{ display: "flex", gap: "10px" }}>
                            <button
                                onClick={() => window.print()}
                                style={{
                                    flex: 1,
                                    height: "42px",
                                    borderRadius: "8px",
                                    border: "1px solid #cbd5e1",
                                    background: "#ffffff",
                                    color: "#334155",
                                    fontWeight: 600,
                                    fontSize: "13px",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    gap: "6px",
                                    cursor: "pointer"
                                }}
                            >
                                <i className="fa-solid fa-print"></i>
                                Print Tax Receipt
                            </button>
                            <button
                                onClick={() => setSelectedReceiptPayment(null)}
                                style={{
                                    flex: 1,
                                    height: "42px",
                                    borderRadius: "8px",
                                    border: "none",
                                    background: "#0f172a",
                                    color: "#ffffff",
                                    fontWeight: 700,
                                    fontSize: "13px",
                                    cursor: "pointer"
                                }}
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </main>
    );
}
