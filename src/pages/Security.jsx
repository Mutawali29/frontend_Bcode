import React, { useMemo, useState } from "react";
import { CheckCircle2, Eye, EyeOff, KeyRound, ShieldCheck, XCircle } from "lucide-react";
import { useUser } from "../context/UserContext";

const inputClass = "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-50";

export default function Security() {
  const { changePassword } = useUser();
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [visible, setVisible] = useState({ current: false, next: false, confirm: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const passwordChecks = useMemo(() => ({
    length: form.newPassword.length >= 12,
    lower: /[a-z]/.test(form.newPassword),
    upper: /[A-Z]/.test(form.newPassword),
    number: /[0-9]/.test(form.newPassword),
  }), [form.newPassword]);

  const update = (key, value) => { setForm((prev) => ({ ...prev, [key]: value })); setError(""); setSuccess(""); };
  const submit = async (event) => {
    event.preventDefault(); setError(""); setSuccess("");
    if (!form.currentPassword || !form.newPassword || !form.confirmPassword) return setError("Fill in all password fields.");
    if (Object.values(passwordChecks).some((ok) => !ok)) return setError("Password baru harus minimal 12 karakter dan mengandung huruf kecil, huruf besar, serta angka.");
    if (form.newPassword !== form.confirmPassword) return setError("Konfirmasi password baru tidak cocok.");
    setBusy(true);
    const result = await changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword });
    setBusy(false);
    if (!result.success) return setError(result.error || "Could not update the password.");
    setSuccess(result.message || "Password updated. Your other sessions were signed out.");
    setForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
  };

  const passwordField = (key, label, showKey, placeholder) => (
    <label className="block space-y-1.5">
      <span className="text-sm font-semibold text-slate-700">{label}</span>
      <span className="relative block">
        <input required autoComplete={key === "currentPassword" ? "current-password" : "new-password"} type={visible[showKey] ? "text" : "password"} value={form[key]} onChange={(e) => update(key, e.target.value)} className={`${inputClass} pr-12`} placeholder={placeholder}/>
        <button type="button" onClick={() => setVisible((prev) => ({ ...prev, [showKey]: !prev[showKey] }))} className="absolute inset-y-0 right-3 flex items-center text-slate-400 hover:text-slate-700" aria-label={visible[showKey] ? "Hide password" : "Show password"}>
          {visible[showKey] ? <EyeOff size={18}/> : <Eye size={18}/>}
        </button>
      </span>
    </label>
  );

  return <div className="mx-auto max-w-3xl space-y-6 p-5 sm:p-7">
    <div className="flex items-start gap-3"><span className="rounded-xl bg-blue-50 p-3 text-blue-700"><ShieldCheck size={22}/></span><div><h2 className="text-xl font-bold text-slate-900">Account security</h2><p className="mt-1 text-sm text-slate-500">Change your password. Existing sessions on other devices will be revoked after the change.</p></div></div>
    {error && <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"><XCircle size={17} className="mt-0.5 shrink-0"/>{error}</div>}
    {success && <div role="status" className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"><CheckCircle2 size={17} className="mt-0.5 shrink-0"/>{success}</div>}
    <form onSubmit={submit} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      {passwordField("currentPassword", "Current password", "current", "Enter current password")}
      {passwordField("newPassword", "New password", "next", "At least 12 characters")}
      <div className="grid gap-2 sm:grid-cols-2">
        {[ ["length", "At least 12 characters"], ["lower", "Lowercase letter"], ["upper", "Uppercase letter"], ["number", "Number" ] ].map(([key, label]) => <p key={key} className={`flex items-center gap-2 text-xs ${passwordChecks[key] ? "text-emerald-700" : "text-slate-400"}`}><CheckCircle2 size={14}/>{label}</p>)}
      </div>
      {passwordField("confirmPassword", "Confirm new password", "confirm", "Re-enter new password")}
      <div className="flex justify-end"><button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"><KeyRound size={16}/>{busy ? "Updating…" : "Update password"}</button></div>
    </form>
    <div className="rounded-xl bg-slate-50 p-4 text-xs leading-5 text-slate-500">For security, successful password changes revoke existing tokens. You will remain signed in with a newly issued token on this device. Login activity history is not shown here because this installation does not yet collect a complete login audit trail.</div>
  </div>;
}
