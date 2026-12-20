import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AlertCircle, CheckCircle2, Eye, EyeOff } from "lucide-react";
import { useUser } from "../context/UserContext";
import AuthShell from "./AuthShell";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59A14.5 14.5 0 0 1 9.5 24c0-1.59.28-3.14.76-4.59l-7.98-6.19A23.99 23.99 0 0 0 0 24c0 3.77.9 7.35 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
);

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { loginUser } = useUser();
  const [showPassword, setShowPassword] = useState(false);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState({ identifier: "", password: "", api: "" });
  const [loading, setLoading] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const identifierRef = useRef(null);
  const passwordRef = useRef(null);
  const justRegistered = Boolean(location.state?.registered);

  useEffect(() => { identifierRef.current?.focus(); }, []);

  const validateForm = () => {
    const next = { identifier: "", password: "" };
    const value = identifier.trim();
    if (!value) next.identifier = "Enter your username or email.";
    else if (value.includes("@") && !EMAIL_RE.test(value)) next.identifier = "Enter a valid email address.";
    if (!password.trim()) next.password = "Enter your password.";
    setError((prev) => ({ ...prev, ...next }));
    if (next.identifier) identifierRef.current?.focus();
    else if (next.password) passwordRef.current?.focus();
    return !next.identifier && !next.password;
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    if (loading) return;
    if (!validateForm()) { setShakeKey((key) => key + 1); return; }

    setLoading(true);
    setError((prev) => ({ ...prev, api: "" }));
    try {
      const value = identifier.trim();
      const isEmail = value.includes("@");
      // Frontend only for now: the backend still reads `username`; `email` is sent too for when it supports it.
      const result = await loginUser({
        username: value,
        email: isEmail ? value.toLowerCase() : undefined,
        password,
      });
      if (result.success) {
        navigate("/dashboard");
      } else {
        setError((prev) => ({ ...prev, api: result.error || "Sign in failed. Check your username or email and password." }));
        setShakeKey((key) => key + 1);
      }
    } catch (err) {
      console.error("Login error:", err);
      setError((prev) => ({ ...prev, api: "Something went wrong on our side. Try again in a moment." }));
      setShakeKey((key) => key + 1);
    } finally {
      setLoading(false);
    }
  };

  const clearField = (field, setter) => (event) => {
    setter(event.target.value);
    if (error[field] || error.api) setError((prev) => ({ ...prev, [field]: "", api: "" }));
  };

  const handleGoogle = () => {
    // Frontend only: sambungkan ke Google OAuth saat backend siap.
    setError((prev) => ({ ...prev, api: "Google sign-in is not connected yet." }));
  };

  return (
    <AuthShell title="Sign in">
      <h1>Sign in</h1>
      <p className="auth-sub">Use your B-Code workspace account.</p>

      {justRegistered && !error.api && (
        <div className="notice is-ok" role="status"><CheckCircle2 size={16} aria-hidden="true" />Account created. Sign in to open your workspace.</div>
      )}

      <form onSubmit={handleLogin} noValidate key={shakeKey} className={shakeKey ? "shake" : ""}>
        <div className="field">
          <label htmlFor="login-username">Username or email</label>
          <div className="field-input">
            <input
              id="login-username" ref={identifierRef} type="text" autoComplete="username" autoCapitalize="none" spellCheck={false}
              placeholder="rina.warehouse or you@company.com" value={identifier} onChange={clearField("identifier", setIdentifier)}
              className={error.identifier ? "is-invalid" : ""} aria-invalid={Boolean(error.identifier)} aria-describedby={error.identifier ? "login-username-error" : undefined}
            />
          </div>
          {error.identifier && <p className="field-error" id="login-username-error"><AlertCircle size={14} aria-hidden="true" />{error.identifier}</p>}
        </div>

        <div className="field">
          <label htmlFor="login-password">Password</label>
          <div className="field-input">
            <input
              id="login-password" ref={passwordRef} type={showPassword ? "text" : "password"} autoComplete="current-password"
              placeholder="Your password" value={password} onChange={clearField("password", setPassword)}
              onKeyUp={(event) => setCapsLock(event.getModifierState?.("CapsLock") || false)} onBlur={() => setCapsLock(false)}
              className={error.password ? "is-invalid" : ""} style={{ paddingRight: 48 }}
              aria-invalid={Boolean(error.password)} aria-describedby={error.password ? "login-password-error" : undefined}
            />
            <button type="button" className="field-toggle" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {capsLock && <p className="field-hint" role="status">Caps Lock is on.</p>}
          {error.password && <p className="field-error" id="login-password-error"><AlertCircle size={14} aria-hidden="true" />{error.password}</p>}
        </div>

        {error.api && <div className="notice is-error" role="alert" style={{ marginTop: 20 }}><AlertCircle size={16} aria-hidden="true" /><span>{error.api}</span></div>}

        <button type="submit" className="btn-primary" disabled={loading} style={{ marginTop: error.api ? 0 : 24 }}>
          {loading ? <><span className="spinner" aria-hidden="true" />Signing in</> : "Sign in"}
        </button>
      </form>

      <div className="auth-divider">or</div>
      <button
        type="button"
        className="btn-outline"
        onClick={handleGoogle}
        disabled={loading}
        style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}
      >
        <GoogleIcon />
        Continue with Google
      </button>

      <div className="auth-divider">New to B-Code?</div>
      <button type="button" className="btn-outline" onClick={() => navigate("/register")}>Create an account</button>
      <p className="sr-only"><Link to="/register">Create an account</Link></p>
    </AuthShell>
  );
};

export default Login;