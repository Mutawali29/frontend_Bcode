/**
 * Register.jsx
 * ------------------------------------------------------------------
 * Setup notes (do this once in your project — skip if already done
 * for Login.jsx, they share the same setup):
 * 1. Install GSAP:            npm install gsap
 * 2. Add fonts to your public/index.html <head>:
 *
 *    <link rel="preconnect" href="https://fonts.googleapis.com">
 *    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
 *    <link href="https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500&display=swap" rel="stylesheet">
 *
 * All original logic (validateForm, handleSendVerification,
 * handleRegister, API_URL, the 2-step flow) is untouched — only
 * markup, styling and motion were upgraded to match Login.jsx.
 * ------------------------------------------------------------------
 */
import React, { useState, useRef, useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaHandshake, FaEye, FaEyeSlash, FaExclamationCircle, FaArrowLeft } from "react-icons/fa";
import gsap from "gsap";

// const API_URL = "http://127.0.0.1:8000/api";
const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";

// Lightweight, dependency-free strength check — a handful of cheap regex
// tests, no external scoring library needed. Runs only via useMemo below,
// so it's recalculated only when the password actually changes.
const getPasswordStrength = (pwd) => {
    if (!pwd) return null;

    let score = 0;
    if (pwd.length >= 8) score++;
    if (pwd.length >= 12) score++;
    if (/[a-z]/.test(pwd) && /[A-Z]/.test(pwd)) score++;
    if (/\d/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;

    const levels = [
        { label: "Weak", color: "#DC4545", hint: "Try 8+ characters with a mix of letters, numbers & symbols." },
        { label: "Weak", color: "#DC4545", hint: "Try 8+ characters with a mix of letters, numbers & symbols." },
        { label: "Fair", color: "#E8A33D", hint: "Add a symbol or make it longer for a stronger password." },
        { label: "Good", color: "#63C98A", hint: "Almost there — a longer password makes it even safer." },
        { label: "Strong", color: "#2D8659", hint: "Great — this is a strong password." },
        { label: "Strong", color: "#2D8659", hint: "Great — this is a strong password." },
    ];

    // Map the 0–5 raw score down to how many of the 4 bar segments light up.
    const filledSegments = Math.min(score, 4);

    return { score, filledSegments, ...levels[score] };
};

const Register = () => {
    const navigate = useNavigate();
    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [verificationCode, setVerificationCode] = useState("");
    const [sentCode, setSentCode] = useState(""); // For testing only - to display the code
    const [error, setError] = useState({ username: "", email: "", password: "", verification: "" });
    const [step, setStep] = useState(1); // 1: Initial form, 2: Verification code
    const [isVerifying, setIsVerifying] = useState(false);

    const passwordStrength = useMemo(() => getPasswordStrength(password), [password]);

    // ---- refs for GSAP targets (scoped, no global selectors) ----
    const rootRef = useRef(null);
    const cardRef = useRef(null);
    const stepRef = useRef(null);
    const shapesRef = useRef([]);
    const mobileShapesRef = useRef([]);
    const bgShapesRef = useRef([]);
    const eyeIconRef = useRef(null);
    const btnRef = useRef(null);

    const validateForm = () => {
        let isValid = true;
        const newError = { username: "", email: "", password: "" };

        if (!username.trim()) {
            newError.username = "Username cannot be empty";
            isValid = false;
        }

        if (!email.trim()) {
            newError.email = "Email cannot be empty";
            isValid = false;
        }

        if (!password.trim()) {
            newError.password = "Password cannot be empty";
            isValid = false;
        }

        setError(newError);
        return isValid;
    };

    const handleSendVerification = async () => {
        if (!validateForm()) return;

        setIsVerifying(true);
        try {
            console.log("Sending verification request to:", `${API_URL}/send-verification`);
            console.log("With data:", { email, username });

            const response = await fetch(`${API_URL}/send-verification`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ email, username }),
            });

            console.log("Response status:", response.status);
            const data = await response.json();
            console.log("Response data:", data);

            if (response.ok) {
                // TESTING ONLY: Show the verification code that would normally be emailed
                if (data.code) {
                    setSentCode(data.code);
                }
                setStep(2);
            } else {
                setError({ ...error, email: data.message });
            }
        } catch (err) {
            console.error("Error sending verification:", err);
            setError({ ...error, email: "Something went wrong, please try again" });
        } finally {
            setIsVerifying(false);
        }
    };

    const handleRegister = async () => {
        if (!verificationCode.trim()) {
            setError({ ...error, verification: "Verification code cannot be empty" });
            return;
        }

        try {
            console.log("Sending registration request with code:", verificationCode);

            const response = await fetch(`${API_URL}/register`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    username,
                    email,
                    password,
                    verificationCode
                }),
            });

            const data = await response.json();
            console.log("Registration response:", data);

            if (response.ok) {
                alert("Registration successful!");
                navigate("/");
            } else {
                if (data.field === "verification") {
                    setError({ ...error, verification: data.message });
                } else {
                    alert(data.message);
                }
            }
        } catch (error) {
            console.error("Error during registration:", error);
            alert("Something went wrong during registration");
        }
    };

    // ------------------------------------------------------------
    // Entrance timeline + ambient shape drift. Same technique as
    // Login.jsx: gsap.context() scoped to the component, transform/
    // opacity only, fully reverted on unmount, and skipped entirely
    // when prefers-reduced-motion is set.
    // ------------------------------------------------------------
    useEffect(() => {
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reduceMotion) return;

        const ctx = gsap.context(() => {
            const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

            tl.from(".bcg-brand", { opacity: 0, y: 16, duration: 0.6 })
                .from(".bcg-eyebrow", { opacity: 0, y: 10, duration: 0.5 }, "-=0.3")
                .from(".bcg-heading", { opacity: 0, y: 14, duration: 0.55 }, "-=0.25")
                .from(".bcg-subtext", { opacity: 0, y: 10, duration: 0.5 }, "-=0.3")
                .from(".bcg-field", { opacity: 0, y: 12, duration: 0.45, stagger: 0.1 }, "-=0.25")
                .from(".bcg-submit", { opacity: 0, y: 12, duration: 0.45 }, "-=0.15")
                .from(".bcg-footer", { opacity: 0, duration: 0.4 }, "-=0.1");

            // Ambient floating shapes on the brand panel (desktop) — cheap,
            // looping, only 4 nodes, transform-only.
            shapesRef.current.forEach((el, i) => {
                if (!el) return;
                gsap.to(el, {
                    y: i % 2 === 0 ? -14 : 14,
                    x: i % 2 === 0 ? 6 : -6,
                    duration: 4 + i,
                    repeat: -1,
                    yoyo: true,
                    ease: "sine.inOut",
                    delay: i * 0.3,
                });
            });

            // Same ambient drift for the compact mobile header — only 3
            // small nodes so it stays light on lower-powered devices.
            mobileShapesRef.current.forEach((el, i) => {
                if (!el) return;
                gsap.to(el, {
                    y: i % 2 === 0 ? -8 : 8,
                    x: i % 2 === 0 ? 4 : -4,
                    duration: 3.5 + i,
                    repeat: -1,
                    yoyo: true,
                    ease: "sine.inOut",
                    delay: i * 0.25,
                });
            });

            // Full-screen ambient backdrop, mobile only — slow, thin-stroke
            // shapes drifting behind the card. Kept calm/professional with
            // long durations (6–10s) and transform-only tweens.
            bgShapesRef.current.forEach((el, i) => {
                if (!el) return;
                gsap.to(el, {
                    y: i % 2 === 0 ? -18 : 18,
                    x: i % 2 === 0 ? -8 : 8,
                    rotate: i % 3 === 0 ? 6 : 0,
                    duration: 6 + i * 1.2,
                    repeat: -1,
                    yoyo: true,
                    ease: "sine.inOut",
                    delay: i * 0.4,
                });
            });
        }, rootRef);

        return () => ctx.revert();
    }, []);

    // Animate the step content whenever we move between step 1 and
    // step 2 (or back), so the switch reads as a deliberate transition
    // rather than an abrupt swap.
    useEffect(() => {
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reduceMotion || !stepRef.current) return;

        gsap.fromTo(
            stepRef.current,
            { opacity: 0, x: step === 2 ? 16 : -16 },
            { opacity: 1, x: 0, duration: 0.45, ease: "power3.out" }
        );
    }, [step]);

    // Shake the card whenever a new validation/API error appears.
    const errorSignature = `${error.username}|${error.email}|${error.password}|${error.verification}`;
    useEffect(() => {
        const hasError = error.username || error.email || error.password || error.verification;
        if (!hasError) return;
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reduceMotion || !cardRef.current) return;

        gsap.fromTo(
            cardRef.current,
            { x: -8 },
            { x: 0, duration: 0.5, ease: "elastic.out(1, 0.4)" }
        );
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [errorSignature]);

    const toggleShowPassword = () => {
        setShowPassword(prev => !prev);
        if (eyeIconRef.current) {
            gsap.fromTo(
                eyeIconRef.current,
                { scale: 0.6, rotate: -15, opacity: 0.4 },
                { scale: 1, rotate: 0, opacity: 1, duration: 0.3, ease: "back.out(2)" }
            );
        }
    };

    const handleBtnEnter = () => {
        if (isVerifying) return;
        gsap.to(btnRef.current, { y: -2, scale: 1.015, duration: 0.2, ease: "power2.out" });
    };
    const handleBtnLeave = () => {
        gsap.to(btnRef.current, { y: 0, scale: 1, duration: 0.25, ease: "power2.out" });
    };
    const handleBtnDown = () => {
        if (isVerifying) return;
        gsap.to(btnRef.current, { scale: 0.98, duration: 0.1, ease: "power2.out" });
    };
    const handleBtnUp = () => {
        gsap.to(btnRef.current, { scale: 1.015, duration: 0.15, ease: "power2.out" });
    };

    return (
        <div ref={rootRef} className="bcg-root min-h-screen w-full flex bg-[#F4FAF6]">
            <style>{`
                .bcg-root, .bcg-root input, .bcg-root button {
                    font-family: 'Inter', system-ui, sans-serif;
                }
                .bcg-heading, .bcg-brand-title {
                    font-family: 'Sora', system-ui, sans-serif;
                }
                .bcg-mono {
                    font-family: 'JetBrains Mono', ui-monospace, monospace;
                }
                .bcg-panel {
                    background:
                        radial-gradient(circle at 15% 20%, rgba(64,193,119,0.16), transparent 45%),
                        radial-gradient(circle at 85% 80%, rgba(64,193,119,0.10), transparent 50%),
                        linear-gradient(160deg, #0B2818 0%, #123A26 55%, #1B4332 100%);
                }
                .bcg-grid {
                    background-image:
                        linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px),
                        linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px);
                    background-size: 36px 36px;
                    mask-image: radial-gradient(circle at 30% 30%, black, transparent 75%);
                }
                .bcg-input {
                    transition: border-color 0.2s ease, box-shadow 0.2s ease, background-color 0.2s ease;
                }
                .bcg-input:focus {
                    border-color: #2D8659;
                    box-shadow: 0 0 0 4px rgba(45,134,89,0.14);
                    background-color: #ffffff;
                }
                .bcg-submit-btn {
                    background: linear-gradient(135deg, #2D8659 0%, #1F6B45 100%);
                    transition: box-shadow 0.2s ease, filter 0.2s ease;
                    will-change: transform;
                }
                .bcg-submit-btn:hover:not(:disabled) {
                    box-shadow: 0 10px 24px -8px rgba(31,107,69,0.55);
                }
                .bcg-submit-btn:disabled {
                    filter: saturate(0.7);
                    cursor: not-allowed;
                }
                .bcg-dot {
                    animation: bcgPulse 1.1s ease-in-out infinite;
                }
                .bcg-dot:nth-child(2) { animation-delay: 0.15s; }
                .bcg-dot:nth-child(3) { animation-delay: 0.3s; }
                @keyframes bcgPulse {
                    0%, 80%, 100% { opacity: 0.25; transform: translateY(0); }
                    40% { opacity: 1; transform: translateY(-2px); }
                }
                .bcg-step-dot {
                    transition: background-color 0.25s ease, width 0.25s ease;
                }
                @media (prefers-reduced-motion: reduce) {
                    .bcg-dot { animation: none; opacity: 0.8; }
                }
            `}</style>

            {/* ---------------- Left brand panel (hidden on mobile for perf + focus) ---------------- */}
            <div className="bcg-panel relative hidden lg:flex lg:w-[44%] flex-col justify-between overflow-hidden px-14 py-14 text-white">
                <div className="bcg-grid absolute inset-0 pointer-events-none" />

                {/* ambient shapes */}
                <svg
                    ref={el => (shapesRef.current[0] = el)}
                    className="absolute top-[14%] left-[12%] opacity-40"
                    width="46" height="46" viewBox="0 0 46 46" fill="none"
                >
                    <circle cx="23" cy="23" r="21" stroke="#40C177" strokeWidth="1.4" />
                </svg>
                <svg
                    ref={el => (shapesRef.current[1] = el)}
                    className="absolute top-[62%] left-[20%] opacity-30"
                    width="30" height="30" viewBox="0 0 30 30" fill="none"
                >
                    <rect x="1" y="1" width="28" height="28" rx="7" stroke="#40C177" strokeWidth="1.4" />
                </svg>
                <svg
                    ref={el => (shapesRef.current[2] = el)}
                    className="absolute top-[30%] right-[14%] opacity-30"
                    width="64" height="64" viewBox="0 0 64 64" fill="none"
                >
                    <polygon points="32,2 60,17 60,47 32,62 4,47 4,17" stroke="#40C177" strokeWidth="1.2" />
                </svg>
                <svg
                    ref={el => (shapesRef.current[3] = el)}
                    className="absolute bottom-[16%] right-[22%] opacity-25"
                    width="20" height="20" viewBox="0 0 20 20" fill="none"
                >
                    <circle cx="10" cy="10" r="9" stroke="#40C177" strokeWidth="1.4" />
                </svg>

                <div className="bcg-brand relative z-10 flex items-center gap-3">
                    <FaHandshake className="text-[#40C177] text-3xl" />
                    <span className="bcg-brand-title text-xl font-bold tracking-tight">B-Code Generator</span>
                </div>

                <div className="relative z-10 max-w-sm">
                    <p className="bcg-mono text-[11px] tracking-[0.2em] text-[#63C98A] mb-4">
                        CREATE YOUR ACCOUNT
                    </p>
                    <h2 className="bcg-heading text-3xl font-bold leading-snug mb-4">
                        Get your team generating code in minutes.
                    </h2>
                    <p className="text-[15px] leading-relaxed text-[#BFE3CC]">
                        A quick, verified sign-up keeps every workspace secure —
                        so you can start building with confidence.
                    </p>
                </div>

                <p className="relative z-10 bcg-mono text-[11px] text-[#5F9C79] tracking-wide">
                    © {new Date().getFullYear()} B-Code Generator
                </p>
            </div>

            {/* ---------------- Right form panel ---------------- */}
            <div className="relative flex-1 flex items-center justify-center px-6 py-12 overflow-hidden">
                {/* Ambient backdrop — mobile only. Thin, minimal, low-opacity
                    shapes drifting slowly behind the card. */}
                <div className="lg:hidden absolute inset-0 pointer-events-none">
                    <svg
                        ref={el => (bgShapesRef.current[0] = el)}
                        className="absolute top-[8%] left-[8%] opacity-[0.14]"
                        width="58" height="58" viewBox="0 0 58 58" fill="none"
                    >
                        <circle cx="29" cy="29" r="27" stroke="#2D8659" strokeWidth="1.2" />
                    </svg>
                    <svg
                        ref={el => (bgShapesRef.current[1] = el)}
                        className="absolute top-[16%] right-[10%] opacity-[0.12]"
                        width="30" height="30" viewBox="0 0 30 30" fill="none"
                    >
                        <rect x="1.5" y="1.5" width="27" height="27" rx="8" stroke="#2D8659" strokeWidth="1.2" />
                    </svg>
                    <svg
                        ref={el => (bgShapesRef.current[2] = el)}
                        className="absolute bottom-[22%] left-[6%] opacity-[0.16]"
                        width="16" height="16" viewBox="0 0 16 16" fill="none"
                    >
                        <circle cx="8" cy="8" r="7" fill="#2D8659" />
                    </svg>
                    <svg
                        ref={el => (bgShapesRef.current[3] = el)}
                        className="absolute bottom-[12%] right-[12%] opacity-[0.12]"
                        width="46" height="46" viewBox="0 0 46 46" fill="none"
                    >
                        <polygon points="23,1 44,12 44,34 23,45 2,34 2,12" stroke="#2D8659" strokeWidth="1.1" />
                    </svg>
                    <svg
                        ref={el => (bgShapesRef.current[4] = el)}
                        className="absolute top-[46%] right-[4%] opacity-[0.1]"
                        width="90" height="2" viewBox="0 0 90 2" fill="none"
                    >
                        <line x1="0" y1="1" x2="90" y2="1" stroke="#2D8659" strokeWidth="1.2" />
                    </svg>
                </div>

                <div
                    ref={cardRef}
                    className="relative z-10 w-full max-w-[26rem] bg-white p-9 sm:p-11 rounded-2xl shadow-[0_20px_60px_-20px_rgba(15,27,20,0.25)] border border-[#E7F1EA]"
                >
                    {/* brand mark, shown only when the side panel is hidden — carries its
                        own small ambient ornaments so mobile isn't left flat. */}
                    <div className="bcg-brand relative flex lg:hidden flex-col items-center mb-8 py-2 overflow-hidden">
                        <svg
                            ref={el => (mobileShapesRef.current[0] = el)}
                            className="absolute top-0 left-[14%] opacity-25 pointer-events-none"
                            width="26" height="26" viewBox="0 0 26 26" fill="none"
                        >
                            <circle cx="13" cy="13" r="11.5" stroke="#2D8659" strokeWidth="1.4" />
                        </svg>
                        <svg
                            ref={el => (mobileShapesRef.current[1] = el)}
                            className="absolute bottom-1 right-[16%] opacity-20 pointer-events-none"
                            width="34" height="34" viewBox="0 0 34 34" fill="none"
                        >
                            <polygon points="17,1 32,9 32,25 17,33 2,25 2,9" stroke="#2D8659" strokeWidth="1.2" />
                        </svg>
                        <svg
                            ref={el => (mobileShapesRef.current[2] = el)}
                            className="absolute top-2 right-[22%] opacity-25 pointer-events-none"
                            width="16" height="16" viewBox="0 0 16 16" fill="none"
                        >
                            <rect x="1" y="1" width="14" height="14" rx="4" stroke="#2D8659" strokeWidth="1.3" />
                        </svg>

                        <FaHandshake className="relative z-10 text-[#2D8659] text-6xl" />
                        <span className="bcg-brand-title relative z-10 text-[#173B27] font-bold text-2xl mt-2">
                            B-Code Generator
                        </span>
                    </div>

                    <div className="bcg-eyebrow hidden lg:flex items-center justify-between mb-3">
                        <p className="bcg-mono text-[11px] tracking-[0.2em] text-[#2D8659]">
                            CREATE ACCOUNT
                        </p>
                        {/* step is a real 2-step sequence, so a numbered indicator
                            carries real information here (unlike a decorative 01/02). */}
                        <div className="flex items-center gap-1.5">
                            <span
                                className={`bcg-step-dot h-1.5 rounded-full ${step === 1 ? "w-5 bg-[#2D8659]" : "w-1.5 bg-[#CFE3D6]"}`}
                            />
                            <span
                                className={`bcg-step-dot h-1.5 rounded-full ${step === 2 ? "w-5 bg-[#2D8659]" : "w-1.5 bg-[#CFE3D6]"}`}
                            />
                        </div>
                    </div>

                    <h1 className="bcg-heading text-2xl font-bold text-[#0F1B14] mb-1">
                        {step === 1 ? "Create your account" : "Verify your email"}
                    </h1>
                    <p className="bcg-subtext text-sm text-[#5B6B61] mb-7">
                        {step === 1
                            ? "Set up your workspace in a couple of minutes."
                            : "Enter the code we sent to confirm it's you."}
                    </p>

                    <div ref={stepRef}>
                        {step === 1 ? (
                            <>
                                <div className="bcg-field mb-4">
                                    <label className="block text-xs font-medium text-[#3A4A40] mb-1.5">
                                        Username
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="Choose a username"
                                        value={username}
                                        onChange={(e) => setUsername(e.target.value)}
                                        className="bcg-input w-full px-4 py-3 text-[15px] border border-[#DCE8DF] bg-[#FAFDFB] rounded-xl outline-none"
                                    />
                                    {error.username && (
                                        <p className="flex items-center gap-1.5 text-[#DC4545] text-xs mt-1.5">
                                            <FaExclamationCircle className="shrink-0" /> {error.username}
                                        </p>
                                    )}
                                </div>

                                <div className="bcg-field mb-4">
                                    <label className="block text-xs font-medium text-[#3A4A40] mb-1.5">
                                        Email
                                    </label>
                                    <input
                                        type="email"
                                        placeholder="you@example.com"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        className="bcg-input w-full px-4 py-3 text-[15px] border border-[#DCE8DF] bg-[#FAFDFB] rounded-xl outline-none"
                                    />
                                    {error.email && (
                                        <p className="flex items-center gap-1.5 text-[#DC4545] text-xs mt-1.5">
                                            <FaExclamationCircle className="shrink-0" /> {error.email}
                                        </p>
                                    )}
                                </div>

                                <div className="bcg-field mb-2">
                                    <label className="block text-xs font-medium text-[#3A4A40] mb-1.5">
                                        Password
                                    </label>
                                    <div className="relative">
                                        <input
                                            type={showPassword ? "text" : "password"}
                                            placeholder="Create a password"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            className="bcg-input w-full px-4 py-3 pr-11 text-[15px] border border-[#DCE8DF] bg-[#FAFDFB] rounded-xl outline-none"
                                        />
                                        <span
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-[#8AA095] hover:text-[#2D8659] cursor-pointer text-lg transition-colors"
                                            onClick={toggleShowPassword}
                                            role="button"
                                            aria-label={showPassword ? "Hide password" : "Show password"}
                                        >
                                            <span ref={eyeIconRef} className="inline-block">
                                                {showPassword ? <FaEyeSlash /> : <FaEye />}
                                            </span>
                                        </span>
                                    </div>
                                    {error.password && (
                                        <p className="flex items-center gap-1.5 text-[#DC4545] text-xs mt-1.5">
                                            <FaExclamationCircle className="shrink-0" /> {error.password}
                                        </p>
                                    )}

                                    {/* Password strength indicator — pure CSS transitions (width/color),
                                        no GSAP needed for this, so it stays cheap even while typing. */}
                                    {passwordStrength && (
                                        <div className="mt-2">
                                            <div className="flex gap-1.5">
                                                {[0, 1, 2, 3].map((seg) => (
                                                    <span
                                                        key={seg}
                                                        className="h-1 flex-1 rounded-full bg-[#E7F1EA] overflow-hidden"
                                                    >
                                                        <span
                                                            className="block h-full rounded-full transition-all duration-300 ease-out"
                                                            style={{
                                                                width: seg < passwordStrength.filledSegments ? "100%" : "0%",
                                                                backgroundColor: passwordStrength.color,
                                                            }}
                                                        />
                                                    </span>
                                                ))}
                                            </div>
                                            <p
                                                className="text-xs mt-1.5 transition-colors duration-300"
                                                style={{ color: passwordStrength.color }}
                                            >
                                                {passwordStrength.label} password
                                                <span className="text-[#8AA095]"> — {passwordStrength.hint}</span>
                                            </p>
                                        </div>
                                    )}
                                </div>

                                <button
                                    ref={btnRef}
                                    className="bcg-submit bcg-submit-btn w-full text-white font-semibold py-3.5 text-[15px] rounded-xl mt-6 flex items-center justify-center gap-1"
                                    onClick={handleSendVerification}
                                    disabled={isVerifying}
                                    onMouseEnter={handleBtnEnter}
                                    onMouseLeave={handleBtnLeave}
                                    onMouseDown={handleBtnDown}
                                    onMouseUp={handleBtnUp}
                                >
                                    {isVerifying ? (
                                        <>
                                            <span>Sending</span>
                                            <span className="bcg-dot inline-block w-1 h-1 rounded-full bg-white ml-0.5" />
                                            <span className="bcg-dot inline-block w-1 h-1 rounded-full bg-white" />
                                            <span className="bcg-dot inline-block w-1 h-1 rounded-full bg-white" />
                                        </>
                                    ) : (
                                        "Send verification code"
                                    )}
                                </button>
                            </>
                        ) : (
                            <>
                                {sentCode && (
                                    <div className="bcg-field flex items-start gap-2 bg-[#F1F8F4] border border-[#CFE3D6] text-[#1F6B45] text-sm rounded-xl px-3.5 py-2.5 mb-4">
                                        <span>
                                            Debug mode — verification code:{" "}
                                            <strong className="bcg-mono">{sentCode}</strong>
                                        </span>
                                    </div>
                                )}

                                <div className="bcg-field mb-2">
                                    <label className="block text-xs font-medium text-[#3A4A40] mb-1.5">
                                        Verification code
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="Enter the 6-digit code"
                                        value={verificationCode}
                                        onChange={(e) => setVerificationCode(e.target.value)}
                                        className="bcg-input bcg-mono w-full px-4 py-3 text-[15px] tracking-[0.3em] border border-[#DCE8DF] bg-[#FAFDFB] rounded-xl outline-none"
                                    />
                                    {error.verification && (
                                        <p className="flex items-center gap-1.5 text-[#DC4545] text-xs mt-1.5">
                                            <FaExclamationCircle className="shrink-0" /> {error.verification}
                                        </p>
                                    )}
                                </div>

                                <div className="bcg-submit flex gap-3 mt-6">
                                    <button
                                        className="flex items-center justify-center gap-2 w-2/5 bg-white border border-[#DCE8DF] text-[#3A4A40] font-semibold py-3.5 text-[15px] rounded-xl hover:bg-[#F4FAF6] transition-colors"
                                        onClick={() => setStep(1)}
                                    >
                                        <FaArrowLeft className="text-xs" /> Back
                                    </button>
                                    <button
                                        ref={btnRef}
                                        className="bcg-submit-btn w-3/5 text-white font-semibold py-3.5 text-[15px] rounded-xl"
                                        onClick={handleRegister}
                                        onMouseEnter={handleBtnEnter}
                                        onMouseLeave={handleBtnLeave}
                                        onMouseDown={handleBtnDown}
                                        onMouseUp={handleBtnUp}
                                    >
                                        Create account
                                    </button>
                                </div>
                            </>
                        )}
                    </div>

                    <div className="bcg-footer flex items-center gap-3 my-6">
                        <span className="flex-1 h-px bg-[#E7F1EA]" />
                        <span className="text-xs text-[#8AA095]">or</span>
                        <span className="flex-1 h-px bg-[#E7F1EA]" />
                    </div>

                    <p className="bcg-footer text-center text-[#5B6B61] text-sm">
                        Already have an account?{" "}
                        <Link to="/" className="text-[#2D8659] font-medium hover:underline">
                            Log in here
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Register;