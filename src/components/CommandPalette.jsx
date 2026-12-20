import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CornerDownLeft, Search } from "lucide-react";

// Highlights the matched part of a label without touching the markup around it.
function Highlight({ text, query }) {
  const index = query ? text.toLowerCase().indexOf(query.toLowerCase()) : -1;
  if (index < 0) return text;
  return <>{text.slice(0, index)}<mark>{text.slice(index, index + query.length)}</mark>{text.slice(index + query.length)}</>;
}

/**
 * Jump-to palette. `items` = [{ id, label, hint, group, icon, keywords, run }].
 * Opened from the top bar or with Ctrl/Cmd + K; closes on Escape or selection.
 */
export default function CommandPalette({ open, onClose, items }) {
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => `${item.label} ${item.hint || ""} ${item.keywords || ""} ${item.group}`.toLowerCase().includes(q));
  }, [items, query]);

  useEffect(() => {
    if (!open) return undefined;
    setQuery("");
    setCursor(0);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 10);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.clearTimeout(timer); document.body.style.overflow = previous; };
  }, [open]);

  useEffect(() => { setCursor(0); }, [query]);

  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [cursor, results]);

  if (!open) return null;

  const choose = (item) => { onClose(); item?.run?.(); };
  const onKeyDown = (event) => {
    if (event.key === "ArrowDown") { event.preventDefault(); setCursor((value) => Math.min(value + 1, results.length - 1)); }
    else if (event.key === "ArrowUp") { event.preventDefault(); setCursor((value) => Math.max(value - 1, 0)); }
    else if (event.key === "Enter") { event.preventDefault(); choose(results[cursor]); }
    else if (event.key === "Escape") { event.preventDefault(); onClose(); }
  };

  let lastGroup = null;
  return createPortal(
    <div className="cmdk-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="cmdk" role="dialog" aria-modal="true" aria-label="Search pages and actions" onKeyDown={onKeyDown}>
        <div className="cmdk-field">
          <Search size={18} aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search pages and actions"
            aria-label="Search pages and actions"
            role="combobox"
            aria-expanded="true"
            aria-controls="cmdk-results"
            autoComplete="off"
            spellCheck={false}
          />
          <span className="kbd">Esc</span>
        </div>
        <div className="cmdk-list" id="cmdk-results" role="listbox" ref={listRef}>
          {results.length === 0 && <p className="cmdk-empty">No page or action matches “{query}”. Try a shorter word, like “stock” or “barcode”.</p>}
          {results.map((item, index) => {
            const Icon = item.icon;
            const showHeading = item.group !== lastGroup;
            lastGroup = item.group;
            return (
              <div key={item.id}>
                {showHeading && <p className="cmdk-heading">{item.group}</p>}
                <button
                  type="button"
                  role="option"
                  aria-selected={index === cursor}
                  className="cmdk-item"
                  onMouseMove={() => setCursor(index)}
                  onClick={() => choose(item)}
                >
                  <span className="cmdk-item-icon"><Icon size={16} aria-hidden="true" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-medium"><Highlight text={item.label} query={query.trim()} /></span>
                    {item.hint && <small>{item.hint}</small>}
                  </span>
                  {index === cursor && <CornerDownLeft size={14} className="text-slate-400" aria-hidden="true" />}
                </button>
              </div>
            );
          })}
        </div>
        <div className="cmdk-foot">
          <span><span className="kbd">↑</span><span className="kbd">↓</span> Move</span>
          <span><span className="kbd">↵</span> Open</span>
          <span className="ml-auto">{results.length} {results.length === 1 ? "result" : "results"}</span>
        </div>
      </div>
    </div>,
    document.body,
  );
}
