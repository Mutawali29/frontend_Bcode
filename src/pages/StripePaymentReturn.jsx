import { useEffect, useState } from "react";
import { CheckCircle2, Clock3, AlertCircle, XCircle, RefreshCw } from "lucide-react";
import api from "../lib/api";

const money = (value, currency) => {
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency: currency || "SGD", maximumFractionDigits: 2 }).format(Number(value || 0));
  } catch {
    return `${currency || ""} ${Number(value || 0).toFixed(2)}`;
  }
};

export default function StripePaymentReturn() {
  const params = new URLSearchParams(window.location.search);
  const isCancelled = params.get("status") === "cancelled";
  const sessionId = params.get("session_id");
  const [status, setStatus] = useState(isCancelled ? "cancelled" : "checking");
  const [details, setDetails] = useState(null);
  const [message, setMessage] = useState(isCancelled ? "The checkout was cancelled. No payment was recorded by B-Code." : "Verifying your payment with the payment provider.");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (isCancelled) return undefined;
    if (!sessionId) {
      setStatus("invalid");
      setMessage("The payment return link is incomplete. Please contact the seller for assistance.");
      return undefined;
    }

    let cancelled = false;
    let timer;
    let attempts = 0;

    const verify = async () => {
      try {
        const response = await api.get("/public/stripe/checkout-status", { params: { sessionId } });
        if (cancelled) return;
        const data = response.data?.data || {};
        setDetails(data);
        setStatus(data.status || "processing");
        setAttempt(attempts + 1);

        if (data.status === "paid") {
          setMessage("Your payment has been confirmed. Thank you.");
          return;
        }
        if (data.status === "review_required") {
          setMessage("The payment provider received your payment, but the seller needs to reconcile the transaction. Please contact the seller.");
          return;
        }
        if (["failed", "expired"].includes(data.status)) {
          setMessage(data.status === "expired" ? "This payment link has expired. Please contact the seller for a new link." : "The payment could not be completed. Please contact the seller or request a new payment link.");
          return;
        }
        attempts += 1;
        if (attempts < 10) {
          setMessage("Payment submitted. Waiting for secure confirmation from the payment provider…");
          timer = window.setTimeout(verify, 2000);
        } else {
          setMessage("Your payment is still being confirmed. You may safely close this page; the seller's system will update when confirmation arrives.");
        }
      } catch (error) {
        if (cancelled) return;
        setStatus("unavailable");
        setMessage(error?.response?.data?.message || "We could not retrieve the payment status right now. Please contact the seller if you have already paid.");
      }
    };

    verify();
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [isCancelled, sessionId]);

  const isPaid = status === "paid";
  const isFailed = ["failed", "expired", "cancelled", "invalid", "unavailable"].includes(status);
  const Icon = isPaid ? CheckCircle2 : isFailed ? (status === "cancelled" ? XCircle : AlertCircle) : Clock3;
  const iconClass = isPaid ? "text-emerald-600" : isFailed ? "text-amber-600" : "text-blue-600";

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <section className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-950 text-lg font-bold text-white">B</div>
        <p className="mt-5 text-xs font-bold uppercase tracking-[0.2em] text-blue-600">B-Code · Secure Checkout</p>
        <Icon className={`mx-auto mt-6 h-14 w-14 ${iconClass}`} strokeWidth={1.7}/>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
          {isPaid ? "Payment confirmed" : status === "cancelled" ? "Payment cancelled" : status === "expired" ? "Payment link expired" : status === "review_required" ? "Payment under review" : isFailed ? "Payment status unavailable" : "Verifying payment"}
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-600">{message}</p>
        {details && (
          <div className="mt-6 rounded-2xl bg-slate-50 p-4 text-left">
            <div className="flex items-center justify-between gap-4 text-sm">
              <span className="text-slate-500">Amount</span>
              <strong className="text-slate-900">{money(details.amount, details.currency)}</strong>
            </div>
            <div className="mt-2 flex items-center justify-between gap-4 text-sm">
              <span className="text-slate-500">Payment status</span>
              <strong className="capitalize text-slate-900">{String(details.status || "pending").replaceAll("_", " ")}</strong>
            </div>
          </div>
        )}
        {!isPaid && !isFailed && <div className="mt-6 inline-flex items-center gap-2 text-xs text-slate-400"><RefreshCw className="h-3.5 w-3.5 animate-spin"/>Secure status check {attempt ? `· ${attempt}/10` : ""}</div>}
        <p className="mt-7 text-xs leading-5 text-slate-400">This page does not process or collect payment details. Payment confirmation is received securely by B-Code from the payment provider.</p>
      </section>
    </main>
  );
}
