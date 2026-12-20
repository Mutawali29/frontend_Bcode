import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AlertCircle, CheckCircle2, Eye, EyeOff } from "lucide-react";
import { useUser } from "../context/UserContext";
import AuthShell from "./AuthShell";

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { loginUser } = useUser();
  const [showPassword, setShowPassword] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState({ username: "", password: "", api: "" });
  const [loading, setLoading] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const usernameRef = useRef(null);
  const passwordRef = useRef(null);
  const justRegistered = Boolean(location.state?.registered);

  useEffect(() => { usernameRef.current?.focus(); }, []);

  const validateForm = () => {
    const next = { username: "", password: "" };
    if (!username.trim()) next.username = "Enter your username.";
    if (!password.trim()) next.password = "Enter your password.";
    setError((prev) => ({ ...prev, ...next }));
    if (next.username) usernameRef.current?.focus();
    else if (next.password) passwordRef.current?.focus();
    return !next.username && !next.password;
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    if (loading) return;
    if (!validateForm()) { setShakeKey((key) => key + 1); return; }

    setLoading(true);
    setError((prev) => ({ ...prev, api: "" }));
    try {
      const result = await loginUser({ username, password });
      if (result.success) {
        navigate("/dashboard");
      } else {
        setError((prev) => ({ ...prev, api: result.error || "Sign in failed. Check your username and password." }));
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

  return (
    <AuthShell title="Sign in">
      <h1>Sign in</h1>
      <p className="auth-sub">Use your B-Code workspace account.</p>

      {justRegistered && !error.api && (
        <div className="notice is-ok" role="status"><CheckCircle2 size={16} aria-hidden="true" />Account created. Sign in to open your workspace.</div>
      )}

      <form onSubmit={handleLogin} noValidate key={shakeKey} className={shakeKey ? "shake" : ""}>
        <div className="field">
          <label htmlFor="login-username">Username</label>
          <div className="field-input">
            <input
              id="login-username" ref={usernameRef} type="text" autoComplete="username" autoCapitalize="none" spellCheck={false}
              placeholder="e.g. rina.warehouse" value={username} onChange={clearField("username", setUsername)}
              className={error.username ? "is-invalid" : ""} aria-invalid={Boolean(error.username)} aria-describedby={error.username ? "login-username-error" : undefined}
            />
          </div>
          {error.username && <p className="field-error" id="login-username-error"><AlertCircle size={14} aria-hidden="true" />{error.username}</p>}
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

      <div className="auth-divider">New to B-Code?</div>
      <button type="button" className="btn-outline" onClick={() => navigate("/register")}>Create an account</button>
      <p className="sr-only"><Link to="/register">Create an account</Link></p>
    </AuthShell>
  );
};

export default Login;
