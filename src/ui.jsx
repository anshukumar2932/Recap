import React from "react";
import { Loader2 } from "lucide-react";

export function Button({ variant = "", icon: Icon, busy, children, className = "", ...props }) {
  return (
    <button
      type="button"
      className={`rc-btn ${variant} ${children ? "" : "icon"} ${className}`}
      {...props}
      disabled={props.disabled || busy}
    >
      {busy ? <Loader2 size={13} className="rc-spin" aria-hidden="true" /> : Icon && <Icon size={13} aria-hidden="true" />}
      {children}
    </button>
  );
}

export function Switch({ id, checked, onChange, disabled, label }) {
  return (
    <span className="rc-switch">
      <input
        id={id}
        type="checkbox"
        role="switch"
        aria-label={label}
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="rc-track" aria-hidden="true" />
    </span>
  );
}

// options: [{ value, label }]
export function Segmented({ value, options, onChange, disabled, label }) {
  return (
    <div className="rc-seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          disabled={disabled}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export const Chip = ({ kind = "", children }) => <span className={`rc-chip ${kind}`}>{children}</span>;
export const Dot = ({ kind = "" }) => <span className={`rc-dot ${kind}`} aria-hidden="true" />;
