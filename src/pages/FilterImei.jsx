import { useMemo, useState } from "react";
import { AlertTriangle, Check, ClipboardPaste, Copy, Download, Eraser } from "lucide-react";

// Luhn check used by every IMEI: doubles each second digit from the right.
function passesLuhn(digits) {
  let sum = 0;
  for (let i = 0; i < digits.length; i += 1) {
    let value = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) { value *= 2; if (value > 9) value -= 9; }
    sum += value;
  }
  return sum % 10 === 0;
}

const SEPARATORS = [
  { id: "newline", label: "New line", join: "\n" },
  { id: "comma", label: "Comma", join: ", " },
  { id: "space", label: "Space", join: " " },
  { id: "tab", label: "Tab", join: "\t" },
];

function parse(text, mode) {
  const tokens = text.split(/[\n\r,;\t ]+/).map((token) => token.trim()).filter(Boolean);
  const seen = new Set();
  const items = [];
  const skipped = [];

  tokens.forEach((token) => {
    if (mode === "any") {
      const duplicate = seen.has(token);
      seen.add(token);
      items.push({ value: token, status: duplicate ? "dup" : "ok" });
      return;
    }
    const digits = token.replace(/[^0-9]/g, "");
    if (digits.length !== 15) { skipped.push(token); return; }
    const duplicate = seen.has(digits);
    seen.add(digits);
    items.push({ value: digits, status: duplicate ? "dup" : passesLuhn(digits) ? "ok" : "bad" });
  });
  return { items, skipped, total: tokens.length };
}

