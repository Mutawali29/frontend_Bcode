import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowLeft, Eye, EyeOff, Info } from "lucide-react";
import AuthShell from "./AuthShell";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Lightweight strength check: a handful of regex tests, recalculated only when the password changes.
const getPasswordStrength = (pwd) => {
  if (!pwd) return null;
  let score = 0;
  if (pwd.length >= 8) score++;
  if (pwd.length >= 12) score++;
  if (/[a-z]/.test(pwd) && /[A-Z]/.test(pwd)) score++;
  if (/\d/.test(pwd)) score++;
  if (/[^A-Za-z0-9]/.test(pwd)) score++;

  const levels = [
    { label: "Weak", color: "#C92A2D", hint: "Use 8 or more characters with letters, numbers and symbols." },
    { label: "Weak", color: "#C92A2D", hint: "Use 8 or more characters with letters, numbers and symbols." },
    { label: "Fair", color: "#D99A1E", hint: "Add a symbol or a few more characters." },
    { label: "Good", color: "#3A93A4", hint: "A longer password makes it safer still." },
    { label: "Strong", color: "#15803D", hint: "This is a strong password." },
    { label: "Strong", color: "#15803D", hint: "This is a strong password." },
  ];
  return { score, filledSegments: Math.min(score, 4), ...levels[score] };
};

