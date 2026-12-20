import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";

/** Warehouse Wi-Fi drops. Say so, instead of letting a save fail without explanation. */
export default function OfflineBanner() {
  const [online, setOnline] = useState(() => (typeof navigator === "undefined" ? true : navigator.onLine));
  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => { window.removeEventListener("online", up); window.removeEventListener("offline", down); };
  }, []);
  if (online) return null;
  return <div className="offline-banner" role="status"><WifiOff size={15} aria-hidden="true" />You are offline. Changes cannot be saved until the connection returns.</div>;
}