export default function FilterImei() {
  const [input, setInput] = useState("");
  const [mode, setMode] = useState("imei");
  const [separator, setSeparator] = useState("newline");
  const [dropDuplicates, setDropDuplicates] = useState(true);
  const [onlyValid, setOnlyValid] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");

  const parsed = useMemo(() => parse(input, mode), [input, mode]);
  const counts = useMemo(() => ({
    ok: parsed.items.filter((item) => item.status === "ok").length,
    bad: parsed.items.filter((item) => item.status === "bad").length,
    dup: parsed.items.filter((item) => item.status === "dup").length,
  }), [parsed]);

  const output = useMemo(() => parsed.items.filter((item) => {
    if (dropDuplicates && item.status === "dup") return false;
    if (mode === "imei" && onlyValid && item.status === "bad") return false;
    return true;
  }), [parsed, dropDuplicates, onlyValid, mode]);
  const outputText = output.map((item) => item.value).join(SEPARATORS.find((option) => option.id === separator).join);

  const handleCopy = async () => {
    if (!outputText) return;
    try {
      await navigator.clipboard.writeText(outputText);
      setCopied(true);
      setCopyError("");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopyError("This browser blocked clipboard access. Select the list and copy it manually.");
      setCopied(false);
    }
  };

  const handleDownload = () => {
    if (!output.length) return;
    const rows = ["value,status", ...output.map((item) => `${item.value},${item.status === "bad" ? "fails_check" : item.status === "dup" ? "duplicate" : "ok"}`)];
    const url = URL.createObjectURL(new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `imei-list-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handlePaste = async () => {
    try { setInput(await navigator.clipboard.readText()); setCopied(false); }
    catch { setCopyError("This browser blocked clipboard access. Paste into the box with Ctrl+V instead."); }
  };

  const clear = () => { setInput(""); setCopied(false); setCopyError(""); };
  const hasInput = input.trim().length > 0;

  return (
    <div className="workspace-tool-page mx-auto max-w-6xl space-y-6">
      <div className="workspace-page-heading">
        <div>
          <p className="text-[12.5px] font-medium text-slate-500">Device tools</p>
          <h1>IMEI Tools</h1>
          <p className="mt-1 max-w-2xl">Paste a list from a spreadsheet, a chat or a delivery note. Get back clean identifiers, checked and ready to copy. Nothing leaves this browser tab.</p>
        </div>
        <div className="seg" role="group" aria-label="What to extract">
          <button type="button" aria-pressed={mode === "imei"} onClick={() => setMode("imei")}>IMEI numbers</button>
          <button type="button" aria-pressed={mode === "any"} onClick={() => setMode("any")}>Any identifier</button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="panel" aria-labelledby="imei-in">
          <div className="panel-head">
            <div><h2 id="imei-in">Your list</h2><p>{mode === "imei" ? "15-digit IMEIs are found even when mixed with names, spaces or dashes." : "Each word, line or comma-separated value is treated as one identifier."}</p></div>
          </div>
          <div className="panel-body">
            <label htmlFor="imei-input" className="sr-only">List to clean</label>
            <textarea
              id="imei-input" value={input} onChange={(event) => { setInput(event.target.value); setCopied(false); setCopyError(""); }}
              placeholder={mode === "imei" ? "356938035643809\n35-693803-564380-9, 490154203237518\nBatch 2: 358240051111110" : "SN-88213\nSN-88214, SN-88215"}
              spellCheck={false} className="w-full resize-y p-3.5 leading-6" style={{ minHeight: 300 }}
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-slate-500">{hasInput ? `${parsed.total.toLocaleString("en-US")} ${parsed.total === 1 ? "entry" : "entries"} read` : "Waiting for a list"}</p>
              <div className="flex gap-2">
                <button type="button" onClick={handlePaste} className="btn-ghost"><ClipboardPaste size={14} aria-hidden="true" />Paste</button>
                <button type="button" onClick={clear} disabled={!hasInput} className="btn-ghost"><Eraser size={14} aria-hidden="true" />Clear</button>
              </div>
            </div>
          </div>
        </section>

        <section className="panel" aria-labelledby="imei-out">
          <div className="panel-head">
            <div><h2 id="imei-out">Result</h2><p aria-live="polite">{hasInput ? `${output.length.toLocaleString("en-US")} ready to copy` : "Your cleaned list appears here."}</p></div>
            <div className="flex gap-2">
            <button type="button" onClick={handleDownload} disabled={!output.length} className="btn-ghost" style={{ height: 38 }} title="Download as CSV"><Download size={14} aria-hidden="true" />CSV</button>
            <button type="button" onClick={handleCopy} disabled={!outputText} className="ops-button ops-button-md ops-button-primary" style={{ minWidth: 132 }}>
              {copied ? <><Check size={15} aria-hidden="true" />Copied</> : <><Copy size={15} aria-hidden="true" />Copy {output.length || ""} {output.length === 1 ? "item" : "items"}</>}
            </button>
            </div>
          </div>
          <div className="panel-body">
            {hasInput && (
              <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Summary">
                {[
                  ["Found", parsed.items.length, "text-slate-900"],
                  [mode === "imei" ? "Valid" : "Unique", mode === "imei" ? counts.ok : counts.ok, "text-emerald-700"],
                  [mode === "imei" ? "Fails check" : "Skipped", mode === "imei" ? counts.bad : 0, counts.bad ? "text-rose-700" : "text-slate-400"],
                  ["Duplicates", counts.dup, counts.dup ? "text-amber-700" : "text-slate-400"],
                ].map(([label, value, tone]) => (
                  <div key={label} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5">
                    <p className="text-xs text-slate-500">{label}</p>
                    <p className={`mt-0.5 text-xl font-semibold tabular-nums ${tone}`} style={{ fontFamily: "var(--font-display)" }}>{value.toLocaleString("en-US")}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-3 text-[13px]">
              <label className="inline-flex cursor-pointer items-center gap-2"><input type="checkbox" checked={dropDuplicates} onChange={(event) => setDropDuplicates(event.target.checked)} />Remove duplicates</label>
              {mode === "imei" && <label className="inline-flex cursor-pointer items-center gap-2"><input type="checkbox" checked={onlyValid} onChange={(event) => setOnlyValid(event.target.checked)} />Only IMEIs that pass the check</label>}
              <div className="ml-auto inline-flex items-center gap-2">
                <span className="text-slate-500">Separate with</span>
                <div className="seg" role="group" aria-label="Separator">
                  {SEPARATORS.map((option) => <button key={option.id} type="button" aria-pressed={separator === option.id} onClick={() => setSeparator(option.id)} style={{ minWidth: 0, padding: "0 9px" }}>{option.label}</button>)}
                </div>
              </div>
            </div>

            {output.length > 0 ? (
              <div className="max-h-[300px] overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="flex flex-wrap gap-1.5">
                  {output.map((item, index) => (
                    <span key={`${item.value}-${index}`} className={`imei-chip ${item.status === "bad" ? "is-bad" : item.status === "dup" ? "is-dup" : "is-ok"}`} title={item.status === "bad" ? "This number does not pass the IMEI check digit test. Look for a typo." : item.status === "dup" ? "Appears more than once" : "Passes the IMEI check"}>
                      {item.status === "bad" && <AlertTriangle size={12} aria-hidden="true" />}{item.value}
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex min-h-[200px] flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 px-6 text-center">
                <p className="text-sm font-semibold text-slate-700">{hasInput ? (mode === "imei" ? "No 15-digit IMEI found" : "Nothing to show") : "Nothing to clean yet"}</p>
                <p className="mt-1 max-w-xs text-xs text-slate-500">{hasInput && mode === "imei" ? "Check that each number has 15 digits, or switch to “Any identifier” for serial numbers." : "Paste a list on the left. Results update as you type."}</p>
              </div>
            )}

            {parsed.skipped.length > 0 && (
              <p className="mt-3 flex items-start gap-2 text-xs text-slate-500"><AlertTriangle size={14} className="mt-0.5 shrink-0 text-amber-600" aria-hidden="true" />{parsed.skipped.length} {parsed.skipped.length === 1 ? "entry was" : "entries were"} ignored because {parsed.skipped.length === 1 ? "it does" : "they do"} not have 15 digits, for example “{parsed.skipped[0].slice(0, 24)}”.</p>
            )}
            {copyError && <p className="mt-3 text-xs text-rose-700" role="alert">{copyError}</p>}
          </div>
        </section>
      </div>
    </div>
  );
}
