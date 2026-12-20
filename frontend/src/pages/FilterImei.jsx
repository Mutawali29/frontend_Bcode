import { useState } from "react";
import { Check, Copy, ListFilter, RotateCcw, Search } from "lucide-react";

export default function FilterImei() {
  const [imei, setImei] = useState("");
  const [filteredImei, setFilteredImei] = useState("");
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");

  const handleFilter = () => {
    setFilteredImei(imei);
    setCopied(false);
    setCopyError("");
  };

  const handleCopy = async () => {
    if (!filteredImei) return;
    try {
      await navigator.clipboard.writeText(filteredImei);
      setCopied(true);
      setCopyError("");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopyError("Clipboard access is unavailable. Select and copy the result manually.");
      setCopied(false);
    }
  };

  const handleClear = () => {
    setImei("");
    setFilteredImei("");
    setCopied(false);
    setCopyError("");
  };

  return (
    <div className="workspace-tool-page mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-blue-700">
            <Search size={14} /> Device tools / Identifier utility
          </div>
          <h1>IMEI &amp; Identifier Search</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Prepare and copy identifier text in a focused workspace. Your input stays in this browser page.
          </p>
        </div>
        <span className="inline-flex w-fit items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-700">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Ready to use
        </span>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-6 flex items-start gap-3 border-b border-slate-100 pb-5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
            <ListFilter size={19} />
          </span>
          <div>
            <h2>Identifier workspace</h2>
            <p className="mt-1 text-xs leading-5 text-slate-500">Enter the identifier content, then prepare the result in the output panel.</p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="flex min-w-0 flex-col">
            <label htmlFor="imei-input" className="mb-2 text-xs font-semibold text-slate-700">Input</label>
            <textarea
              id="imei-input"
              value={imei}
              onChange={(event) => setImei(event.target.value)}
              placeholder="Paste or enter IMEI / identifier text here..."
              className="min-h-[230px] w-full flex-1 resize-y rounded-xl border border-slate-200 bg-white p-4 font-mono text-sm leading-6 text-slate-700 placeholder:font-sans placeholder:text-slate-400"
              spellCheck="false"
            />
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleFilter}
                disabled={!imei.trim()}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <ListFilter size={16} /> Prepare result
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50"
              >
                <RotateCcw size={15} /> Clear
              </button>
            </div>
          </div>

          <div className="flex min-w-0 flex-col rounded-xl border border-slate-200 bg-slate-50/80 p-4 sm:p-5">
            <div className="mb-2 flex items-center justify-between gap-3">
              <label htmlFor="imei-output" className="text-xs font-semibold text-slate-700">Output</label>
              <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400">Read only</span>
            </div>
            <textarea
              id="imei-output"
              value={filteredImei}
              readOnly
              placeholder="Your prepared result will appear here..."
              className="min-h-[230px] w-full flex-1 resize-y rounded-xl border border-slate-200 bg-white p-4 font-mono text-sm leading-6 text-slate-700 placeholder:font-sans placeholder:text-slate-400"
              spellCheck="false"
            />
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <span className="text-[11px] text-slate-400">{filteredImei ? `${filteredImei.length.toLocaleString()} characters` : "No output yet"}</span>
              <button
                type="button"
                onClick={handleCopy}
                disabled={!filteredImei}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
              >
                {copied ? <Check size={16} className="text-emerald-600" /> : <Copy size={16} />}
                {copied ? "Copied" : "Copy result"}
              </button>
            </div>
            {copyError && <p role="alert" className="mt-3 text-xs text-rose-600">{copyError}</p>}
          </div>
        </div>
      </section>

      <div className="flex items-start gap-2 rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-3 text-xs leading-5 text-blue-800">
        <Search size={15} className="mt-0.5 shrink-0" />
        <p>Use this utility to prepare identifier text for your workflow. It does not verify an IMEI against a carrier, manufacturer, or regulatory registry.</p>
      </div>
    </div>
  );
}
