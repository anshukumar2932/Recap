import React from "react";
import { Loader2 } from "lucide-react";

export function Section({ id, icon: Icon, title, description, children }) {
  return (
    <section className="rc-section" id={id} aria-labelledby={`${id}-title`}>
      <div className="rc-section-head">
        <span className="rc-section-icon" aria-hidden="true">
          <Icon size={18} />
        </span>
        <div>
          <h2 id={`${id}-title`}>{title}</h2>
          {description && <p>{description}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

export function Row({ title, description, stack, children, htmlFor }) {
  return (
    <div className={`rc-row${stack ? " stack" : ""}`}>
      <div className="rc-row-text">
        <label className="rc-row-title" htmlFor={htmlFor}>
          {title}
        </label>
        {description && <div className="rc-row-desc">{description}</div>}
      </div>
      <div className="rc-row-control">{children}</div>
    </div>
  );
}

export function Switch({ id, checked, onChange, disabled }) {
  return (
    <span className="rc-switch">
      <input
        id={id}
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="rc-track" aria-hidden="true" />
    </span>
  );
}

export function Button({ variant = "", icon: Icon, busy, children, ...props }) {
  return (
    <button type="button" className={`rc-btn ${variant}`} {...props} disabled={props.disabled || busy}>
      {busy ? <Loader2 size={15} className="rc-spin" aria-hidden="true" /> : Icon && <Icon size={15} aria-hidden="true" />}
      {children}
    </button>
  );
}

export function Notice({ kind = "info", children }) {
  return (
    <div className={`rc-notice ${kind}`} role={kind === "error" ? "alert" : "status"}>
      {children}
    </div>
  );
}
