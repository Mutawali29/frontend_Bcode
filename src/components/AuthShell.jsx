import { useEffect } from "react";
import { ScanLine } from "lucide-react";

// Deterministic bar pattern so the label looks like a real Code 128 print without a library call.
const IMEI = "356938035643809";
const BARS = (() => {
  const bars = [];
  let x = 0;
  let seed = 7;
  let ink = true;
  while (x < 292) {
    seed = (seed * 31 + 17) % 97;
    const width = 1 + (seed % 4);
    if (ink) bars.push({ x, width });
    x += width;
    ink = !ink;
  }
  return bars;
})();

function ScanLabel() {
  return (
    <div className="auth-label" aria-hidden="true">
      <div className="auth-label-head"><b>iPhone 15 Pro · 256 GB</b><span>Unit label</span></div>
      <svg className="auth-barcode" viewBox="0 0 296 84" preserveAspectRatio="none">
        {BARS.map((bar) => <rect key={bar.x} x={bar.x} y="0" width={bar.width} height="84" fill="#0E1D31" />)}
      </svg>
      <div className="auth-imei"><span>{IMEI.replace(/(\d{2})(\d{6})(\d{6})(\d)/, "$1 $2 $3 $4")}</span><small>IMEI</small></div>
      <span className="auth-laser" />
      <span className="auth-read"><ScanLine size={14} /> Read and matched to stock</span>
    </div>
  );
}

/** Shared frame for sign in and account creation. */
export default function AuthShell({ children, title = "Sign in" }) {
  useEffect(() => { document.title = `${title} · B-Code`; }, [title]);
  return (
    <div className="auth">
      <aside className="auth-side">
        <div className="auth-brand"><img src="/bcode-mark.svg" alt="" />B-Code</div>
        <div>
          <div className="auth-pitch">
            <h2>Every device, from the supplier’s box to the customer’s hand.</h2>
            <p>Print labels, track each IMEI through stock, and see what sold, what is on repair and what went missing.</p>
          </div>
          <div className="mt-10"><ScanLabel /></div>
        </div>
        <p className="auth-foot">© {new Date().getFullYear()} B-Code Device Operations</p>
      </aside>
      <main className="auth-main">
        <div className="auth-card">
          <div className="auth-mobile-brand"><img src="/bcode-mark.svg" alt="" />B-Code</div>
          {children}
        </div>
      </main>
    </div>
  );
}