const Register = () => {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [sentCode, setSentCode] = useState(""); // Debug builds only: the backend echoes the code.
  const [error, setError] = useState({ username: "", email: "", password: "", verification: "", form: "" });
  const [step, setStep] = useState(1); // 1: account details, 2: email verification
  const [isVerifying, setIsVerifying] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);

  const passwordStrength = useMemo(() => getPasswordStrength(password), [password]);
  const clear = (field) => setError((prev) => ({ ...prev, [field]: "", form: "" }));

  const validateForm = () => {
    const next = { username: "", email: "", password: "", verification: "", form: "" };
    if (!username.trim()) next.username = "Choose a username.";
    else if (username.includes("@")) next.username = "Username cannot contain @. Use your email in the field below.";
    if (!email.trim()) next.email = "Enter your email address.";
    else if (!EMAIL_RE.test(email.trim())) next.email = "Enter a valid email address.";
    if (!password.trim()) next.password = "Create a password.";
    setError(next);
    return !next.username && !next.email && !next.password;
  };

  const handleSendVerification = async (event) => {
    event?.preventDefault();
    if (isVerifying || !validateForm()) return;

    setIsVerifying(true);
    try {
      const response = await fetch(`${API_URL}/send-verification`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase(), username: username.trim() }),
      });
      const data = await response.json();
      if (response.ok) {
        if (data.code) setSentCode(data.code);
        setStep(2);
      } else {
        setError((prev) => ({ ...prev, email: data.message || "We could not send a code to that address." }));
      }
    } catch (err) {
      console.error("Error sending verification:", err);
      setError((prev) => ({ ...prev, email: "We could not reach the server. Try again in a moment." }));
    } finally {
      setIsVerifying(false);
    }
  };

  const handleRegister = async (event) => {
    event?.preventDefault();
    if (isRegistering) return;
    if (!verificationCode.trim()) {
      setError((prev) => ({ ...prev, verification: "Enter the code from your email." }));
      return;
    }

    setIsRegistering(true);
    try {
      const response = await fetch(`${API_URL}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim(),
          email: email.trim().toLowerCase(),
          password,
          verificationCode: verificationCode.trim(),
        }),
      });
      const data = await response.json();
      if (response.ok) {
        navigate("/", { state: { registered: true } });
      } else if (data.field === "verification") {
        setError((prev) => ({ ...prev, verification: data.message }));
      } else {
        setError((prev) => ({ ...prev, form: data.message || "We could not create your account." }));
      }
    } catch (err) {
      console.error("Error during registration:", err);
      setError((prev) => ({ ...prev, form: "We could not reach the server. Try again in a moment." }));
    } finally {
      setIsRegistering(false);
    }
  };

  const fieldError = (id, message) => message && <p className="field-error" id={id}><AlertCircle size={14} aria-hidden="true" />{message}</p>;

  return (
    <AuthShell title="Create account">
      <div className="steps" role="img" aria-label={`Step ${step} of 2`}>
        <span className="is-done" /><span className={step === 2 ? "is-done" : ""} />
      </div>
      <h1>{step === 1 ? "Create your account" : "Check your email"}</h1>
      <p className="auth-sub">
        {step === 1 ? "Set up access to the B-Code workspace." : <>We sent a verification code to <strong className="text-slate-900">{email}</strong>.</>}
      </p>

      {error.form && <div className="notice is-error" role="alert"><AlertCircle size={16} aria-hidden="true" /><span>{error.form}</span></div>}

      {step === 1 ? (
        <form onSubmit={handleSendVerification} noValidate>
          <div className="field">
            <label htmlFor="reg-username">Username</label>
            <input id="reg-username" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder="Choose a username"
              value={username} onChange={(e) => { setUsername(e.target.value); clear("username"); }}
              className={error.username ? "is-invalid" : ""} aria-invalid={Boolean(error.username)} aria-describedby={error.username ? "reg-username-error" : undefined} />
            {fieldError("reg-username-error", error.username)}
          </div>

          <div className="field">
            <label htmlFor="reg-email">Email</label>
            <input id="reg-email" type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} placeholder="you@company.com"
              value={email} onChange={(e) => { setEmail(e.target.value); clear("email"); }}
              className={error.email ? "is-invalid" : ""} aria-invalid={Boolean(error.email)} aria-describedby={error.email ? "reg-email-error" : undefined} />
            {fieldError("reg-email-error", error.email)}
          </div>

          <div className="field">
            <label htmlFor="reg-password">Password</label>
            <div className="field-input">
              <input id="reg-password" type={showPassword ? "text" : "password"} autoComplete="new-password" placeholder="Create a password"
                value={password} onChange={(e) => { setPassword(e.target.value); clear("password"); }}
                className={error.password ? "is-invalid" : ""} style={{ paddingRight: 48 }}
                aria-invalid={Boolean(error.password)} aria-describedby={error.password ? "reg-password-error" : undefined} />
              <button type="button" className="field-toggle" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {fieldError("reg-password-error", error.password)}
            {passwordStrength && (
              <div aria-live="polite">
                <div className="strength" aria-hidden="true">
                  {[0, 1, 2, 3].map((seg) => (
                    <span key={seg}><i style={{ width: seg < passwordStrength.filledSegments ? "100%" : "0%", backgroundColor: passwordStrength.color }} /></span>
                  ))}
                </div>
                <p className="field-hint"><strong style={{ color: passwordStrength.color }}>{passwordStrength.label}.</strong> {passwordStrength.hint}</p>
              </div>
            )}
          </div>

          <button type="submit" className="btn-primary" disabled={isVerifying} style={{ marginTop: 24 }}>
            {isVerifying ? <><span className="spinner" aria-hidden="true" />Sending code</> : "Send verification code"}
          </button>
        </form>
      ) : (
        <form onSubmit={handleRegister} noValidate>
          {sentCode && (
            <div className="notice is-warn"><Info size={16} aria-hidden="true" /><span>Debug mode. Verification code: <strong className="font-mono">{sentCode}</strong></span></div>
          )}
          <div className="field">
            <label htmlFor="reg-code">Verification code</label>
            <input id="reg-code" type="text" inputMode="numeric" autoComplete="one-time-code" autoFocus placeholder="000000" maxLength={8}
              value={verificationCode} onChange={(e) => { setVerificationCode(e.target.value); clear("verification"); }}
              className={`code-input ${error.verification ? "is-invalid" : ""}`} aria-invalid={Boolean(error.verification)} aria-describedby={error.verification ? "reg-code-error" : undefined} />
            {fieldError("reg-code-error", error.verification)}
          </div>
          <div style={{ display: "flex", gap: 12, marginTop: 24 }}>
            <button type="button" className="btn-outline" style={{ width: "36%", height: 48 }} onClick={() => { setStep(1); clear("verification"); }}><ArrowLeft size={16} aria-hidden="true" />Back</button>
            <button type="submit" className="btn-primary" disabled={isRegistering} style={{ width: "64%" }}>
              {isRegistering ? <><span className="spinner" aria-hidden="true" />Creating account</> : "Create account"}
            </button>
          </div>
        </form>
      )}

      <div className="auth-divider">Already registered?</div>
      <p className="text-center text-sm text-slate-600"><Link to="/" className="font-semibold text-blue-700 hover:underline">Sign in to your account</Link></p>
    </AuthShell>
  );
};

export default Register;