import React, { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";

/* =====================================================================
   PLACEHOLDERS: swap these for real API calls.
   Dashboard numbers are computed from the review data below, so
   nothing is typed into the components by hand.
   ===================================================================== */
const API = {
  // IMPORTANT: use "localhost" (same host as the frontend) so the session cookie is sent.
  // Set VITE_API_BASE_URL when building for a hosted site (e.g. GitHub Pages); local dev keeps localhost.
  baseUrl: (import.meta.env && import.meta.env.VITE_API_BASE_URL) || "http://localhost:8000/api",
  endpoints: {
    dashboard: "/dashboard",
    reviews: "/reviews",
    investigations: "/investigations",
    actionPlans: "/action-plans",
  },
};
const PLACEHOLDER = {
  totalReviewsMonitored: 0, // TODO: GET /reviews/count (0 = use sample data count)
  trend: [0, 0, 0, 0, 0, 0, 0], // TODO: weekly negative-review counts (all zeros = show sample series)
  contact: { email: "dhanyashreemv27@gmail.com" },
};
const TREND_LABELS = ["6w ago", "5w", "4w", "3w", "2w", "Last wk", "This wk"];

// The site uses one light theme everywhere (dark mode removed). Older saved
// "system"/"dark" preferences are ignored, so every page looks the same.
function applyTheme() {
  if (typeof document === "undefined") return;
  document.documentElement.setAttribute("data-theme", "light");
}

const THEME_CSS = `
:root[data-theme="light"] {
  /* Editorial palette: paper, ink and wine */
  --bg: #e8e4d8 !important;          /* paper */
  --surface: #f2efe6 !important;     /* card */
  --surface-2: #e0dbcd !important;   /* pressed paper */
  --line: #cfc8b8 !important;        /* rule */
  --text: #141110 !important;        /* ink */
  --ink: #141110 !important;
  --muted: #5a534a !important;
  --brand: #6e2232 !important;       /* wine */
  --brand-strong: #6e2232 !important;
  --on-brand: #f7f1e8 !important;
  --frame: #35111b !important;       /* deep wine frame */
  --rust: #76352e !important;
  --ok: #4e6b32 !important;
  --good: #4e6b32 !important;
  --warn: #8a5a12 !important;
  --crit: #9e2b25 !important;
}
:root[data-theme="dark"] {
  --bg: #120b0d !important;          /* wine-black */
  --surface: #1c1214 !important;
  --surface-2: #27181c !important;
  --line: #3d252b !important;
  --text: #ede6d8 !important;        /* paper as text */
  --ink: #ede6d8 !important;
  --muted: #b9a99c !important;
  --brand: #d06a7e !important;       /* wine, lifted for dark backgrounds */
  --brand-strong: #8c2a3f !important;
  --on-brand: #f7f1e8 !important;
  --frame: #4a1726 !important;
  --rust: #c0705f !important;
  --ok: #9bb57a !important;
  --good: #9bb57a !important;
  --warn: #e0a95a !important;
  --crit: #ef8a7d !important;
}
:root[data-theme="light"] body,
:root[data-theme="light"] .app { background: var(--bg) !important; color: var(--text) !important; }
:root[data-theme="dark"] body,
:root[data-theme="dark"] .app { background: var(--bg) !important; color: var(--text) !important; }
body, .app, .main { color: var(--text) !important; }
.side, .panel, .toolbar, .decision, .tabs, .home-hero > div, .three > div {
  background: var(--surface) !important;
  border-color: var(--line) !important;
  color: var(--text) !important;
}
.side { background: var(--surface) !important; }
.f, select, textarea, input {
  background: var(--surface) !important;
  color: var(--text) !important;
  border-color: var(--line) !important;
}
.f::placeholder, input::placeholder, textarea::placeholder { color: var(--muted) !important; }
.nav, .brand, .grp, .sys, .muted, .small, .phead p, .lead, .d, .n { color: var(--muted) !important; }
.nav.on { background: color-mix(in srgb, var(--brand) 18%, transparent) !important; color: var(--brand) !important; }
.seg button, .tabs button, .btn { color: var(--text) !important; border-color: var(--line) !important; background: var(--surface) !important; }
.seg button.on, .tabs button.on, .btn.pri { background: var(--brand) !important; color: var(--on-brand, #2b1a08) !important; border-color: var(--brand) !important; }
.rowline, th, td { border-color: var(--line) !important; }
.link { color: var(--brand) !important; }
.kpi .v, h1, h2, h3, h4, b, strong, .ph2 { color: var(--text) !important; }
/* ---- One palette everywhere: header, landing page, footer ----
   These parts were styled by the external stylesheet (pink hero, navy header),
   so they are overridden here to use the same tokens as the rest of the app. */
.topbar, .topbar.app-nav, .topbar.landing-nav {
  background: color-mix(in srgb, var(--surface) 92%, transparent) !important;
  border-bottom: 1px solid var(--line) !important;
  color: var(--text) !important;
  backdrop-filter: blur(10px);
}
.topbar .brand { background: transparent !important; }
.topbar .brand, .topbar .brand span { color: var(--text) !important; }
.topbar .brand svg, .topbar .brand-ai { color: var(--brand) !important; }
.top-nav .nav, .marketing-nav button {
  color: var(--text) !important; opacity: 1 !important;
  background: transparent !important; border-color: transparent !important;
}
.top-nav .nav:hover, .marketing-nav button:hover { background: color-mix(in srgb, var(--brand) 12%, transparent) !important; }
.top-nav .nav.on {
  color: var(--brand) !important; font-weight: 600;
  background: color-mix(in srgb, var(--brand) 16%, transparent) !important;
  border-color: color-mix(in srgb, var(--brand) 45%, transparent) !important;
}
.top-nav .nav svg { color: inherit !important; }
.profile-button { background: var(--surface) !important; color: var(--text) !important; border-color: var(--line) !important; }
.profile-button span { color: var(--text) !important; }
/* Landing page and its buttons are styled in index.css (editorial theme). */
.landing-main, .app.pfx, .app { background-color: var(--bg) !important; }
.app-status { background: var(--surface) !important; color: var(--muted) !important; border-color: var(--line) !important; }
.chip { color: var(--text) !important; border-color: var(--line) !important; }
.chip.approved { color: var(--ok) !important; }
.chip.pending { color: var(--warn) !important; }
.chip.rejected { color: var(--crit) !important; }
.toast { background: var(--text) !important; color: var(--bg) !important; }

/* ---------- Weekly health perks (palette tones, flip, stagger, shine) ---------- */
.pk-wrap { overflow: hidden; }
.pk-head { display: flex; justify-content: space-between; align-items: center; gap: 18px; flex-wrap: wrap; }
.pk-head-text { flex: 1 1 320px; min-width: 0; }
.pk-spark { display: inline-flex; color: var(--brand); animation: pkTwinkle 2.8s ease-in-out infinite; vertical-align: -2px; }
.pk-ring { position: relative; width: 72px; height: 72px; flex: none; }
.pk-ring span { position: absolute; inset: 0; display: grid; place-items: center; font-size: 18px; color: var(--text); }
.pk-ring span small { font-size: 11px; color: var(--muted); }
.pk-ring span { grid-auto-flow: column; align-content: center; justify-content: center; gap: 1px; }
.pk-ring-bar { transition: stroke-dashoffset .9s cubic-bezier(.2,.8,.2,1); }
.pk-grid { display: grid; grid-template-columns: repeat(auto-fill,minmax(min(220px,100%),1fr)); gap: 18px; margin-top: 20px; }
.pk-cell { display: flex; flex-direction: column; gap: 10px; animation: pkRise .55s cubic-bezier(.2,.8,.2,1) backwards; animation-delay: calc(var(--i, 0) * 80ms); transition: opacity .35s, transform .35s; }
.pk-cell.leaving { opacity: 0; transform: translateY(-10px) scale(.92); pointer-events: none; }
.pk-card { perspective: 1000px; height: 210px; width: 100%; padding: 0; border: 0; background: none; cursor: pointer; text-align: left; color: inherit; font: inherit; border-radius: 20px; }
.pk-card:focus-visible { outline: 3px solid var(--brand); outline-offset: 3px; }
.pk-inner { position: relative; display: block; width: 100%; height: 100%; transform-style: preserve-3d; transition: transform .7s cubic-bezier(.2,.8,.2,1); }
.pk-card:hover .pk-inner { transform: translateY(-4px) rotateX(3deg); }
.pk-card.flip .pk-inner { transform: rotateY(180deg); }
.pk-face { position: absolute; inset: 0; box-sizing: border-box; display: flex; flex-direction: column; border-radius: 20px; padding: 18px; overflow: hidden;
  backface-visibility: hidden; -webkit-backface-visibility: hidden;
  border: 1px solid color-mix(in srgb, var(--tone) 38%, var(--line));
  box-shadow: 0 1px 0 color-mix(in srgb, #fff 30%, transparent) inset, 0 10px 26px -14px color-mix(in srgb, var(--tone) 70%, transparent); }
.pk-front { background:
  radial-gradient(120% 90% at 100% 0%, color-mix(in srgb, var(--tone) 30%, transparent), transparent 60%),
  linear-gradient(160deg, color-mix(in srgb, var(--tone) 16%, var(--surface)), var(--surface)); }
.pk-back { transform: rotateY(180deg); gap: 8px; justify-content: center;
  background: linear-gradient(160deg, color-mix(in srgb, var(--tone) 88%, #000 0%), color-mix(in srgb, var(--tone) 70%, #2b1a08)); color: #fffaf2; }
.pk-top { display: flex; justify-content: space-between; align-items: flex-start; }
.pk-icon { display: grid; place-items: center; width: 50px; height: 50px; border-radius: 16px; font-size: 26px;
  color: var(--tone); background: color-mix(in srgb, var(--tone) 18%, var(--surface)); border: 1px solid color-mix(in srgb, var(--tone) 35%, transparent);
  animation: pkFloat 4s ease-in-out infinite; animation-delay: calc(var(--i, 0) * -.6s); }
.pk-num { font-size: 11px; font-weight: 700; letter-spacing: .14em; color: color-mix(in srgb, var(--tone) 75%, var(--text)); }
.pk-title { margin-top: auto; font-size: 17px; font-weight: 700; line-height: 1.3; color: var(--text); }
.pk-hint { margin-top: 6px; font-size: 12.5px; color: var(--muted); }
.pk-back .pk-hint { color: color-mix(in srgb, #fffaf2 80%, transparent); margin-top: auto; }
.pk-back-title { font-weight: 700; font-size: 15.5px; }
.pk-back-body { font-size: 14px; line-height: 1.55; overflow: auto; }
.pk-shine { position: absolute; top: 0; left: -60%; width: 45%; height: 100%; transform: skewX(-20deg); pointer-events: none;
  background: linear-gradient(90deg, transparent, color-mix(in srgb, #fff 35%, transparent), transparent); opacity: 0; }
.pk-card:hover .pk-shine { animation: pkShine .9s ease; }
.pk-done-btn { align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; padding: 8px 14px; border-radius: 999px; font: inherit; font-size: 14px; font-weight: 600; cursor: pointer;
  color: color-mix(in srgb, var(--tone) 80%, var(--text)); background: color-mix(in srgb, var(--tone) 12%, var(--surface));
  border: 1px solid color-mix(in srgb, var(--tone) 40%, transparent); transition: transform .2s, background .2s, color .2s; }
.pk-done-btn:hover { transform: translateY(-2px); background: var(--tone); color: #fffaf2; }
.pk-done-btn:focus-visible { outline: 3px solid var(--tone); outline-offset: 2px; }
.pk-done { position: relative; text-align: center; padding: 30px 16px 10px; }
.pk-done-icon { display: inline-grid; place-items: center; width: 64px; height: 64px; border-radius: 50%; font-size: 30px; color: #fffaf2; background: var(--ok); animation: pkPop .6s cubic-bezier(.3,1.6,.5,1); }
.pk-confetti { position: absolute; inset: 0; pointer-events: none; }
.pk-confetti i { position: absolute; top: 40%; left: 50%; width: 8px; height: 12px; border-radius: 2px; opacity: 0;
  animation: pkBurst 1.3s cubic-bezier(.2,.8,.2,1) forwards; animation-delay: calc(var(--i) * 30ms);
  --a: calc(var(--i) * 25.7deg); }
@keyframes pkRise { from { opacity: 0; transform: translateY(18px) scale(.97); } to { opacity: 1; transform: none; } }
@keyframes pkFloat { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
@keyframes pkShine { from { left: -60%; opacity: 1; } to { left: 130%; opacity: 1; } }
@keyframes pkTwinkle { 0%,100% { transform: scale(1) rotate(0); } 50% { transform: scale(1.18) rotate(12deg); } }
@keyframes pkPop { from { transform: scale(0); } to { transform: scale(1); } }
@keyframes pkBurst { 0% { opacity: 1; transform: rotate(var(--a)) translateY(0); } 100% { opacity: 0; transform: rotate(var(--a)) translateY(-120px) rotate(200deg); } }
@media (prefers-reduced-motion: reduce) {
  .pk-cell, .pk-icon, .pk-spark, .pk-done-icon, .pk-confetti i, .pk-card:hover .pk-shine { animation: none !important; }
  .pk-inner, .pk-cell, .pk-ring-bar { transition: none !important; }
  .pk-confetti { display: none; }
}


/* ---------- Small screens: nothing wider than the screen ---------- */
.main, .page, .panel { min-width: 0; max-width: 100%; box-sizing: border-box; }
.panel input[type="file"] { max-width: 100%; }
@media (max-width: 720px) {
  .rx-row { grid-template-columns: 1fr 1fr !important; }
  .rx-row > input:first-child { grid-column: 1 / -1; }
  .grid2 { grid-template-columns: minmax(0, 1fr) !important; }
}
/* ---------- Header: logo, menu and profile never overlap; every label stays readable ---------- */
.topbar { display: flex !important; align-items: center !important; gap: 14px !important; flex-wrap: nowrap; }
.topbar > .brand { flex: none !important; position: relative !important; white-space: nowrap; margin-right: 6px; }
/* The small "AI" badge was absolutely positioned outside the logo's width, so the menu slid under it. Keep it inline. */
.topbar > .brand { display: inline-flex !important; align-items: center !important; gap: 8px !important; width: auto !important; }
.topbar .brand-ai { position: relative !important; top: -0.75em !important; left: auto !important; right: auto !important; margin-left: -4px !important; font-size: 0.6em !important; line-height: 1 !important; }
.topbar .top-nav { flex: 1 1 auto !important; min-width: 0 !important; display: flex !important; flex-wrap: nowrap !important; justify-content: center; gap: 2px !important; position: static !important; transform: none !important; left: auto !important; }
.topbar .top-nav .nav { flex: none !important; white-space: nowrap; padding: 8px 11px !important; font-size: 14.5px !important; display: inline-flex !important; align-items: center; gap: 7px !important; }
.topbar .top-nav .nav span { display: inline !important; }
.topbar > div:last-child { flex: none !important; margin-left: auto; }
.topbar .profile-button { white-space: nowrap; }
/* Narrower screens: the menu moves to its own full-width row under the logo instead of squeezing. */
@media (max-width: 1440px) {
  .topbar.app-nav:has(.top-nav) { flex-wrap: wrap !important; row-gap: 8px !important; }
  .topbar.app-nav .top-nav { order: 3; flex: 1 1 100% !important; justify-content: flex-start; overflow-x: auto; scrollbar-width: thin; padding-bottom: 2px; }
}
@media (max-width: 640px) {
  .topbar .top-nav .nav { padding: 8px 9px !important; font-size: 13.5px !important; }
  .topbar .profile-button span:not([aria-hidden]) { max-width: 120px; overflow: hidden; text-overflow: ellipsis; }
}
@media (prefers-color-scheme: light) {
  :root:not([data-theme]) {
    --bg: #e8e4d8; --surface: #f2efe6; --surface-2: #e0dbcd; --line: #cfc8b8; --text: #141110; --muted: #5a534a;
  }
}
`;

const CAT = {
  "Wait Time": "#4a86c5", "Staff Behavior": "#c4627a", "Doctor Communication": "#8d7bbd",
  "Billing": "#cf8f3a", "Service Quality": "#b0715a", "Cleanliness": "#8c9aa2",
};

const SAMPLE_REVIEWS = [
  {
    id: "AC-024", doctor: "Dr. Abhilasha", specialty: "Dermatology", clinic: "Apollo Clinic", source: "Practo", date: "2 days ago", sentiment: "Negative", severity: 4, category: "Wait Time", route: "Investigation",
    text: "I had to wait almost two hours before the consultation. The doctor was good, but the waiting time was extremely frustrating.",
    rootCause: "Possible OPD scheduling and peak-hour capacity bottleneck.", evidence: "The patient reported nearly two hours of waiting. Other wait-time complaints are linked to this doctor.",
    department: "OPD Operations", lead: "OPD Operations Manager", confidence: 0.82,
    response: "Thank you for sharing your experience. We understand that long waits are frustrating, and we are reviewing our appointment scheduling so visits start closer to the booked time.",
    actions: ["Review peak-hour appointment allocation", "Analyze OPD waiting-time patterns", "Review staffing during high-volume periods"], status: "pending"
  },
  {
    id: "AC-019", doctor: "Dr. Rahul Mehta", specialty: "Cardiology", clinic: "Manipal Hospital", source: "Google Maps", date: "3 days ago", sentiment: "Negative", severity: 3, category: "Staff Behavior", route: "Investigation",
    text: "The doctor was helpful, but the front desk staff were not very responsive and made the appointment process difficult.",
    rootCause: "Potential front-desk service quality issue.", evidence: "The review mentions unresponsive front-desk staff and a difficult appointment process.",
    department: "Patient Services", lead: "Patient Experience Manager", confidence: 0.88,
    response: "Thank you for your feedback. We are sorry the booking process was difficult and have shared your comments with our front-desk team.",
    actions: ["Review front-desk response times", "Run a short service refresher", "Add an online booking-help option"], status: "pending"
  },
  {
    id: "AC-011", doctor: "Dr. Priya Sharma", specialty: "General Medicine", clinic: "Cloudnine", source: "Practo", date: "4 days ago", sentiment: "Positive", severity: 1, category: "Service Quality", route: "Archive",
    text: "Very professional and helpful. The consultation was smooth and the doctor explained everything clearly.",
    rootCause: "No investigation required.", evidence: "The patient describes the consultation as professional, smooth and clear.",
    department: "General Medicine", lead: "Not required", confidence: 0.95,
    response: "Thank you for the kind words. We are glad your consultation went smoothly.", actions: ["Share the praise with the care team"], status: "archived"
  },
  {
    id: "AC-031", doctor: "Dr. Sneha Rao", specialty: "Dermatology", clinic: "Aster CMI", source: "Lybrate", date: "1 week ago", sentiment: "Negative", severity: 3, category: "Doctor Communication", route: "Investigation",
    text: "The treatment was explained very quickly and I had several questions after leaving the clinic.",
    rootCause: "Potential consultation communication gap.", evidence: "The patient says the explanation was brief and left questions unanswered.",
    department: "Clinical Quality", lead: "Clinical Quality Lead", confidence: 0.79,
    response: "Thank you for telling us. Every patient should leave with clear answers, and we will follow up so your questions are addressed.",
    actions: ["Add a post-visit Q&A message", "Review consultation time slots", "Provide written treatment summaries"], status: "pending"
  },
  {
    id: "AC-036", doctor: "Dr. Abhilasha", specialty: "Dermatology", clinic: "Apollo Clinic", source: "Google Maps", date: "1 week ago", sentiment: "Negative", severity: 5, category: "Wait Time", route: "Investigation",
    text: "Appointment was at 11 but I was seen after 1 pm. No one told us about the delay.",
    rootCause: "Delays are not communicated to waiting patients.", evidence: "Second wait-time complaint for this doctor this month, plus a communication failure.",
    department: "OPD Operations", lead: "OPD Operations Manager", confidence: 0.86,
    response: "We apologise for the delay and for not keeping you informed. We are introducing live wait updates for waiting patients.",
    actions: ["Introduce live wait-time updates", "Notify patients by SMS when running late"], status: "pending"
  },
  {
    id: "AC-040", doctor: "Dr. Kavita Nair", specialty: "Gynaecology", clinic: "Cloudnine", source: "Facebook", date: "2 weeks ago", sentiment: "Negative", severity: 2, category: "Billing", route: "Investigation",
    text: "The final bill had charges that were not mentioned earlier. It was confusing to understand.",
    rootCause: "Estimates and final bills are not aligned.", evidence: "The patient reports unexpected charges and an unclear bill.",
    department: "Billing", lead: "Billing Supervisor", confidence: 0.74,
    response: "Thank you for raising this. Our billing team will contact you to walk through each charge.",
    actions: ["Provide itemised estimates upfront", "Review the billing explanation process"], status: "approved"
  },
];

/* keyword rules for the Home demo; replace with a call to your Agent 1 endpoint */
function demoTriage(text) {
  const t = text.toLowerCase();
  const neg = ["wait", "rude", "delay", "bad", "slow", "late", "charged", "expensive", "unresponsive", "frustrat", "dirty", "confus"].filter(w => t.includes(w)).length;
  const pos = ["great", "good", "helpful", "professional", "excellent", "clear", "kind", "smooth"].filter(w => t.includes(w)).length;
  const sentiment = neg > pos ? "Negative" : pos > neg ? "Positive" : "Neutral";
  let category = "Service Quality";
  if (/wait|delay|late|hour/.test(t)) category = "Wait Time";
  else if (/front desk|staff|rude|reception/.test(t)) category = "Staff Behavior";
  else if (/explain|question|listen/.test(t)) category = "Doctor Communication";
  else if (/bill|charge|price|expensive/.test(t)) category = "Billing";
  else if (/dirty|clean|hygien/.test(t)) category = "Cleanliness";
  const severity = sentiment === "Negative" ? Math.min(5, 2 + neg) : 1;
  return { sentiment, category, severity, route: sentiment === "Negative" ? "Investigation" : "Archive" };
}


/* ----------------------------- live data ------------------------------ */

function formatCategory(value) {
  if (!value) return "Service Quality";
  const s = String(value).trim().toLowerCase();
  const map = {
    "wait time": "Wait Time",
    "waiting time": "Wait Time",
    "staff behavior": "Staff Behavior",
    "staff_behaviour": "Staff Behavior",
    "doctor communication": "Doctor Communication",
    "communication": "Doctor Communication",
    billing: "Billing",
    "service quality": "Service Quality",
    cleanliness: "Cleanliness",
    clean: "Cleanliness",
  };
  return map[s] || String(value).replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
}

function firstValue(obj, keys, fallback = "") {
  for (const key of keys) {
    if (obj && obj[key] !== undefined && obj[key] !== null && obj[key] !== "") {
      return obj[key];
    }
  }
  return fallback;
}

function normalizeActionPlans(rows = []) {
  const list = getRows(rows, [
    "action_plans", "actionPlans", "plans", "results", "items", "data", "rows",
  ]);

  return list.map((p, index) => {
    const nestedReview = p?.review && typeof p.review === "object" ? p.review : {};
    const nestedCase = p?.analysis_case && typeof p.analysis_case === "object" ? p.analysis_case : {};
    const reviewId = firstValue(p, [
      "review_id", "reviewId", "reviewID", "case_id", "caseId", "analysis_case_id", "analysisCaseId",
    ], firstValue(nestedReview, ["review_id", "id"], firstValue(nestedCase, ["review_id", "id"], "")));

    return {
      ...p,
      _key: p.id || p.action_plan_id || p.actionPlanId || `${reviewId || "case"}-${index}`,
      review_id: reviewId,
      title: firstValue(p, ["title", "objective", "action_title", "plan_title", "name"], "Improvement action"),
      objective: firstValue(p, ["objective", "goal", "title", "plan_title"], "Improvement action"),
      immediate_actions: firstValue(p, ["immediate_actions", "immediate_action", "immediate", "immediate_steps"]),
      corrective_actions: firstValue(p, ["corrective_actions", "corrective_action", "corrective", "corrective_steps"]),
      preventive_actions: firstValue(p, ["preventive_actions", "preventive_action", "preventive", "preventive_steps"]),
      owner_role: firstValue(p, ["owner_role", "owner", "responsible_role", "assigned_to"]),
      timeline: firstValue(p, ["timeline", "timeframe", "due", "deadline"]),
      success_metrics: firstValue(p, ["success_metrics", "success_metric", "metrics", "measurement"]),
      action: firstValue(p, ["action", "description", "action_item", "recommendation"]),
      public_reply: firstValue(p, ["public_reply", "reply", "response"]),
    };
  });
}

function normalizeReviews(rows, actionPlans = [], investigations = []) {
  const reviewRows = getRows(rows, ["reviews", "results", "items", "data", "rows"]);
  const investigationRows = getRows(investigations, ["investigations", "results", "items", "data", "rows", "analysis_cases"]);
  const plans = normalizeActionPlans(actionPlans);

  const investigationByReview = new Map();
  investigationRows.forEach((item) => {
    const id = firstValue(item, [
      "review_id", "reviewId", "reviewID", "case_id", "caseId", "analysis_case_id", "analysisCaseId", "id"
    ]);
    if (id !== "") investigationByReview.set(String(id), item);
  });

  const plansByReview = new Map();
  plans.forEach((plan) => {
    const id = String(plan.review_id || "");
    if (!id) return;
    if (!plansByReview.has(id)) plansByReview.set(id, []);
    plansByReview.get(id).push(plan);
  });

  return reviewRows.map((r, index) => {
    const reviewId = firstValue(r, ["review_id", "reviewId", "reviewID", "id", "case_id", "caseId"], index + 1);
    const inv = investigationByReview.get(String(reviewId)) || {};
    const reviewPlans = plansByReview.get(String(reviewId)) || [];

    const routeRaw = String(firstValue(r, ["route", "status_route", "workflow_status"], "")).toLowerCase();
    const sentimentRaw = String(firstValue(r, ["sentiment", "sentiment_label", "classification"], "Neutral"));
    const sentiment = sentimentRaw
      ? sentimentRaw.charAt(0).toUpperCase() + sentimentRaw.slice(1).toLowerCase()
      : "Neutral";

    const statusRaw = String(firstValue(r, ["approval_status", "status"], "")).toLowerCase();
    const status = ["approved", "rejected", "archived", "pending"].includes(statusRaw)
      ? statusRaw
      : reviewPlans.length > 0
        ? "pending"
        : routeRaw === "archive" || routeRaw === "archived"
          ? "archived"
          : "pending";

    const actions = reviewPlans.flatMap((p) => {
      const raw = [p.immediate_actions, p.corrective_actions, p.preventive_actions, p.action].filter(Boolean);
      return raw.flatMap((value) => Array.isArray(value)
        ? value.map(String)
        : String(value).split(/\n|•|\r/).map(s => s.trim()).filter(Boolean));
    });

    const severity = Number(firstValue(
      inv,
      ["severity", "severity_score", "risk_score", "risk", "score"],
      firstValue(r, ["severity", "severity_score", "risk_score", "risk", "score"], 1)
    )) || 1;

    return {
      id: `AC-${String(reviewId).padStart(3, "0")}`,
      reviewId,
      doctor: firstValue(r, ["doctor_name", "doctor", "doctorName"], firstValue(inv, ["doctor_name", "doctor"], "Unknown Doctor")),
      specialty: firstValue(r, ["specialty", "specialisation"], firstValue(inv, ["specialty", "specialisation"], "Unknown")),
      clinic: firstValue(r, ["clinic___hospital", "clinic_hospital", "clinic", "hospital"], firstValue(inv, ["clinic", "hospital"], "Unknown")),
      source: firstValue(r, ["source", "platform"], "Google Reviews"),
      dateRaw: firstValue(r, ["time_of_review", "review_date", "date", "created_at"], ""),
      date: r.time_of_review
        ? new Date(r.time_of_review).toLocaleDateString()
        : firstValue(r, ["date", "review_date", "time_of_review"], "Unknown"),
      sentiment,
      severity,
      category: formatCategory(firstValue(inv, ["category", "negative_driver", "driver"], firstValue(r, ["category", "negative_driver", "driver"], "Service Quality"))),
      route: routeRaw === "investigation" || routeRaw === "investigate"
        ? "Investigation"
        : routeRaw === "archive" || routeRaw === "archived"
          ? "Archive"
          : sentiment === "Negative" || Number(firstValue(r, ["overall_rating", "rating"], 5)) <= 2 ||
            severity >= 4 || Object.keys(inv).length
            ? "Investigation"
            : "Archive",
      text: firstValue(r, ["review_text", "text", "review", "comment"], ""),
      summary: firstValue(inv, ["summary", "investigation_summary", "analysis", "analysis_summary"], firstValue(r, ["summary"], "")),
      rootCause: firstValue(inv, ["root_cause", "rootCause", "likely_root_cause"], firstValue(r, ["root_cause"], "Analysis pending")),
      evidence: firstValue(inv, ["evidence", "supporting_evidence"], firstValue(r, ["evidence"], "Analysis pending")),
      department: firstValue(inv, ["department", "responsible_department"], firstValue(r, ["department"], "Pending")),
      lead: firstValue(inv, ["lead", "responsible_lead", "owner"], firstValue(r, ["lead"], "Pending")),
      confidence: Number(firstValue(inv, ["confidence", "confidence_score"], firstValue(r, ["confidence"], 0))) || 0,
      triageConfidence: Number(firstValue(inv, ["triage_confidence"], firstValue(r, ["triage_confidence"], 0))) || 0,
      actionPlanConfidence: Number(firstValue(reviewPlans[0] || {}, ["confidence", "action_plan_confidence"], 0)) || 0,
      metrics: firstValue(inv, ["metrics", "success_metrics"], firstValue(r, ["metrics"], "")),
      response: firstValue(r, ["response", "public_reply", "reply"], reviewPlans[0]?.public_reply || "No public reply generated yet."),
      actions: [...new Set(actions)],
      actionPlans: reviewPlans,
      actionPlan: reviewPlans[0] || null,
      status,
    };
  });
}

function getRows(payload, keys = []) {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return [];

  for (const key of keys) {
    if (Array.isArray(payload[key])) return payload[key];
  }

  for (const key of ["data", "result", "response", "payload"]) {
    const child = payload[key];
    if (Array.isArray(child)) return child;
    if (child && typeof child === "object") {
      const nested = getRows(child, keys);
      if (nested.length) return nested;
    }
  }

  // Some FastAPI responses wrap rows one level deeper under a named object.
  for (const value of Object.values(payload)) {
    if (value && typeof value === "object" && !Array.isArray(value)) {
      const nested = getRows(value, keys);
      if (nested.length) return nested;
    }
  }

  return [];
}

function getTotal(payload, fallback = 0) {
  if (Array.isArray(payload)) return payload.length;
  if (!payload || typeof payload !== "object") return fallback;

  const candidates = [
    payload.total,
    payload.count,
    payload.total_count,
    payload.total_reviews,
    payload.reviews_analyzed,
    payload.review_count,
  ];

  for (const value of candidates) {
    const n = Number(value);
    if (Number.isFinite(n)) return n;
  }

  const rows = getRows(payload, ["reviews", "investigations", "action_plans", "results", "items"]);
  return rows.length || fallback;
}

const apiFetch = (url, opts = {}) => fetch(url, { credentials: "include", ...opts });

/* ---- Sign-in token for the online site (GitHub Pages + hosted backend) ----
   After Google sign-in the backend returns "#aegis_token=…". The token is kept in this
   browser and sent as "Authorization: Bearer …" with every request to the AegisCare
   backend, because browsers often block the session cookie between two different sites.
   Locally the cookie still works as before; the token only adds a second way in. */
const AUTH_TOKEN_KEY = "aegiscare_auth_token";
const clearAuthToken = () => { try { localStorage.removeItem(AUTH_TOKEN_KEY); } catch (_) { } };
(function setupAuthToken() {
  if (typeof window === "undefined" || window.__aegisFetchPatched) return;
  window.__aegisFetchPatched = true;
  try {
    const m = window.location.hash.match(/(?:^#|&)aegis_token=([^&]+)/);
    if (m) {
      localStorage.setItem(AUTH_TOKEN_KEY, decodeURIComponent(m[1]));
      // Remove the token from the address bar; keep "?google_auth=success" for the existing sign-in handling.
      window.history.replaceState({}, document.title, window.location.pathname + window.location.search);
    }
  } catch (_) { }
  let apiOrigin = "";
  try { apiOrigin = new URL(API.baseUrl).origin; } catch (_) { }
  const nativeFetch = window.fetch.bind(window);
  window.fetch = (input, init = {}) => {
    try {
      const url = typeof input === "string" ? input : (input && input.url) || "";
      if (apiOrigin && url.startsWith(apiOrigin) && init.mode !== "no-cors") {
        const headers = new Headers(init.headers || (typeof input !== "string" && input && input.headers) || undefined);
        let token = null;
        try { token = localStorage.getItem(AUTH_TOKEN_KEY); } catch (_) { }
        if (token && !headers.has("Authorization")) headers.set("Authorization", "Bearer " + token);
        // Free ngrok tunnels show a warning page unless this header is sent.
        if (/\.ngrok(-free)?\.(app|dev|io)$/.test(new URL(url).hostname)) headers.set("ngrok-skip-browser-warning", "1");
        init = { ...init, headers };
      }
    } catch (_) { }
    return nativeFetch(input, init);
  };
})();

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
  });

  if (!res.ok) {
    throw new Error(`${res.status} ${res.statusText} — ${url}`);
  }

  return res.json();
}

async function fetchFirst(base, paths) {
  let lastError = null;

  for (const path of paths) {
    try {
      return await fetchJson(`${base}${path}`);
    } catch (error) {
      lastError = error;
      console.warn("AegisCare endpoint failed:", `${base}${path}`, error.message);
    }
  }

  throw lastError || new Error("No API endpoint available");
}

/* ---------------------------- shared bits ---------------------------- */
const ICONS = {
  home: <path d="M3 11l9-8 9 8M5 10v10h14V10" />,
  dash: <g><rect x="3" y="3" width="7" height="9" rx="1" /><rect x="14" y="3" width="7" height="5" rx="1" /><rect x="14" y="12" width="7" height="9" rx="1" /><rect x="3" y="16" width="7" height="5" rx="1" /></g>,
  reviews: <path d="M4 6h16M4 12h16M4 18h10" />,
  invest: <g><circle cx="11" cy="11" r="7" /><path d="M21 21l-5-5" /></g>,
  action: <path d="M9 11l3 3 9-9M20 12v7a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h9" />,
  reports: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  approval: <g><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><path d="M9 12l2 2 4-4" /></g>,
  settings: <g><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></g>,
  contact: <g><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></g>,
  flask: <g><path d="M9 3h6M10 3v6L4.5 19a1.5 1.5 0 001.3 2.2h12.4a1.5 1.5 0 001.3-2.2L14 9V3" /><path d="M7.5 15h9" /></g>,
  hospital: <g><rect x="4" y="3" width="16" height="18" rx="1.5" /><path d="M12 8v6M9 11h6M10 21v-4h4v4" /></g>,
  check: <path d="M5 12l4 4 10-10" />,
  user: <g><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></g>,
  pulse: <path d="M3 12h4l3-8 4 16 3-8h4" />,
  glow: <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z" />,
  file: <g><path d="M14 3H6.5A1.5 1.5 0 005 4.5v15A1.5 1.5 0 006.5 21h11a1.5 1.5 0 001.5-1.5V8z" /><path d="M14 3v5h5M9 13h6M9 17h6" /></g>,
};
const Icon = ({ n, size = 18 }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[n]}</svg>;
// AegisCare logo: a shield ("aegis") holding an "A" whose crossbar is a heartbeat,
// for care and for reading the pulse of patient feedback. Colours follow the theme.
const Mark = ({ size = 30, title }) => <svg className="logo-mark" width={size} height={size} viewBox="0 0 64 64" role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : "true"}>
  <path className="logo-shield" d="M32 3.5 55 11.5v18.8c0 15.2-9.6 26.1-23 30.7C18.6 56.4 9 45.5 9 30.3V11.5z" />
  <path className="logo-inner" d="M32 8.4 50.6 14.9v15.4c0 12.4-7.6 21.5-18.6 25.7-11-4.2-18.6-13.3-18.6-25.7V14.9z" fill="none" strokeWidth="1.1" />
  <path className="logo-glyph" d="M20.6 46.5 32 15.5l11.4 31" fill="none" strokeWidth="5.6" strokeLinejoin="miter" strokeMiterlimit="10" />
  <path className="logo-glyph logo-pulse" d="M24.6 35.8h3.4l1.9-3.9 2.9 7.6 2.4-5.6 1.4 1.9h3.1" fill="none" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
</svg>;


const GL = {
  heart: <path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" />,
  drop: <path d="M12 3s6 6.5 6 11a6 6 0 01-12 0c0-4.5 6-11 6-11z" />,
  moon: <path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z" />,
  sun: <g><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5" /></g>,
  eye: <g><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></g>,
  ear: <path d="M7 9a5 5 0 0110 0c0 3-3 4-3 7a3 3 0 01-6 0M9.5 9.5a2.5 2.5 0 015 0c0 1.8-1.8 2.4-1.8 4" />,
  tooth: <path d="M7 4c-2 0-3 2-3 4 0 3 1.5 4.5 2 7 .4 2.6 1 5 2.2 5 1.4 0 1.3-4 2.8-4s1.4 4 2.8 4c1.2 0 1.8-2.4 2.2-5 .5-2.5 2-4 2-7 0-2-1-4-3-4-2 0-3 1-4 1S9 4 7 4z" />,
  brain: <path d="M9 4a3 3 0 00-3 3 3 3 0 00-2 5 3 3 0 002 5 3 3 0 006 1V5a3 3 0 00-3-1zM15 4a3 3 0 013 3 3 3 0 012 5 3 3 0 01-2 5 3 3 0 01-3 2" />,
  lung: <path d="M12 4v9M12 13c-2 0-3.5 1-4.5 3S5 20 4 19s-1-5 1.5-9C7 7.5 9 6 12 6M12 13c2 0 3.5 1 4.5 3s2.5 4 3.5 3 1-5-1.5-9C17 7.5 15 6 12 6" />,
  bone: <path d="M7 8a2.5 2.5 0 11-3.5-2.5A2.5 2.5 0 118 4l8 8a2.5 2.5 0 112.5 4.5 2.5 2.5 0 11-4.5 3.5l-8-8z" />,
  walk: <g><circle cx="13" cy="4.5" r="1.8" /><path d="M12 8l-2 5 3 3 1 5M10 13l-3 2M12 8l4 3 2 1" /></g>,
  food: <path d="M7 3v8M5 3v5a2 2 0 004 0V3M7 11v10M17 3c-2 2-3 5-3 8h3v10" />,
  leaf: <path d="M5 19C5 10 10 5 20 4c0 10-5 15-14 15zM5 19l8-8" />,
  chat: <path d="M4 5h16v11H9l-5 4z" />,
  sparkle: <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z" />,
  flame: <path d="M12 3c1 4 5 6 5 11a5 5 0 01-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-6 1-10z" />,
  pin: <g><path d="M12 21s7-6 7-11a7 7 0 10-14 0c0 5 7 11 7 11z" /><circle cx="12" cy="10" r="2.5" /></g>,
  hospital: <g><rect x="4" y="3" width="16" height="18" rx="1.5" /><path d="M12 8v6M9 11h6M10 21v-4h4v4" /></g>,
  star: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />,
  medal: <g><circle cx="12" cy="15" r="6" /><path d="M8.5 3l3.5 6M15.5 3L12 9" /></g>,
  trophy: <path d="M8 4h8v5a4 4 0 01-8 0zM8 6H5a3 3 0 003 4M16 6h3a3 3 0 01-3 4M12 13v4M9 20h6M10 17h4" />,
  bulb: <path d="M9 18h6M10 21h4M12 3a6 6 0 00-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0012 3z" />,
  steth: <path d="M6 3v6a4 4 0 008 0V3M10 13v2a5 5 0 0010 0v-2M20 11v.01" />,
  ribbon: <path d="M12 3c3 0 5 2 5 4.5S14 12 12 14c-2-2-5-4-5-6.5S9 3 12 3zM9 13l-3 8 4-2 2 2M15 13l3 8-4-2-2 2" />,
  syringe: <path d="M18 3l3 3M16 5l3 3M7 14l7-7 3 3-7 7zM5 19l3-3M4 20l1-1" />,
  clipboard: <path d="M9 4h6v3H9zM7 5H5v16h14V5h-2M9 12h6M9 16h4" />,
  file: <g><path d="M14 3H6.5A1.5 1.5 0 005 4.5v15A1.5 1.5 0 006.5 21h11a1.5 1.5 0 001.5-1.5V8z" /><path d="M14 3v5h5M9 13h6M9 17h6" /></g>,
  wind: <path d="M3 9h11a3 3 0 10-3-3M3 15h15a3 3 0 11-3 3M3 12h8" />,
  music: <path d="M9 18V6l10-2v12M9 18a3 3 0 11-3-3M19 16a3 3 0 11-3-3" />,
  ban: <g><circle cx="12" cy="12" r="9" /><path d="M5.6 5.6l12.8 12.8" /></g>,
  flag: <path d="M5 21V4M5 4h11l-2 4 2 4H5" />,
  cup: <path d="M6 4h12l-1.5 16h-9zM7 10h10" />,
  calendar: <g><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M8 3v4M16 3v4M3 10h18" /></g>,
  box: <path d="M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8" />,
  flask: <g><path d="M9 3h6M10 3v6L4.5 19a1.5 1.5 0 001.3 2.2h12.4a1.5 1.5 0 001.3-2.2L14 9V3" /><path d="M7.5 15h9" /></g>,
  check: <path d="M5 12l4 4 10-10" />,
  user: <g><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></g>,
  shield: <path d="M12 3l8 3v6c0 4.5-3.2 7.8-8 9-4.8-1.2-8-4.5-8-9V6z" />,
  clock: <g><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></g>,
  compass: <g><circle cx="12" cy="12" r="9" /><path d="M15.5 8.5l-2 5-5 2 2-5z" /></g>,
};
const Gl = ({ n, size = "1em" }) => <svg className="gl" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{GL[n] || GL.steth}</svg>;

const sevTone = s => s >= 4 ? "crit" : s === 3 ? "warn" : "ok";
const Sev = ({ v }) => <span className={"sev " + sevTone(v)} title={`Severity ${v} of 5`}><span className="sev-bars">{[1, 2, 3, 4, 5].map(i => <i key={i} className={i <= v ? "on" : ""} />)}</span><b>{v}</b></span>;
const STATUS = { pending: "Awaiting approval", approved: "Approved", rejected: "Rejected", archived: "Archived" };
const Status = ({ s }) => <span className={"chip " + s}>{STATUS[s]}</span>;
const CatDot = ({ c }) => <span className="catl"><i style={{ background: CAT[c] }} />{c}</span>;
// Heartbeat (ECG) rule used under page titles, in the footer and on the landing page.
const EcgLine = ({ className = "" }) => <svg className={"ecg-line " + className} viewBox="0 0 600 40" preserveAspectRatio="none" aria-hidden="true" focusable="false">
  <path d="M0 22H236l7-5 6 5h9l6-18 8 34 7-25 5 9h12l8-6 7 6H600" />
</svg>;
const PageHead = ({ title, sub, children }) => <header className="phead"><div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>{children && <div className="row">{children}</div>}<EcgLine className="phead-ecg" /></header>;

// Line-art stethoscope and capsule for the landing page (decorative).
const HeroMedical = () => <svg className="hero-medical" viewBox="0 0 320 320" aria-hidden="true" focusable="false">
  <g className="hm-ink" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path className="hm-draw" pathLength="1" d="M96 34c-4 52 22 74 50 92M176 34c4 52-22 74-50 92" />
    <path className="hm-draw" pathLength="1" d="M146 126c0 58-14 84-40 104-30 23-26 66 10 72 34 6 56-18 70-44 12-23 30-34 52-32" />
    <circle cx="96" cy="30" r="6" /><circle cx="176" cy="30" r="6" />
  </g>
  <circle className="hm-chest" cx="262" cy="226" r="26" />
  <circle className="hm-chest-in" cx="262" cy="226" r="13" />
  <g className="hm-pill" transform="rotate(-35 70 96)">
    <rect x="34" y="82" width="72" height="28" rx="14" className="hm-pill-a" />
    <path d="M70 82h22a14 14 0 010 28H70z" className="hm-pill-b" />
  </g>
  <g className="hm-cross"><path d="M238 52h12v12h12v12h-12v12h-12V76h-12V64h12z" /></g>
</svg>;

/* ------------------------------- home -------------------------------- */
function DemoOutput({ title, children }) {
  return <section className="panel" style={{ marginTop: 14 }}>
    <div className="row" style={{ justifyContent: "space-between", marginBottom: 10 }}>
      <h3 style={{ margin: 0 }}>{title}</h3>
      <span className="chip approved">Output</span>
    </div>
    {children}
  </section>;
}

function DemoField({ label, value }) {
  return <div className="rowline">
    <span className="muted">{label}</span>
    <b style={{ textAlign: "right", maxWidth: "65%" }}>{String(value)}</b>
  </div>;
}

/* ------------------------- agent demo playground -------------------- */
const AGENT_DEMO_REVIEWS = [
  {
    id: "DEMO-01",
    doctor: "Dr. Abhilasha",
    specialty: "Dermatology",
    rating: 2,
    text: "I had to wait almost two hours before the consultation. Nobody told us about the delay and the waiting time was extremely frustrating."
  },
  {
    id: "DEMO-02",
    doctor: "Dr. Rahul Mehta",
    specialty: "Cardiology",
    rating: 3,
    text: "The doctor was helpful, but the front desk staff were not responsive and the appointment process was difficult."
  },
  {
    id: "DEMO-03",
    doctor: "Dr. Sneha Rao",
    specialty: "Dermatology",
    rating: 2,
    text: "The treatment was explained very quickly and I had several questions after leaving the clinic."
  },
  {
    id: "DEMO-04",
    doctor: "Dr. Priya Sharma",
    specialty: "General Medicine",
    rating: 5,
    text: "Very professional and helpful. The consultation was smooth and the doctor explained everything clearly."
  }
];

function demoAgent1(review) {
  const t = review.text.toLowerCase();
  let category = "Service Quality";
  if (/wait|waiting|delay|late|hour/.test(t)) category = "Wait Time";
  else if (/front desk|staff|reception|appointment/.test(t)) category = "Staff Behavior";
  else if (/explain|explained|question|communication/.test(t)) category = "Doctor Communication";
  else if (/bill|billing|charge|price|cost/.test(t)) category = "Billing";
  else if (/clean|dirty|hygien/.test(t)) category = "Cleanliness";

  const negativeSignals = ["wait", "waiting", "delay", "late", "frustrat", "difficult", "not responsive", "quickly", "questions", "charged", "confus"].filter(x => t.includes(x)).length;
  const positiveSignals = ["great", "good", "helpful", "professional", "smooth", "clearly", "excellent"].filter(x => t.includes(x)).length;
  const sentiment = negativeSignals > positiveSignals ? "Negative" : positiveSignals > negativeSignals ? "Positive" : "Neutral";
  const severity = sentiment === "Negative" ? Math.min(5, Math.max(2, negativeSignals + (review.rating <= 2 ? 1 : 0))) : 1;
  const actionable = sentiment === "Negative" && severity >= 2;

  return {
    sentiment,
    severity,
    category,
    is_actionable: actionable,
    needs_investigation: actionable,
    summary: actionable
      ? `Negative ${category.toLowerCase()} complaint requiring review.`
      : "Positive/neutral experience with no immediate investigation trigger.",
    route: actionable ? "Investigation" : "Archive"
  };
}

function demoAgent2(review, triage) {
  if (!triage?.needs_investigation) return {
    root_cause: "No investigation required.",
    evidence: "Triage did not identify an actionable negative complaint.",
    department: "Not required",
    lead: "Not required",
    confidence: 0.95,
    metrics: "Maintain current patient-experience standard."
  };

  const map = {
    "Wait Time": {
      root_cause: "OPD scheduling or peak-hour capacity bottleneck.",
      department: "OPD Operations",
      lead: "OPD Operations Manager",
      metrics: "Average waiting time and percentage of appointments starting within 15 minutes."
    },
    "Staff Behavior": {
      root_cause: "Front-desk service quality or appointment-process gap.",
      department: "Patient Services",
      lead: "Patient Experience Manager",
      metrics: "Front-desk response time and appointment-resolution satisfaction."
    },
    "Doctor Communication": {
      root_cause: "Consultation communication gap leaving patient questions unanswered.",
      department: "Clinical Quality",
      lead: "Clinical Quality Lead",
      metrics: "Patient understanding score and post-visit clarification requests."
    },
    Billing: {
      root_cause: "Potential mismatch between communicated estimate and final billing.",
      department: "Billing",
      lead: "Billing Supervisor",
      metrics: "Billing clarification requests and estimate-to-final-bill variance."
    },
    Cleanliness: {
      root_cause: "Facility cleanliness or housekeeping-process gap.",
      department: "Facilities",
      lead: "Facilities Manager",
      metrics: "Housekeeping audit score and repeat cleanliness complaints."
    }
  };
  const base = map[triage.category] || map["Staff Behavior"];
  return {
    root_cause: base.root_cause,
    evidence: `Review text: "${review.text}" Triage classified this as ${triage.category} with severity ${triage.severity}/5.`,
    department: base.department,
    lead: base.lead,
    confidence: Math.min(0.94, 0.72 + triage.severity * 0.04),
    metrics: base.metrics
  };
}

function demoAgent3(review, triage, investigation) {
  if (!triage?.needs_investigation) return {
    objective: "No corrective action required",
    immediate_actions: ["Record the positive/neutral feedback."],
    corrective_actions: [],
    preventive_actions: ["Continue the current patient-experience practice."],
    owner_role: "Patient Experience Team",
    timeline: "Routine review",
    success_metrics: ["Maintain positive patient feedback"],
    priority: "Low"
  };

  const actions = {
    "Wait Time": ["Review peak-hour appointment allocation", "Check actual OPD waiting-time data", "Notify patients proactively when appointments are delayed"],
    "Staff Behavior": ["Review the appointment interaction", "Run a short front-desk service refresher", "Provide a clear escalation path for booking issues"],
    "Doctor Communication": ["Review consultation communication workflow", "Provide a written treatment summary", "Offer a post-visit clarification channel"],
    Billing: ["Review estimate versus final bill", "Provide itemised estimates upfront", "Add a billing clarification checkpoint"],
    Cleanliness: ["Review housekeeping audit records", "Increase checks during peak hours", "Track repeat cleanliness complaints"]
  };
  const list = actions[triage.category] || actions["Staff Behavior"];
  return {
    objective: `Reduce ${triage.category.toLowerCase()} complaints for ${review.doctor}.`,
    immediate_actions: [list[0]],
    corrective_actions: [list[1]],
    preventive_actions: [list[2]],
    owner_role: investigation.lead,
    timeline: triage.severity >= 4 ? "Within 24–48 hours" : "Within 7 days",
    success_metrics: [investigation.metrics],
    priority: triage.severity >= 4 ? "High" : triage.severity >= 3 ? "Medium" : "Low"
  };
}

/* Try It page: the only backend call is the existing pipeline endpoint below. */
const PIPELINE_ENDPOINT = "/hospital/run-pipeline";
const PIPELINE_JOBS_ENDPOINT = "/hospital/pipeline-jobs";
const PIPELINE_STAGE_TEXT = {
  queued: "Starting…",
  retrieving: "Retrieving reviews from the selected source…",
  analysing: "Running Agents 1 → 3 on each review…",
  saving: "Saving results…",
};
function pipelineErrorMessage(detail, fallback) {
  if (typeof detail === "string") return detail;
  if (detail && typeof detail === "object") {
    const summary = detail.message || detail.error || "The server returned an error.";
    const debug = detail.debug ? `\n\nDebug details:\n${JSON.stringify(detail.debug, null, 2)}` : "";
    const nextStep = detail.next_step ? `\n\nNext step: ${detail.next_step}` : "";
    return `${summary}${debug}${nextStep}`;
  }
  return fallback;
}
// Raised from the old 500 cap; the backend now accepts up to 5000 reviews per run.
const REVIEW_COUNT_MAX = 5000;
const SOURCE_OPTIONS = {
  apify: {
    label: "Google Maps reviews (via Apify)", supported: true,
    desc: "Fetches live Google Maps reviews through Apify's reviews actor. Works online and is reliable for larger review counts."
  },
  dataset: {
    label: "Imported dataset", supported: true,
    desc: "Searches the imported review dataset stored in PostgreSQL. It does not contact Google Maps."
  },
};
const TIME_RANGE_OPTIONS = {
  all: "All time",
  "1m": "Last 1 month",
  "3m": "Last 3 months",
  "6m": "Last 6 months",
  "1y": "Last 1 year",
};

function AgentPlayground({ go, apiBaseUrl = API.baseUrl, role = "" }) {
  const [providerType, setProviderType] = useState("hospital");
  const [diseaseInput, setDiseaseInput] = useState("");
  const [hospitalInput, setHospitalInput] = useState("");
  const [locationInput, setLocationInput] = useState("");
  // Two sources for every role: Google Maps reviews via Apify (default) and the imported dataset.
  const [source, setSource] = useState("apify");
  const sourceTouched = useRef(false);
  const [timeRange, setTimeRange] = useState("all");
  const [fieldErrors, setFieldErrors] = useState({});
  const [reviewCount, setReviewCount] = useState("20");
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(null);
  // Stops polling a background analysis job after the person leaves this page.
  const mountedRef = useRef(true);
  useEffect(() => { mountedRef.current = true; return () => { mountedRef.current = false; }; }, []);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [decision, setDecision] = useState({});
  const [planEdits, setPlanEdits] = useState({});
  const [emailDrafts, setEmailDrafts] = useState({});
  const [emailBusy, setEmailBusy] = useState({});
  const [emailErrors, setEmailErrors] = useState({});

  const base = () => String(apiBaseUrl || API.baseUrl || "").trim().replace(/\/+$/, "");

  const updateEmailDraft = (id, patch) => setEmailDrafts(current => ({
    ...current,
    [id]: { recipient: "", subject: "", body: "", sent: false, ...(current[id] || {}), ...patch }
  }));

  const savePlanDecision = async ({ id, reviewId, status, plan }) => {
    const numericId = Number(reviewId);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      setEmailErrors(current => ({ ...current, [id]: "This result has no valid database review_id. The decision cannot be saved or emailed." }));
      return false;
    }
    try {
      const res = await fetch(`${base()}/reviews/${numericId}/decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, response: JSON.stringify({ action_plan: plan }) })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Could not save the decision to the database.");
      setDecision(current => ({ ...current, [id]: status }));
      setEmailErrors(current => ({ ...current, [id]: "" }));
      // Remove a rejected plan from the active pipeline view only after the
      // backend confirms the rejection was saved. The decision stays in the
      // database for audit/history rather than hard-deleting the source review.
      if (status === "rejected") {
        setResult(current => {
          if (!current) return current;
          const rejectedId = String(id);
          const isRejectedEntry = entry => {
            const review = entry?.review && typeof entry.review === "object" ? entry.review : {};
            return String(review.review_id ?? entry?.review_id ?? entry?.id ?? "") === rejectedId;
          };
          if (Array.isArray(current)) return current.filter(entry => !isRejectedEntry(entry));
          if (Array.isArray(current.cases)) return { ...current, cases: current.cases.filter(entry => !isRejectedEntry(entry)) };
          if (Array.isArray(current.results)) return { ...current, results: current.results.filter(entry => !isRejectedEntry(entry)) };
          return current;
        });
      }
      return true;
    } catch (e) {
      setEmailErrors(current => ({ ...current, [id]: e.message || "Could not save the decision." }));
      return false;
    }
  };

  const generateEmailDraft = async ({ id, reviewId, plan }) => {
    const numericId = Number(reviewId);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      setEmailErrors(current => ({ ...current, [id]: "This result has no valid database review_id, so the email draft cannot be generated." }));
      return;
    }
    const recipient = (emailDrafts[id]?.recipient || "").trim();
    setEmailBusy(current => ({ ...current, [id]: "generate" }));
    setEmailErrors(current => ({ ...current, [id]: "" }));
    try {
      const res = await fetch(`${base()}/reviews/${numericId}/generate-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipient, action_plan: plan })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Email draft generation failed.");
      updateEmailDraft(id, { recipient: data.recipient ?? recipient, subject: data.subject || "", body: data.body || "", sent: false });
    } catch (e) { setEmailErrors(current => ({ ...current, [id]: e.message || "Email draft generation failed." })); }
    finally { setEmailBusy(current => ({ ...current, [id]: false })); }
  };

  const sendEmailDraft = async ({ id, reviewId }) => {
    const numericId = Number(reviewId);
    const draft = emailDrafts[id] || {};
    if (!Number.isInteger(numericId) || numericId <= 0) { setEmailErrors(current => ({ ...current, [id]: "This result has no valid database review_id." })); return; }
    setEmailBusy(current => ({ ...current, [id]: "send" }));
    setEmailErrors(current => ({ ...current, [id]: "" }));
    try {
      const res = await fetch(`${base()}/reviews/${numericId}/send-approval-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipient: draft.recipient, subject: draft.subject, body: draft.body })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Email sending failed.");
      updateEmailDraft(id, { sent: true, recipient: data.recipient || draft.recipient });
    } catch (e) { setEmailErrors(current => ({ ...current, [id]: e.message || "Email sending failed." })); }
    finally { setEmailBusy(current => ({ ...current, [id]: false })); }
  };

  const startHospitalReviewRun = async () => {
    const value = hospitalInput.trim();
    const errs = {};
    if (providerType === "disease" ? !diseaseInput.trim() : !value) errs.provider = providerType === "doctor" ? "Enter the doctor's name." : providerType === "disease" ? "Enter a disease or condition." : "Enter a hospital / clinic name or Google Maps URL.";
    const countText = String(reviewCount).trim();
    const requestedCount = Number(countText);
    if (!countText) errs.count = "Enter the number of reviews.";
    else if (!/^\d+$/.test(countText) || !Number.isInteger(requestedCount) || requestedCount < 1) errs.count = "Enter a positive whole number (1 or more).";
    else if (requestedCount > REVIEW_COUNT_MAX) errs.count = `The current frontend limit is ${REVIEW_COUNT_MAX} reviews per run. Enter ${REVIEW_COUNT_MAX} or fewer.`;
    if (!SOURCE_OPTIONS[source].supported) errs.source = SOURCE_OPTIONS[source].unsupportedMessage;
    setFieldErrors(errs);
    if (Object.keys(errs).length) { setError(""); return; }
    setRunning(true); setError(""); setResult(null); setDecision({}); setPlanEdits({});
    const queryValue = providerType === "disease" ? diseaseInput.trim() : value;
    const isUrl = providerType !== "disease" && /^https?:\/\//i.test(value);
    const isDoctor = providerType === "doctor";
    if (role === "patient") recordSearchTopic(queryValue);
    setProgress({ stage: "queued" });
    try {
      const requestBody = JSON.stringify({
          hospital_name: isUrl || isDoctor || providerType === "disease" ? "" : value,
          google_maps_url: isUrl ? value : "",
          review_count: requestedCount,
          input: queryValue,
          provider_type: providerType,
          doctor_name: isDoctor ? value : "",
          disease_query: providerType === "disease" ? diseaseInput.trim() : "",
          location: locationInput.trim(),
          source,
          reviews_time_range: timeRange
        });
      const fallbackMessage = "Could not process this hospital. Check the backend pipeline endpoint.";
      // Background job: poll for progress and show each review as soon as the agents finish it.
      const startRes = await fetch(`${base()}${PIPELINE_JOBS_ENDPOINT}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: requestBody });
      if (startRes.status === 404 || startRes.status === 405) {
        // Older backend without job support: use the original single request.
        const res = await fetch(`${base()}${PIPELINE_ENDPOINT}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: requestBody });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(pipelineErrorMessage(data?.detail, fallbackMessage));
        setResult(data);
        return;
      }
      const started = await startRes.json().catch(() => ({}));
      if (!startRes.ok || !started.job_id) throw new Error(pipelineErrorMessage(started?.detail, fallbackMessage));
      let misses = 0;
      for (;;) {
        await new Promise(r => setTimeout(r, 2000));
        if (!mountedRef.current) return;
        let job;
        try {
          const pollRes = await fetch(`${base()}${PIPELINE_JOBS_ENDPOINT}/${started.job_id}`);
          job = await pollRes.json().catch(() => ({}));
          if (!pollRes.ok) throw new Error(pipelineErrorMessage(job?.detail, "Lost track of the analysis job."));
          misses = 0;
        } catch (pollErr) {
          // Tolerate a few failed polls (e.g. the backend is busy) before giving up.
          if (++misses >= 5) throw pollErr;
          continue;
        }
        if (job.status === "done") { setResult(job.response); setProgress(null); break; }
        if (job.status === "error") throw new Error(pipelineErrorMessage(job.error?.detail, fallbackMessage));
        const partial = job.partial || {};
        setProgress({ stage: job.stage, processed: partial.processed || 0, total: partial.reviews_found || 0, apifySeconds: job.stage === "retrieving" ? partial.apify_seconds : undefined });
        if (Array.isArray(partial.results) && partial.results.length) setResult({ ...partial, partial: true });
      }
    } catch (e) { setError(e.message || "Unable to start the review analysis."); }
    finally { setRunning(false); setProgress(null); }
  };

  const cases = Array.isArray(result?.results) ? result.results : Array.isArray(result?.reviews) ? result.reviews : Array.isArray(result?.cases) ? result.cases : [];
  const pick = (item, ...keys) => { for (const key of keys) { const value = item?.[key]; if (value !== undefined && value !== null && value !== "") return value; } return "—"; };
  const renderList = (value) => Array.isArray(value)
    ? <ul>{value.map((x, i) => <li key={i}>{typeof x === "string" ? x : JSON.stringify(x)}</li>)}</ul>
    : <p className="muted" style={{ whiteSpace: "pre-wrap" }}>{typeof value === "object" && value ? JSON.stringify(value, null, 2) : (value || "—")}</p>;

  return <>
    <header className="phead" style={{ width: "100%", boxSizing: "border-box" }}>
      <div style={{ width: "100%" }}>
        <button className="crumb" onClick={() => go("home")}>← Back to Home</button>
        <h1>Try AegisCare</h1>
        <p>Search patient reviews by hospital, doctor, or disease, then run the existing AI analysis workflow.</p>
      </div>
      <EcgLine className="phead-ecg" />
    </header>

    <section className="panel" style={{ marginTop: 0, width: "100%", boxSizing: "border-box", padding: "clamp(18px,3vw,36px)" }} aria-labelledby="try-form-title">
      <span className="n">START A REVIEW ANALYSIS</span>
      <h2 className="ph2" id="try-form-title" style={{ marginTop: 8 }}>Set up your analysis</h2>

      <fieldset style={{ border: 0, padding: 0, margin: "18px 0 0" }} disabled={running}>
        <legend className="fl">What do you want to analyse?</legend>
        <div role="radiogroup" aria-label="Analysis type" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(200px,100%),1fr))", gap: 12, marginTop: 8 }}>
          {[["hospital", "Hospital / Clinic", "hospital"], ["doctor", "Doctor", "user"], ["disease", "Disease / Condition", "activity"]].map(([k, l, ic]) =>
            <button type="button" key={k} role="radio" aria-checked={providerType === k} onClick={() => { setProviderType(k); setFieldErrors({}); }}
              className={"btn" + (providerType === k ? " pri" : "")}
              style={{ display: "flex", alignItems: "center", gap: 10, justifyContent: "flex-start", padding: "14px 16px", textAlign: "left", borderWidth: providerType === k ? 2 : 1 }}>
              <Icon n={ic} size={22} /><span>{l}</span>{providerType === k && <span aria-hidden="true" style={{ marginLeft: "auto" }}>✓</span>}
            </button>)}
        </div>
      </fieldset>

      <div className="grid2" style={{ gap: 14, marginTop: 18 }}>
        <div className="field" style={{ minWidth: 0 }}>
          <label className="fl" htmlFor="provider-input">{providerType === "doctor" ? "Doctor name" : providerType === "disease" ? "Disease / condition" : "Hospital / Clinic name"}</label>
          <input id="provider-input" className="f" value={providerType === "disease" ? diseaseInput : hospitalInput} onChange={e => providerType === "disease" ? setDiseaseInput(e.target.value) : setHospitalInput(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !running) startHospitalReviewRun(); }}
            placeholder={providerType === "doctor" ? "e.g. Dr. Priya Sharma" : providerType === "disease" ? "e.g. diabetes, asthma, cancer" : "Enter a hospital name or paste a Google Maps profile URL"} disabled={running}
            aria-invalid={Boolean(fieldErrors.provider)} aria-describedby={fieldErrors.provider ? "provider-err" : undefined} style={{ width: "100%", boxSizing: "border-box" }} />
          {fieldErrors.provider && <p id="provider-err" role="alert" className="small" style={{ color: "var(--crit)", marginTop: 6 }}>{fieldErrors.provider}</p>}
        </div>
        <div className="field" style={{ minWidth: 0 }}>
          <label className="fl" htmlFor="location-input">Location / city <span className="muted">(optional)</span></label>
          <input id="location-input" className="f" value={locationInput} onChange={e => setLocationInput(e.target.value)} placeholder="Helps when several providers share a name" disabled={running} style={{ width: "100%", boxSizing: "border-box" }} />
        </div>
      </div>

      <div className="grid2" style={{ gap: 14, marginTop: 18 }}>
        <div className="field" style={{ minWidth: 0 }}>
          <label className="fl" htmlFor="source-select">Review source</label>
          <select id="source-select" className="f" value={source} onChange={e => { sourceTouched.current = true; setSource(e.target.value); setFieldErrors(cur => ({ ...cur, source: "" })); }} disabled={running} aria-describedby="source-help" style={{ width: "100%", boxSizing: "border-box" }}>
            {Object.entries(SOURCE_OPTIONS).map(([k, o]) => <option key={k} value={k}>{o.label}</option>)}
          </select>
          <p id="source-help" className="small muted" style={{ marginTop: 7 }}>{SOURCE_OPTIONS[source].desc}</p>
          {!SOURCE_OPTIONS[source].supported && <p role="status" className="small" style={{ color: "var(--warn)", marginTop: 6 }}>Not available yet: {SOURCE_OPTIONS[source].unsupportedMessage}</p>}
          {fieldErrors.source && <p role="alert" className="small" style={{ color: "var(--crit)", marginTop: 6 }}>{fieldErrors.source}</p>}
        </div>
        <div className="field" style={{ minWidth: 0 }}>
          <label className="fl" htmlFor="timerange-select">Review time range</label>
          <select id="timerange-select" className="f" value={timeRange} onChange={e => setTimeRange(e.target.value)} disabled={running} aria-describedby="timerange-help" style={{ width: "100%", boxSizing: "border-box" }}>
            {Object.entries(TIME_RANGE_OPTIONS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          <p id="timerange-help" className="small muted" style={{ marginTop: 7 }}>Only reviews posted within this window are kept. "All time" applies no filter. Google Maps review dates are relative (e.g. "3 months ago"), so this is applied as the reviews are read.</p>
        </div>
      </div>

      <div className="grid2" style={{ gap: 14, marginTop: 18 }}>
        <div className="field" style={{ minWidth: 0 }}>
          <label className="fl" htmlFor="review-count">Number of reviews</label>
          <input id="review-count" className="f" type="number" inputMode="numeric" min="1" step="1" value={reviewCount} onChange={e => setReviewCount(e.target.value)} placeholder="Enter number of reviews" disabled={running}
            aria-invalid={Boolean(fieldErrors.count)} aria-describedby="review-count-help" style={{ width: "100%", boxSizing: "border-box" }} />
          <p id="review-count-help" className="small muted" style={{ marginTop: 7 }}>Any whole number from 1 to {REVIEW_COUNT_MAX}. The results show how many reviews were actually found and processed.</p>
          {fieldErrors.count && <p role="alert" className="small" style={{ color: "var(--crit)", marginTop: 6 }}>{fieldErrors.count}</p>}
        </div>
      </div>

      <div className="row" style={{ marginTop: 22, alignItems: "center" }}>
        <button type="button" className="btn pri" disabled={running} onClick={startHospitalReviewRun} style={{ minHeight: 44, padding: "10px 22px" }}>
          {running ? "Analysing reviews…" : "Retrieve reviews & analyse"}
        </button>
        {running && <span className="small muted" role="status" aria-live="polite">{progress && PIPELINE_STAGE_TEXT[progress.stage] ? PIPELINE_STAGE_TEXT[progress.stage] : "Retrieving reviews and running Agents 1 → 3."}{progress?.apifySeconds ? ` Apify is still collecting reviews (${Math.floor(progress.apifySeconds / 60)} min ${progress.apifySeconds % 60} s).` : ""}{progress?.total ? ` ${progress.processed || 0} of ${progress.total} reviews done.` : ""} This can take a few minutes; results appear below as each review finishes.</span>}
      </div>
      {error && <div className="panel" role="alert" style={{ marginTop: 16, borderColor: "var(--crit)", color: "var(--crit)", whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{error}</div>}
    </section>

    {role === "patient" && result && <PrepTips topic={bestPrepTopic(providerType === "disease" ? diseaseInput : hospitalInput)} />}

    {result && <section className="panel" style={{ marginTop: 20 }}>
      <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
        <div><span className="n">FINAL OUTPUT</span><h2 className="ph2" style={{ marginTop: 8 }}>{pick(result, "hospital_name") !== "—" ? pick(result, "hospital_name") : hospitalInput}</h2><p className="small muted">The agents ran in the background. Review the final recommendations below.</p></div>
        {result.partial ? <span className="chip pending">IN PROGRESS</span> : <span className="chip approved">READY FOR REVIEW</span>}
      </div>
      <div className="three" style={{ marginBottom: 18 }}>
        <div><span className="n">Reviews found</span><h3>{pick(result, "reviews_found", "total_reviews", "count")}</h3></div>
        <div><span className="n">Processed</span><h3>{pick(result, "processed_by_agent1", "processed", "processed_count", "analysed_count")}</h3></div>
        <div><span className="n">Negative reviews</span><h3>{pick(result, "negative_reviews_selected", "negative_reviews", "negative_count") != "—" ? pick(result, "negative_reviews_selected", "negative_reviews", "negative_count") : cases.filter(item => String((item.agent1 || item.triage || item).sentiment || "").toLowerCase() === "negative" || item.is_negative_review === true).length}</h3></div>
      </div>
      {cases.length > 0 && (() => {
        const stage = (label, ok, fail, total) => <div><span className="n">{label}</span><h3>{fail ? `${fail} failed` : ok ? `${ok} / ${total} returned` : "No output"}</h3></div>;
        const neg = cases.filter(c => c.agent2 || c.analysis || c.investigation || c.agent2_error || c.agent3 || c.action_plan || c.action_plan_result || c.agent3_error);
        return <div className="three" style={{ marginBottom: 18 }}>
          {stage("Review triage", cases.filter(c => c.agent1 || c.triage).length, cases.filter(c => c.agent1_error).length, cases.length)}
          {stage("Root-cause analysis", neg.filter(c => c.agent2 || c.analysis || c.investigation).length, neg.filter(c => c.agent2_error).length, neg.length)}
          {stage("Suggested actions", neg.filter(c => c.agent3 || c.action_plan || c.action_plan_result).length, neg.filter(c => c.agent3_error).length, neg.length)}
        </div>;
      })()}
      {cases.length ? cases.map((item, index) => {
        const review = item.review && typeof item.review === "object" ? item.review : {};
        const id = String(review.review_id ?? item.review_id ?? item.id ?? index);
        const triage = item.agent1 || item.triage || item;
        const analysis = item.agent2 || item.analysis || item.investigation || {};
        const plan = item.agent3 || item.action_plan || item.action_plan_result || {};
        const isNegative = item.is_negative_review === true || String(triage.sentiment || item.sentiment || "").toLowerCase() === "negative" || Boolean(item.agent2 || item.analysis || item.investigation || item.agent3 || item.action_plan);
        const hasPlan = Boolean(item.agent3 || item.action_plan || item.action_plan_result);
        const status = decision[id] || item.decision || "pending";
        if (status === "rejected") return null;
        const originalPlan = (() => {
          if (typeof plan === "string") {
            try { return JSON.parse(plan); } catch { return { objective: plan }; }
          }
          return plan && typeof plan === "object" && !Array.isArray(plan) ? plan : {};
        })();
        const editablePlan = (() => {
          const edited = planEdits[id];
          if (edited && typeof edited === "object") return edited;
          if (typeof edited === "string") {
            try { return JSON.parse(edited); } catch { return originalPlan; }
          }
          return originalPlan;
        })();
        const reviewText = review.review_text ?? item.review_text ?? (typeof item.review === "string" ? item.review : "");
        const displayValue = (value) => value === undefined || value === null || value === "" ? "Not returned" : value;
        const updatePlanField = (key, value, wasArray) => setPlanEdits(current => {
          const existing = current[id] && typeof current[id] === "object" ? current[id] : originalPlan;
          let nextValue = value;
          if (wasArray) nextValue = value.split("\n").map(line => line.trim()).filter(Boolean);
          return { ...current, [id]: { ...existing, [key]: nextValue } };
        });
        const planLabel = key => key.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
        const preferredPlanFields = ["objective", "priority", "immediate_actions", "corrective_actions", "preventive_actions", "owner_role", "timeline", "success_metrics"];
        const planFields = [...preferredPlanFields.filter(key => Object.prototype.hasOwnProperty.call(editablePlan, key)), ...Object.keys(editablePlan).filter(key => !preferredPlanFields.includes(key))];
        return <article className="panel" key={id} style={{ marginTop: 14, overflowWrap: "anywhere" }}>
          <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}><div><span className="n">REVIEW {index + 1} · {displayValue(review.overall_rating ?? item.overall_rating)} / 5 stars</span><h3 style={{ marginTop: 6 }}>{review.reviewer_name || item.reviewer_name || `Review ${index + 1}`}</h3></div><span className={status === "approved" ? "chip approved" : status === "rejected" ? "chip pending" : "chip"}>{status.toUpperCase()}</span></div>
          <div className="lab">Patient review</div><p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{reviewText || "Review text was not returned."}</p>
          <section className="panel" style={{ marginTop: 12 }}><h3>Intake &amp; triage</h3>
            <div className="rowline"><span className="muted">Sentiment</span><b>{displayValue(triage.sentiment)}</b></div>
            <div className="rowline"><span className="muted">Severity</span><b>{triage.severity !== undefined ? `${triage.severity} / 5` : "Not returned"}</b></div>
            <div className="rowline"><span className="muted">Complaint category</span><b>{displayValue(triage.category)}</b></div>
            <div className="rowline"><span className="muted">Routing</span><b>{displayValue(triage.route)}</b></div>
            <div className="lab">Summary</div>{renderList(triage.summary)}
            {item.agent1_error && <p role="alert">Triage error: {item.agent1_error}</p>}
          </section>
          {isNegative && <section className="panel" style={{ marginTop: 12 }}><h3>Root-cause analysis</h3>
            {item.agent2_error ? <p role="alert">Analysis failed: {item.agent2_error}</p> : (item.agent2 || item.analysis || item.investigation) ? <>
              <div className="lab">Root cause</div>{renderList(analysis.root_cause)}
              <div className="lab">Evidence</div>{renderList(analysis.evidence)}
              <div className="rowline"><span className="muted">Department</span><b>{displayValue(analysis.department)}</b></div>
              <div className="rowline"><span className="muted">Responsible lead</span><b>{displayValue(analysis.lead)}</b></div>
              <div className="rowline"><span className="muted">Confidence</span><b>{analysis.confidence !== undefined ? `${Math.round(Number(analysis.confidence) * 100)}%` : "Not returned"}</b></div>
              <div className="lab">Metrics / context</div>{renderList(analysis.metrics)}
            </> : <p className="muted">No root-cause analysis was returned for this review.</p>}
          </section>}
          {isNegative ? <section className="panel" style={{ marginTop: 12 }}><h3>Editable action plan</h3>
            {item.agent3_error ? <p role="alert">Action plan failed: {item.agent3_error}</p> : hasPlan ? <>
              <p className="small muted">Edit the proposed plan before deciding. Your edits and decision remain in this page's current session.</p>
              <div className="grid2" style={{ gap: 14, marginTop: 14 }}>
                {planFields.map(key => {
                  const value = editablePlan[key];
                  const isArray = Array.isArray(value);
                  const isObject = value !== null && typeof value === "object" && !isArray;
                  const fieldValue = isArray ? value.map(entry => typeof entry === "string" ? entry : JSON.stringify(entry)).join("\n") : isObject ? JSON.stringify(value, null, 2) : (value === undefined || value === null ? "" : String(value));
                  const isLong = isArray || isObject || /action|objective|metric|evidence|description|reason|outcome|summary|response|email|prevent|correct|immediate|recommendation|risk|follow/i.test(key);
                  return <div key={key} style={{ minWidth: 0, gridColumn: isLong ? "1 / -1" : undefined }}>
                    <label className="fl" htmlFor={`agent3-${id}-${key}`}>{planLabel(key)}</label>
                    {key === "priority" ? <select id={`agent3-${id}-${key}`} className="f" value={fieldValue} disabled={status !== "pending"} onChange={e => updatePlanField(key, e.target.value, false)} style={{ width: "100%", boxSizing: "border-box" }}>
                      {!["critical", "high", "medium", "low"].includes(fieldValue.toLowerCase()) && <option value={fieldValue}>{fieldValue || "Select priority"}</option>}
                      <option value="Critical">Critical</option><option value="High">High</option><option value="Medium">Medium</option><option value="Low">Low</option>
                    </select> : <textarea id={`agent3-${id}-${key}`} className="f" aria-label={`Edit ${planLabel(key)}`} rows={isLong ? Math.min(6, Math.max(3, fieldValue.split("\n").length)) : 2} value={fieldValue} disabled={status !== "pending"} onChange={e => updatePlanField(key, e.target.value, isArray)} style={{ width: "100%", boxSizing: "border-box", resize: "vertical", lineHeight: 1.5 }} />}
                    {isArray && <div className="small muted" style={{ marginTop: 4 }}>Enter one item per line.</div>}
                  </div>;
                })}
              </div>
            </> : <p className="muted">No action plan was returned for this negative review.</p>}
          </section> : null}
          {isNegative && <div className="row" style={{ marginTop: 14 }}>
            <button className="btn pri" disabled={status !== "pending" || !hasPlan} onClick={() => savePlanDecision({ id, reviewId: item.database_review_id ?? review.review_id ?? item.review_id ?? item.id, status: "approved", plan: editablePlan })}>Approve edited plan</button>
            <button className="btn" disabled={status !== "pending" || !hasPlan} onClick={() => savePlanDecision({ id, reviewId: item.database_review_id ?? review.review_id ?? item.review_id ?? item.id, status: "rejected", plan: editablePlan })}>Reject plan</button>
          </div>}
          {emailErrors[id] && status !== "approved" && <p role="alert" style={{ marginTop: 10, color: "var(--crit)", whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{emailErrors[id]}</p>}
          {isNegative && status === "approved" && <section className="panel" style={{ marginTop: 14 }}>
            <h3>Patient email · LLM-generated draft</h3>
            <p className="small muted">Generate a draft after approval, review/edit it, then send it explicitly. For the demo, enter your own email address. Public reviews do not expose the reviewer's email.</p>
            <div className="field" style={{ marginTop: 12 }}>
              <label className="fl" htmlFor={`email-recipient-${id}`}>Recipient email (demo: your email)</label>
              <input id={`email-recipient-${id}`} className="f" type="email" placeholder="you@example.com" value={emailDrafts[id]?.recipient || ""} onChange={e => updateEmailDraft(id, { recipient: e.target.value })} disabled={Boolean(emailBusy[id]) || Boolean(emailDrafts[id]?.sent)} />
            </div>
            <div className="row" style={{ marginTop: 12 }}>
              <button className="btn pri" disabled={Boolean(emailBusy[id]) || Boolean(emailDrafts[id]?.sent)} onClick={() => generateEmailDraft({ id, reviewId: item.database_review_id ?? review.review_id ?? item.review_id ?? item.id, plan: editablePlan })}>{emailBusy[id] === "generate" ? "Generating email…" : "Generate Email Draft"}</button>
              {emailDrafts[id]?.subject && <span className="small muted">Draft generated — edit it before sending.</span>}
            </div>
            {emailDrafts[id]?.subject && <>
              <div className="field" style={{ marginTop: 14 }}><label className="fl" htmlFor={`email-subject-${id}`}>Subject</label><input id={`email-subject-${id}`} className="f" value={emailDrafts[id].subject} onChange={e => updateEmailDraft(id, { subject: e.target.value })} disabled={Boolean(emailBusy[id]) || Boolean(emailDrafts[id]?.sent)} /></div>
              <div className="field" style={{ marginTop: 12 }}><label className="fl" htmlFor={`email-body-${id}`}>Email body</label><textarea id={`email-body-${id}`} className="f" rows={8} value={emailDrafts[id].body} onChange={e => updateEmailDraft(id, { body: e.target.value })} disabled={Boolean(emailBusy[id]) || Boolean(emailDrafts[id]?.sent)} style={{ width: "100%", boxSizing: "border-box", resize: "vertical", lineHeight: 1.6 }} /></div>
              <div className="row" style={{ marginTop: 12, alignItems: "center" }}>
                <button className="btn pri" disabled={Boolean(emailBusy[id]) || Boolean(emailDrafts[id]?.sent) || !emailDrafts[id].recipient?.trim() || !emailDrafts[id].subject?.trim() || !emailDrafts[id].body?.trim()} onClick={() => sendEmailDraft({ id, reviewId: item.database_review_id ?? review.review_id ?? item.review_id ?? item.id })}>{emailBusy[id] === "send" ? "Sending…" : "Send Email"}</button>
                {emailDrafts[id]?.sent && <span className="chip approved">Email sent to {emailDrafts[id].recipient}</span>}
              </div>
            </>}
            {emailErrors[id] && <p role="alert" style={{ marginTop: 12, color: "var(--crit)", whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{emailErrors[id]}</p>}
          </section>}
        </article>;
      }) : (<p className="muted">The pipeline returned no individual results. Check the response format from the backend.</p>)}
    </section>}
  </>;
}

function GoogleLogin({ apiBaseUrl = API.baseUrl, go, signedIn, email }) {
  const [checking, setChecking] = useState(false);
  const [serverDown, setServerDown] = useState("");
  const startGoogleAuth = async (mode) => {
    // The session cookie is set on the host that starts sign-in, and Google returns to
    // http://localhost:8000. Using 127.0.0.1 here would cause "mismatching_state".
    const base = String(apiBaseUrl || API.baseUrl).trim().replace(/\/$/, "").replace("//127.0.0.1", "//localhost");
    // Before leaving the page, make sure the AegisCare server answers, so a stopped
    // server shows a clear message here instead of the browser's "site can't be reached".
    // "no-cors" only tests that the server is up; the sign-in flow itself is unchanged.
    setServerDown(""); setChecking(true);
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 5000);
      await fetch(base + "/auth/me", { mode: "no-cors", credentials: "include", cache: "no-store", signal: ctrl.signal });
      clearTimeout(timer);
    } catch (_) {
      setChecking(false);
      setServerDown(base);
      return;
    }
    // Google handles first-time account creation and returning-user sign-in in the same secure flow.
    window.location.href = base + "/auth/google/start?mode=" + encodeURIComponent(mode);
  };
  const onHostedSite = typeof window !== "undefined" && !/^(localhost|127\.0\.0\.1)$/.test(window.location.hostname) && /\/\/(localhost|127\.0\.0\.1)[:/]/.test(serverDown);
  return <section className="auth-shell">
    <div className="auth-art">
      <div className="auth-brand"><Mark size={36} /><span>AegisCare AI</span></div>
      <h2>Better care starts with listening to patients.</h2>
      <HeroArt variant="patient" />
      <ul className="auth-points">
        <li><LpIcon n="shield" size={18} /><span>Sign in securely with Google. AegisCare never sees your password.</span></li>
        <li><LpIcon n="lock" size={18} /><span>Your searches and requests stay in your own account.</span></li>
        <li><LpIcon n="info" size={18} /><span>Guidance only. AegisCare does not diagnose or replace a doctor.</span></li>
      </ul>
    </div>
    <div className="auth-form">
      <p className="n" style={{ letterSpacing: ".12em" }}>WELCOME TO AEGISCARE AI</p>
      <h1 style={{ fontSize: 30, margin: "10px 0" }}>Sign in</h1>
      <p className="muted" style={{ lineHeight: 1.7, marginBottom: 24 }}>Continue with your Google account. New users are asked a few quick details (who they are, city, organization) before the dashboard.</p>
      {signedIn ? <><p className="chip approved" style={{ display: "inline-block", alignSelf: "center" }}>Signed in{email ? ` as ${email}` : ""}</p><div style={{ marginTop: 20 }}><button className="btn pri" onClick={() => go("dashboard")}>Go to dashboard →</button></div></> : <div style={{ display: "flex", flexDirection: "column", alignItems: "stretch", gap: 12, maxWidth: 340, margin: "0 auto", width: "100%" }}>
        <button className="btn pri" onClick={() => startGoogleAuth("login")} disabled={checking} style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 10, padding: "12px 20px", minHeight: 46 }}>
          <span aria-hidden="true" style={{ fontWeight: 700, fontSize: 18 }}>G</span> {checking ? "Connecting…" : "Continue with Google"}
        </button>
        {serverDown && <div role="alert" style={{ marginTop: 16, padding: "12px 14px", border: "1px solid var(--crit)", textAlign: "left", lineHeight: 1.6 }}>
          <b style={{ color: "var(--crit)" }}>The AegisCare server isn't running.</b>
          <div className="small" style={{ marginTop: 4 }}>Sign-in needs the backend at <code>{serverDown}</code>.
            {onHostedSite
              ? <> This online page can only sign in once the backend is hosted on the internet. For now, start the backend on your computer and open <a href="http://localhost:5173">http://localhost:5173</a>.</>
              : <> Start it from the project folder with <code>uvicorn api:app --reload --port 8000</code>, then press Continue with Google again.</>}
          </div>
        </div>}
      </div>}
      <div style={{ marginTop: 22 }}><button className="link" onClick={() => go("home")}>← Back to home</button></div>
      <p className="small muted" style={{ marginTop: 20 }}>Google is used for authentication. Google Business Profile access requires separate permission.</p>
    </div>
  </section>;
}

function Home({ explore }) {
  return <>
  <section className="landing-hero">
    <div className="hero-orb hero-orb-left" aria-hidden="true" />
    <div className="hero-orb hero-orb-right" aria-hidden="true" />
    <div className="hero-dots" aria-hidden="true" />
    <HeroMedical />
    <EcgLine className="hero-ecg" />
    <div className="hero-copy">
      <span className="hero-eyebrow">AI-POWERED PATIENT EXPERIENCE INTELLIGENCE</span>
      <h1>AegisCare <span>AI</span></h1>
      <p>Turn patient voices into clearer<br className="desktop-break" /> insights and better care.</p>
      <button className="hero-explore" onClick={explore}>Explore the platform <span aria-hidden="true">↗</span></button>
    </div>
    <div className="hero-features" id="how-it-works">
      <div><span className="feature-icon">◌</span><span>Review intelligence</span></div>
      <i />
      <div><span className="feature-icon">▤</span><span>Clinical context</span></div>
      <i />
      <div><span className="feature-icon">▥</span><span>Actionable improvements</span></div>
    </div>
  </section>
  <HomeExtras explore={explore} />
  </>;
}

/* ----------------------------- dashboard ----------------------------- */
function Trend({ data }) {
  const W = 640, H = 210, L = 34, B = 28, T = 10, R = 12;
  const top = Math.max(5, Math.ceil(Math.max(...data) / 5) * 5);
  const x = i => L + i * (W - L - R) / (data.length - 1);
  const y = v => H - B - (v / top) * (H - B - T);
  const d = data.map((v, i) => (i ? "L" : "M") + x(i).toFixed(1) + " " + y(v).toFixed(1)).join(" ");
  return <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Negative reviews per week">
    {[0, top / 2, top].map(t => <g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="var(--line)" /><text x={L - 8} y={y(t) + 4} textAnchor="end" fontSize="11.5" fill="var(--muted)">{t}</text></g>)}
    <path d={d} fill="none" stroke="var(--brand)" strokeWidth="2.2" strokeLinejoin="round" />
    {data.map((v, i) => <g key={i}><circle cx={x(i)} cy={y(v)} r="3.5" fill="var(--surface)" stroke="var(--brand)" strokeWidth="2" />
      <text x={x(i)} y={H - 8} textAnchor="middle" fontSize="11.5" fill="var(--muted)">{TREND_LABELS[i]}</text></g>)}
  </svg>;
}

/* ---------------- dashboard chart helpers ---------------- */
const ROOT_THEMES = [
  ["Communication gaps", /communicat|explain|inform|not told|unanswered|clarif/],
  ["Billing transparency", /bill|estimate|charge|price|cost/],
  ["OPD scheduling & capacity", /schedul|capacity|peak|opd|wait|queue/],
  ["Front-desk & booking", /front.?desk|reception|booking|appointment|responsive/],
  ["Staff behaviour", /staff|behaviou?r|rude|attitude|courtesy/],
  ["Cleanliness & facilities", /clean|hygien|housekeep|facilit/],
];
function rootTheme(text) {
  const t = String(text || "").toLowerCase().trim();
  if (!t || t === "analysis pending" || t === "pending") return "Awaiting analysis";
  if (t.includes("no investigation required")) return null;
  for (const [name, re] of ROOT_THEMES) if (re.test(t)) return name;
  return "Other";
}

function startOfWeek(d) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; }
function startOfMonth(d) { return new Date(d.getFullYear(), d.getMonth(), 1); }

function buildTimeSeries(reviews) {
  const dated = []; let undated = 0;
  reviews.forEach(r => {
    const d = r.dateRaw ? new Date(r.dateRaw) : null;
    if (d && !isNaN(d.getTime())) dated.push({ d, neg: r.sentiment === "Negative" }); else undated++;
  });
  if (!dated.length) return { points: [], mode: "week", undated };
  const times = dated.map(x => x.d.getTime());
  const minT = Math.min(...times), maxT = Math.max(...times);
  const mode = (maxT - minT) / 86400000 > 180 ? "month" : "week";
  const floor = mode === "month" ? startOfMonth : startOfWeek;
  const buckets = new Map();
  dated.forEach(({ d, neg }) => {
    const k = floor(d).getTime();
    const b = buckets.get(k) || { total: 0, neg: 0 };
    b.total++; if (neg) b.neg++;
    buckets.set(k, b);
  });
  const points = [];
  const last = floor(new Date(maxT));
  for (let c = floor(new Date(minT)); c <= last; mode === "month" ? c.setMonth(c.getMonth() + 1) : c.setDate(c.getDate() + 7)) {
    const b = buckets.get(c.getTime()) || { total: 0, neg: 0 };
    points.push({
      label: mode === "month"
        ? c.toLocaleDateString(undefined, { month: "short", year: "2-digit" })
        : c.toLocaleDateString(undefined, { day: "numeric", month: "short" }),
      total: b.total, neg: b.neg,
    });
  }
  return { points: points.slice(-26), mode, undated };
}

function TimeChart({ points }) {
  const W = 640, H = 230, L = 34, B = 34, T = 12, R = 14;
  const n = points.length;
  const top = Math.ceil(Math.max(4, ...points.map(p => p.total)) / 4) * 4;
  const x = i => n === 1 ? L + (W - L - R) / 2 : L + i * (W - L - R) / (n - 1);
  const y = v => H - B - (v / top) * (H - B - T);
  const path = k => points.map((p, i) => (i ? "L" : "M") + x(i).toFixed(1) + " " + y(p[k]).toFixed(1)).join(" ");
  const step = Math.max(1, Math.ceil(n / 7));
  const area = n ? path("neg") + ` L ${x(n - 1).toFixed(1)} ${y(0).toFixed(1)} L ${x(0).toFixed(1)} ${y(0).toFixed(1)} Z` : "";
  return <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Reviews received over time">
    <defs><linearGradient id="tcArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--crit)" stopOpacity=".20" /><stop offset="1" stopColor="var(--crit)" stopOpacity="0" /></linearGradient></defs>
    {[0, top / 2, top].map(t => <g key={t}>
      <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="var(--line)" />
      <text x={L - 8} y={y(t) + 4} textAnchor="end" fontSize="11.5" fill="var(--muted)">{t}</text>
    </g>)}
    <path className="tc-line" pathLength="1" d={path("total")} fill="none" stroke="var(--muted)" strokeWidth="2" strokeLinejoin="round" />
    {n > 1 && <path className="tc-area" d={area} fill="url(#tcArea)" />}
    <path className="tc-line" pathLength="1" d={path("neg")} fill="none" stroke="var(--crit)" strokeWidth="2.4" strokeLinejoin="round" />
    {points.map((p, i) => <g key={i}>
      <circle className="tc-dot" style={{ "--i": i }} cx={x(i)} cy={y(p.total)} r="3" fill="var(--surface)" stroke="var(--muted)" strokeWidth="1.8"><title>{`${p.label}: ${p.total} reviews`}</title></circle>
      <circle className="tc-dot" style={{ "--i": i }} cx={x(i)} cy={y(p.neg)} r="3.5" fill="var(--surface)" stroke="var(--crit)" strokeWidth="2"><title>{`${p.label}: ${p.neg} negative`}</title></circle>
      {i % step === 0 && <text x={x(i)} y={H - 10} textAnchor="middle" fontSize="11" fill="var(--muted)">{p.label}</text>}
    </g>)}
    {n > 0 && <circle className="tc-live" cx={x(n - 1)} cy={y(points[n - 1].neg)} r="3.5" fill="var(--crit)" />}
  </svg>;
}

function BarRow({ label, value, max, suffix, color, dim }) {
  return <div className="hb">
    <div className="t"><span>{label}</span><b>{value}{suffix || ""}</b></div>
    <div className="track"><div style={{ width: Math.max(2, (value / (max || 1)) * 100) + "%", opacity: dim ? .5 : 1, ...(color ? { background: color } : {}) }} /></div>
  </div>;
}

function DonutChart({ data }) {
  const total = data.reduce((a, c) => a + c.v, 0) || 1;
  const R = 62, SW = 26, C = 2 * Math.PI * R;
  let offset = 0;
  return <svg viewBox="0 0 160 160" width="180" height="180" role="img" aria-label="Complaint category breakdown">
    <g transform="translate(80,80) rotate(-90)">
      <circle r={R} fill="none" stroke="var(--surface-2)" strokeWidth={SW} />
      {data.map((d, di) => {
        const frac = d.v / total;
        const dash = frac * C;
        const seg = <circle key={d.k} className="dn-seg" style={{ "--i": di }} r={R} fill="none" stroke={CAT[d.k] || "var(--brand)"} strokeWidth={SW}
          strokeDasharray={`${dash} ${C - dash}`} strokeDashoffset={-offset} strokeLinecap="butt">
          <title>{`${d.k}: ${d.v} (${d.pct}%)`}</title>
        </circle>;
        offset += dash;
        return seg;
      })}
    </g>
    <text x="80" y="76" textAnchor="middle" fontSize="22" fontWeight="700" fill="var(--text)">{total}</text>
    <text x="80" y="94" textAnchor="middle" fontSize="11" fill="var(--muted)">negative</text>
  </svg>;
}

function Dashboard({ reviews, pipelineStats }) {
  const neg = reviews.filter(r => r.sentiment === "Negative");
  const total = Number(pipelineStats?.reviewsMonitored ?? reviews.length ?? 0);
  const analysisCases = Number(pipelineStats?.analysisCases ?? 0);
  const totalActionPlans = Number(pipelineStats?.actionPlans ?? 0);
  const severityValue = Number(pipelineStats?.averageSeverity ?? 0);
  const avg = severityValue > 0 ? severityValue.toFixed(1) : "—";

  // 1. Complaint categories (ranked)
  const categories = useMemo(() => {
    const m = {}; neg.forEach(r => m[r.category] = (m[r.category] || 0) + 1);
    return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ k, v, pct: Math.round(v / (neg.length || 1) * 100) }));
  }, [reviews]);

  // 2. Root-cause themes (Agent 2)
  const themes = useMemo(() => {
    const m = {};
    neg.forEach(r => { const t = rootTheme(r.rootCause); if (t) m[t] = (m[t] || 0) + 1; });
    return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ k, v }));
  }, [reviews]);

  // 3. Review frequency over time
  const series = useMemo(() => buildTimeSeries(reviews), [reviews]);
  const datedTotal = series.points.reduce((a, p) => a + p.total, 0);
  const perPeriod = series.points.length ? (datedTotal / series.points.length).toFixed(1) : "0";
  const peak = series.points.reduce((best, p) => p.total > (best?.total ?? -1) ? p : best, null);

  // 4. Heatmap: category x doctor
  const heat = useMemo(() => {
    const docCount = {}; neg.forEach(r => docCount[r.doctor] = (docCount[r.doctor] || 0) + 1);
    const doctors = Object.entries(docCount).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([d]) => d);
    const cats = categories.map(c => c.k);
    const cell = {}; let max = 0;
    neg.forEach(r => {
      if (!doctors.includes(r.doctor)) return;
      const key = r.category + "||" + r.doctor;
      cell[key] = (cell[key] || 0) + 1; max = Math.max(max, cell[key]);
    });
    return { doctors, cats, cell, max };
  }, [reviews, categories]);

  // 5. Decision snapshot (approved / rejected / pending / archived)
  const statusCounts = useMemo(() => {
    const m = { pending: 0, approved: 0, rejected: 0, archived: 0 };
    reviews.forEach(r => { m[r.status] = (m[r.status] || 0) + 1; });
    return m;
  }, [reviews]);
  const decided = statusCounts.approved + statusCounts.rejected;
  const resolvedPct = decided ? Math.round((statusCounts.approved / decided) * 100) : 0;
  const ringC = 2 * Math.PI * 23;

  // 6. Week/month-over-week trend on review volume
  const trendPct = useMemo(() => {
    const pts = series.points;
    if (pts.length < 2) return null;
    const last = pts[pts.length - 1].total, prev = pts[pts.length - 2].total;
    if (!prev) return null;
    return Math.round(((last - prev) / prev) * 100);
  }, [series]);

  // 7. Spotlight: the most urgent open case and a recent positive mention
  const spotlightUrgent = useMemo(() => [...reviews].filter(r => r.status === "pending" && r.severity >= 4).sort((a, b) => b.severity - a.severity)[0] || null, [reviews]);
  const spotlightPositive = useMemo(() => reviews.find(r => r.sentiment === "Positive" && r.text) || null, [reviews]);
  const snippet = (t, n = 140) => !t ? "" : (t.length > n ? t.slice(0, n) + "…" : t);

  const kpis = [
    ["Reviews monitored", total, "Count reported by API", "reviews"],
    ["Analysed reviews", analysisCases, "Reviews with a root-cause analysis", "invest"],
    ["Suggested actions", totalActionPlans, "Action plans ready for review", "action"],
    ["Average severity", avg, "Out of 5 · analyzed cases", "pulse"],
  ];
  const empty = <p className="muted" style={{ margin: 0 }}>No negative reviews yet. This chart fills in once reviews are analysed.</p>;

  return <>
    <PageHead title="Dashboard" sub="What patients are saying, and why." />
    <div className="panel kpis">
      {kpis.map(([l, v, d, ic]) => <div className="kpi" key={l}>
        <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
          <div className="l">{l}</div>
          <span className="prep-ico" style={{ width: 32, height: 32, borderRadius: 9, fontSize: 15 }}><Icon n={ic} size={15} /></span>
        </div>
        <div className="v"><KpiVal v={v} /></div>
        <div className="d">{d}{l === "Reviews monitored" && trendPct !== null && <span style={{ marginLeft: 8, fontWeight: 700, color: trendPct >= 0 ? "var(--ok)" : "var(--crit)" }}>{trendPct >= 0 ? "↑" : "↓"} {Math.abs(trendPct)}% this {series.mode}</span>}</div>
      </div>)}
    </div>

    <div className="cols" style={{ marginTop: 20 }}>
      <section className="panel" style={{ marginTop: 0 }}>
        <h2 className="ph2">Why patients are unhappy <small>Complaint categories</small></h2>
        {categories.length ? <div className="row" style={{ gap: 22, alignItems: "center", flexWrap: "wrap" }}>
          <DonutChart data={categories} />
          <div style={{ flex: "1 1 160px", minWidth: 160 }}>
            {categories.map(c => <div className="rowline" key={c.k}><CatDot c={c.k} /><b>{c.v} · {c.pct}%</b></div>)}
          </div>
        </div> : empty}
      </section>
      <section className="panel" style={{ marginTop: 0 }}>
        <h2 className="ph2">Root causes <small>Recurring themes in negative reviews</small></h2>
        {themes.length ? themes.map((t, i) => <BarRow key={t.k} label={t.k} value={t.v} max={themes[0].v} dim={i !== 0} />) : empty}
        <p className="small muted" style={{ marginTop: 10 }}>Root-cause text is grouped into themes by keyword.</p>
      </section>
    </div>

    <div className="cols" style={{ marginTop: 20 }}>
      <section className="panel" style={{ marginTop: 0 }}>
        <h2 className="ph2">Decision snapshot <small>Approved vs rejected replies</small></h2>
        {decided ? <div className="row" style={{ gap: 24, alignItems: "center", flexWrap: "wrap" }}>
          <div className="prep-ring" style={{ width: 76, height: 76 }} role="img" aria-label={`${resolvedPct}% of decided replies approved`}>
            <svg width="76" height="76" viewBox="0 0 56 56">
              <circle cx="28" cy="28" r="23" fill="none" stroke="var(--line)" strokeWidth="6" />
              <circle className="arc" cx="28" cy="28" r="23" fill="none" stroke="var(--ok)" strokeWidth="6" strokeLinecap="round" strokeDasharray={ringC} strokeDashoffset={ringC * (1 - resolvedPct / 100)} />
            </svg>
            <b>{resolvedPct}%</b>
          </div>
          <div style={{ flex: "1 1 180px", minWidth: 180, display: "grid", gap: 6 }}>
            <div className="rowline"><span className="muted">Approved</span><b style={{ color: "var(--ok)" }}>{statusCounts.approved}</b></div>
            <div className="rowline"><span className="muted">Rejected</span><b style={{ color: "var(--crit)" }}>{statusCounts.rejected}</b></div>
            <div className="rowline"><span className="muted">Awaiting approval</span><b>{statusCounts.pending}</b></div>
            <div className="rowline"><span className="muted">Archived</span><b>{statusCounts.archived}</b></div>
          </div>
        </div> : <p className="muted" style={{ margin: 0 }}>No decisions recorded yet. Approve or reject a reply to see your resolution rate here.</p>}
      </section>
      <section className="panel" style={{ marginTop: 0 }}>
        <h2 className="ph2">Spotlight</h2>
        <div style={{ display: "grid", gap: 12 }}>
          {spotlightUrgent ? <div style={{ padding: 12, borderRadius: 12, border: "1px solid var(--crit)", background: "color-mix(in srgb, var(--crit) 8%, transparent)" }}>
            <div className="row" style={{ justifyContent: "space-between", marginBottom: 6 }}><b style={{ color: "var(--crit)" }}>Needs attention</b><Sev v={spotlightUrgent.severity} /></div>
            <p className="small muted" style={{ margin: 0 }}>{spotlightUrgent.doctor} · {spotlightUrgent.clinic}</p>
            <p style={{ margin: "6px 0 0", fontSize: 14, lineHeight: 1.5 }}>"{snippet(spotlightUrgent.text)}"</p>
          </div> : <div style={{ padding: 12, borderRadius: 12, border: "1px solid var(--line)" }}><p className="muted" style={{ margin: 0 }}>Nothing urgent waiting on you right now.</p></div>}
          {spotlightPositive && <div style={{ padding: 12, borderRadius: 12, border: "1px solid var(--ok)", background: "color-mix(in srgb, var(--ok) 8%, transparent)" }}>
            <b style={{ color: "var(--ok)" }}>Recent praise</b>
            <p className="small muted" style={{ margin: "4px 0 0" }}>{spotlightPositive.doctor} · {spotlightPositive.clinic}</p>
            <p style={{ margin: "6px 0 0", fontSize: 14, lineHeight: 1.5 }}>"{snippet(spotlightPositive.text)}"</p>
          </div>}
        </div>
      </section>
    </div>

    <section className="panel" style={{ marginTop: 20 }}>
      <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
        <div>
          <h2 className="ph2" style={{ marginBottom: 3 }}>How often reviews come in</h2>
          <div className="small muted">Reviews per {series.mode} · negative reviews highlighted</div>
        </div>
        {series.points.length > 0 && <div className="small muted" style={{ textAlign: "right" }}>
          Avg <b>{perPeriod}</b> per {series.mode}{peak ? <> · Peak <b>{peak.total}</b> ({peak.label})</> : null}
        </div>}
      </div>
      {series.points.length ? <>
        <TimeChart points={series.points} />
        <div className="legend"><span><i style={{ background: "var(--muted)" }} />All reviews</span><span><i style={{ background: "var(--crit)" }} />Negative</span></div>
        {series.undated > 0 && <p className="small muted" style={{ marginTop: 8 }}>{series.undated} review{series.undated === 1 ? "" : "s"} without a usable date are not shown.</p>}
      </> : <p className="muted" style={{ margin: 0 }}>No review dates available yet. Dates appear once reviews carry a timestamp.</p>}
    </section>

    <section className="panel" style={{ marginTop: 20 }}>
      <h2 className="ph2">Pattern map <small>Complaint category × doctor</small></h2>
      {heat.cats.length && heat.doctors.length ? <div className="scroll-x">
        <table>
          <thead><tr><th></th>{heat.doctors.map(d => <th key={d} style={{ fontSize: 12, textAlign: "center" }}>{d.split(" ").slice(0, 2).join(" ")}</th>)}</tr></thead>
          <tbody>{heat.cats.map(c => <tr key={c}>
            <td style={{ whiteSpace: "nowrap" }}><CatDot c={c} /></td>
            {heat.doctors.map(d => {
              const v = heat.cell[c + "||" + d] || 0;
              const pct = v ? Math.round(18 + 70 * v / (heat.max || 1)) : 0;
              return <td key={d} title={`${c} · ${d}: ${v}`} style={{ textAlign: "center", fontWeight: 600, background: v ? `color-mix(in srgb, var(--crit) ${pct}%, var(--surface-2))` : "transparent" }}>{v || "·"}</td>;
            })}
          </tr>)}</tbody>
        </table>
      </div> : empty}
      <p className="small muted" style={{ marginTop: 10 }}>Darker cells mean more negative reviews. Shows the top 6 doctors.</p>
    </section>
  </>;
}

/* ------------------------------ reviews ------------------------------ */
function Reviews({ reviews, open, pipelineStats }) {
  const [q, setQ] = useState(""); const [route, setRoute] = useState("All"); const [cat, setCat] = useState("All");
  const list = reviews.filter(r => (route === "All" || r.route === route) && (cat === "All" || r.category === cat) && (r.text + r.doctor + r.clinic).toLowerCase().includes(q.toLowerCase()));
  return <>
    <PageHead title="Reviews" sub="Every review, as sorted by the triage agent." />
    <div className="toolbar">
      <div><label className="fl" htmlFor="q">Search</label><input id="q" className="f" placeholder="Doctor, clinic or words in the review" value={q} onChange={e => setQ(e.target.value)} /></div>
      <div><label className="fl" htmlFor="rt">Route</label><select id="rt" className="f" value={route} onChange={e => setRoute(e.target.value)}><option>All</option><option>Investigation</option><option>Archive</option></select></div>
      <div><label className="fl" htmlFor="ct">Category</label><select id="ct" className="f" value={cat} onChange={e => setCat(e.target.value)}><option>All</option>{Object.keys(CAT).map(c => <option key={c}>{c}</option>)}</select></div>
    </div>
    <div className="panel"><div className="scroll-x"><table>
      <thead><tr><th>Review</th><th>Category</th><th>Severity</th><th>Source</th><th>Status</th></tr></thead>
      <tbody>{list.map(r => <tr key={r.id}>
        <td><button className="link" onClick={() => open(r)}>{r.doctor}</button> <span className="small muted">{r.id}</span><div className="clip">{r.text}</div></td>
        <td><CatDot c={r.category} /></td><td><Sev v={r.severity} /></td>
        <td className="muted">{r.source}<div className="small">{r.date}</div></td><td><Status s={r.status} /></td></tr>)}
        {list.length === 0 && <tr><td colSpan="5" className="muted">No live reviews match these filters. Clear filters, or check Settings → API connection and confirm GET /api/reviews returns review rows.</td></tr>}
      </tbody></table></div></div>
  </>;
}

/* ---------------------------- investigation -------------------------- */
function Investigation({ review, reviews, setStatus, setResponse, go, toast }) {
  if (!review) return <div className="panel">No case is selected. Open Reviews and select a live review. If Reviews is empty, check the API connection and confirm triage results are saved and returned by GET /api/reviews.</div>;
  const same = reviews.filter(r => r.doctor === review.doctor);
  const sameCat = same.filter(r => r.category === review.category);
  const avg = same.length ? (same.reduce((a, r) => a + r.severity, 0) / same.length).toFixed(1) : "–";
  const archived = review.route === "Archive";
  const stage = i => archived ? (i === 0 ? "done" : "skip") : i < 3 ? "done" : review.status === "approved" ? "done" : review.status === "rejected" ? "stop" : "now";
  const steps = ["Triage", "Investigation", "Action plan", "Approval"];
  return <>
    <button className="crumb" onClick={() => go("reviews")}>← Reviews</button>
    <PageHead title={review.doctor} sub={`${review.specialty}, ${review.clinic}. Case ${review.id}.`}><Status s={review.status} /></PageHead>
    <ol className="pipe" aria-label="Case progress">{steps.map((s, i) => <li key={s} className={stage(i)}><span className="n">{stage(i) === "done" ? <Icon n="check" size={14} /> : i + 1}</span>{s}</li>)}</ol>

    <div className="detail">
      <div>
        <section className="panel">
          <h2 className="ph2">Patient feedback</h2>
          <p className="quote">"{review.text}"</p>
          <p className="small muted">{review.source}, {review.date}</p>
        </section>
        <section className="panel">
          <h2 className="ph2">Triage result</h2>
          <dl className="facts" style={{ margin: 0 }}>
            <div><dt>Sentiment</dt><dd>{review.sentiment}</dd></div>
            <div><dt>Severity</dt><dd><Sev v={review.severity} /></dd></div>
            <div><dt>Category</dt><dd><CatDot c={review.category} /></dd></div>
            <div><dt>Next step</dt><dd>{review.route}</dd></div>
          </dl>
        </section>
        <section className="panel">
          <h2 className="ph2">Root-cause analysis</h2>
          {review.summary && <>
            <div className="lab">Investigation summary</div>
            <p className="rootcause">{review.summary}</p>
          </>}
          <div className="lab">Likely root cause</div>
          <p className="rootcause">{review.rootCause}</p>
          <div className="lab">Evidence</div>
          <p className="muted">{review.evidence}</p>
        </section>
        <section className="panel">
          <h2 className="ph2">Reply and suggested actions</h2>
          <div className="field"><label className="fl" htmlFor="reply">Public reply (editable)</label>
            <textarea id="reply" className="f" value={review.response} onChange={e => setResponse(review.id, e.target.value)} /></div>
          <div className="lab">Generated action plans ({review.actionPlans?.length || 0})</div>
          <ul className="checks">
            {(review.actions || []).map((a, i) =>
              <li key={`${review.id}-action-${i}`}>
                <Icon n="check" size={16} /><span>{a}</span>
              </li>
            )}
          </ul>
          {(review.actionPlans || []).map((plan, i) =>
            <div key={plan._key || i} className="rowline">
              <span>{plan.title || plan.objective || "Action plan"}</span>
              <span className="small muted">{plan.timeline || plan.owner_role || ""}{plan.confidence != null ? ` · ${Math.round(Number(plan.confidence) * 100)}% plan support` : ""}</span>
            </div>
          )}
        </section>
      </div>
      <aside>
        <section className="panel">
          <h2 className="ph2">AI confidence estimates</h2>
          <p className="small muted">Estimates only; not validated accuracy probabilities.</p>
          {[{ label: "Triage consistency", value: review.triageConfidence }, { label: "Root-cause assessment", value: review.confidence }, { label: "Plan support", value: review.actionPlanConfidence }].map((item) => {
            const value = Math.max(0, Math.min(100, Math.round(Number(item.value || 0) * 100)));
            return <div key={item.label} style={{ marginTop: 14 }}>
              <div className="rowline" style={{ alignItems: "center", gap: 8 }}><span className="small">{item.label}</span><b>{Number(item.value || 0) > 0 ? `${value}%` : "Not available"}</b></div>
              <div className="track" style={{ margin: "7px 0 0" }}><div style={{ width: `${value}%` }} /></div>
            </div>;
          })}
          <p className="small muted" style={{ marginTop: 12 }}>Triage confidence reflects how well the review text and rating agree. Root-cause confidence is the model’s own estimate. Plan support combines that estimate with how complete the plan is.</p>
        </section>
        <section className="panel">
          <h2 className="ph2">Ownership</h2>
          <div className="lab">Department</div><div><b>{review.department}</b></div>
          <div className="lab">Responsible lead</div><div><b>{review.lead}</b></div>
        </section>
        <section className="panel">
          <h2 className="ph2">Pattern for {review.doctor.split(" ").slice(0, 2).join(" ")}</h2>
          <div className="rowline"><span>Reviews on file</span><b>{same.length}</b></div>
          <div className="rowline"><span>{review.category} reviews</span><b>{sameCat.length}</b></div>
          <div className="rowline"><span>Average severity</span><b>{avg}</b></div>
          <div className="rowline"><span>Negative reviews</span><b>{same.filter(r => r.sentiment === "Negative").length}</b></div>
        </section>
      </aside>
    </div>

    <div className="decision">
      <p>{archived ? "This review needs no action." : "Nothing is sent until you decide."}</p>
      <div className="row">
        <button className="btn danger" disabled={archived} onClick={() => { setStatus(review.id, "rejected"); toast("Rejected. The case is closed."); }}>Reject</button>
        <button className="btn pri" disabled={archived} onClick={() => { setStatus(review.id, "approved"); toast("Approved. The reply is ready to send."); }}>Approve reply</button>
      </div>
    </div>
  </>;
}

/* ------------------------ action + approvals ------------------------- */
function Action({ reviews, open, actionPlans = [], pipelineStats }) {
  /*
    Agent 3 Action Center
    ---------------------
    Show the same structure as the Agent 3 output seen in Investigation,
    but for EVERY saved action-plan row returned by the backend.

    Data source:
      /api/action-plans
    No demo action plans are generated here.
  */

  const normalizedDirectPlans = normalizeActionPlans(actionPlans);

  // Action center shows only what is available: empty fields, sections and plans are hidden.
  const listItems = (value) => {
    if (!value) return [];
    return Array.isArray(value)
      ? value.map(v => String(v ?? "").trim()).filter(v => v && v !== "—" && v !== "-")
      : String(value).split(/\n|•|\r/).map(s => s.replace(/^[-*]\s*/, "").trim()).filter(v => v && v !== "—" && v !== "-");
  };
  const hasText = (value) => listItems(value).length > 0;
  const planHasContent = (plan) => ["immediate_actions", "corrective_actions", "preventive_actions", "owner_role", "timeline", "success_metrics", "action", "public_reply"].some(k => hasText(plan[k]));


  const mappedPlans = reviews.flatMap(review =>
    (review.actionPlans || []).map((plan, index) => ({
      ...plan,
      _key: plan._key || `${review.id}-${index}`,
      reviewId: review.reviewId,
      reviewCase: review.id,
      doctor: review.doctor,
      specialty: review.specialty,
      clinic: review.clinic,
      category: review.category,
      reviewText: review.text,
      severity: review.severity,
      sentiment: review.sentiment,
      rootCause: review.rootCause,
      evidence: review.evidence,
      department: review.department,
      lead: review.lead,
      confidence: review.confidence,
      metrics: review.metrics,
    }))
  );

  const directPlans = normalizedDirectPlans.map((plan, index) => {
    const review = reviews.find(r => String(r.reviewId) === String(plan.review_id));

    return {
      ...plan,
      _key: plan._key || `${plan.review_id || "plan"}-${index}`,
      reviewId: plan.review_id,
      reviewCase: review?.id || `Case ${plan.review_id || index + 1}`,
      doctor: review?.doctor || firstValue(plan, ["doctor_name", "doctor"], "Patient case"),
      specialty: review?.specialty || firstValue(plan, ["specialty", "specialisation"], ""),
      clinic: review?.clinic || firstValue(plan, ["clinic", "hospital"], ""),
      category: review?.category || formatCategory(
        firstValue(plan, ["category", "negative_driver", "driver"], "Service Quality")
      ),
      reviewText: review?.text || "",
      severity: review?.severity || 1,
      sentiment: review?.sentiment || "Negative",
      rootCause: review?.rootCause || "",
      evidence: review?.evidence || "",
      department: review?.department || "",
      lead: review?.lead || "",
      confidence: review?.confidence || 0,
      metrics: review?.metrics || "",
    };
  });

  // Prefer the real backend rows. If the endpoint is temporarily unavailable,
  // use the action-plan rows already attached to the live reviews.
  // Never inject sample/presentation data into the live Action Center.
  // The page must reflect only rows returned by the API or plans attached to live reviews.
  const allPlans = (directPlans.length ? directPlans : mappedPlans).filter(planHasContent);
  const isDemo = false;

  // Group all Agent 3 outputs by review/case.
  const cases = [];
  const byReview = new Map();

  allPlans.forEach((plan, index) => {
    const key = String(plan.reviewId ?? plan.review_id ?? plan.reviewCase ?? `case-${index}`);

    if (!byReview.has(key)) {
      byReview.set(key, {
        key,
        reviewId: plan.reviewId,
        reviewCase: plan.reviewCase,
        doctor: plan.doctor,
        specialty: plan.specialty,
        clinic: plan.clinic,
        category: plan.category,
        severity: plan.severity,
        sentiment: plan.sentiment,
        reviewText: plan.reviewText,
        rootCause: plan.rootCause,
        evidence: plan.evidence,
        department: plan.department,
        lead: plan.lead,
        confidence: plan.confidence,
        metrics: plan.metrics,
        plans: [],
      });
    }

    byReview.get(key).plans.push(plan);
  });

  byReview.forEach(c => cases.push(c));

  const renderList = (value) => {
    if (!value) return <p className="muted">—</p>;

    const items = Array.isArray(value)
      ? value.map(String).filter(Boolean)
      : String(value)
        .split(/\n|•|\r/)
        .map(s => s.replace(/^[-*]\s*/, "").trim())
        .filter(Boolean);

    if (!items.length) return <p className="muted">—</p>;

    return (
      <ul style={{ margin: "8px 0 0 18px", padding: 0 }}>
        {items.map((item, i) => (
          <li key={i} style={{ marginBottom: 8, lineHeight: 1.45 }}>{item}</li>
        ))}
      </ul>
    );
  };

  const renderPlan = (plan, planIndex) => {
    const steps = [["Immediate actions", plan.immediate_actions], ["Corrective actions", plan.corrective_actions], ["Preventive actions", plan.preventive_actions]].filter(([, v]) => hasText(v));
    const facts = [["Owner", plan.owner_role, true], ["Timeline", plan.timeline, true], ["Success metrics", plan.success_metrics, false]].filter(([, v]) => hasText(v));
    const extra = [["Suggested action", plan.action], ["Public reply", plan.public_reply]].filter(([, v]) => hasText(v) && !steps.length);
    const pr = String(plan.priority || "").trim();
    return (
    <div
      key={plan._key || `${plan.reviewId}-${planIndex}`}
      className="panel"
      style={{ marginTop: 14 }}
    >
      <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <div className="lab">ACTION PLAN {planIndex + 1}</div>
          <h3 style={{ margin: "5px 0 0" }}>
            {plan.objective || plan.title || "Improvement action"}
          </h3>
        </div>

        {pr && <span className={
          pr.toLowerCase() === "high"
            ? "chip critical"
            : pr.toLowerCase() === "medium"
              ? "chip pending"
              : "chip approved"
        }>
          {pr.toUpperCase()}
        </span>}
      </div>

      {steps.length > 0 && <div className={steps.length === 1 ? "" : steps.length === 2 ? "grid2" : "grid3"} style={{ gap: 14, marginTop: 16 }}>
        {steps.map(([label, v]) => <div key={label}>
          <div className="lab">{label}</div>
          {renderList(v)}
        </div>)}
      </div>}

      {extra.map(([label, v]) => <div key={label} style={{ marginTop: 16 }}>
        <div className="lab">{label}</div>
        <p style={{ margin: "6px 0", lineHeight: 1.5, whiteSpace: "pre-wrap" }}>{listItems(v).join("\n")}</p>
      </div>)}

      {facts.length > 0 && <div className={facts.length === 1 ? "" : facts.length === 2 ? "grid2" : "grid3"} style={{ gap: 14, marginTop: 16 }}>
        {facts.map(([label, v, bold]) => <div className="panel" style={{ marginTop: 0 }} key={label}>
          <div className="lab">{label}</div>
          {bold ? <b>{v}</b> : renderList(v)}
        </div>)}
      </div>}
    </div>
    );
  };

  return <>
    <PageHead
      title="Action center"
      sub="Suggested actions for every analysed review."
    >
      {isDemo && <span className="chip pending">Presentation preview</span>}
    </PageHead>

    <div className="panel kpis">
      <div className="kpi">
        <div className="l">Analysis cases</div>
        <div className="v"><KpiVal v={pipelineStats?.analysisCases ?? cases.length} /></div>
        <div className="d">Reviews analysed</div>
      </div>

      <div className="kpi">
        <div className="l">Action plans</div>
        <div className="v"><KpiVal v={allPlans.length} /></div>
        <div className="d">Action plans generated</div>
      </div>

      <div className="kpi">
        <div className="l">Plans per case</div>
        <div className="v">
          <KpiVal v={cases.length ? (allPlans.length / cases.length).toFixed(1) : "0"} />
        </div>
        <div className="d">Average generated per review</div>
      </div>

      <div className="kpi">
        <div className="l">Status</div>
        <div className="v">{allPlans.length ? "Ready" : "Waiting"}</div>
        <div className="d">Suggested actions</div>
      </div>
    </div>

    {cases.length > 0 ? (
      <div style={{ marginTop: 20 }}>
        {cases.map((item, caseIndex) => (
          <section className="panel" key={item.key} style={{ marginBottom: 20 }}>
            <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
              <div>
                <div className="eyebrow">AGENT 3 · REPLY AND ACTION PLANS</div>
                <h2 className="ph2" style={{ margin: "6px 0" }}>
                  {item.doctor || "Patient case"}
                </h2>
                <div className="muted">
                  {item.reviewCase || `Case ${caseIndex + 1}`}
                  {item.specialty ? ` · ${item.specialty}` : ""}
                  {item.clinic ? ` · ${item.clinic}` : ""}
                </div>
              </div>

              <div style={{ textAlign: "right" }}>
                <Sev v={Number(item.severity) || 1} />
                <div style={{ marginTop: 7 }}>
                  <CatDot c={item.category || "Service Quality"} />
                </div>
              </div>
            </div>

            {item.reviewText && (
              <div className="panel" style={{ marginTop: 16 }}>
                <div className="lab">Patient review</div>
                <p className="muted" style={{ whiteSpace: "pre-wrap", lineHeight: 1.55, marginBottom: 0 }}>
                  {item.reviewText}
                </p>
              </div>
            )}

            {(() => {
              const why = [["Root cause", item.rootCause, false], ["Evidence", item.evidence, true]].filter(([, v]) => hasText(v));
              const conf = Number(item.confidence);
              const who = [["Department", item.department], ["Responsible lead", item.lead], ["Confidence", conf > 0 ? `${Math.round(conf * 100)}%` : ""]].filter(([, v]) => hasText(v));
              return <>
                {why.length > 0 && <div className={why.length === 2 ? "grid2" : ""} style={{ gap: 14, marginTop: 14 }}>
                  {why.map(([label, v, muted]) => <div className="panel" style={{ marginTop: 0 }} key={label}>
                    <div className="lab">{label}</div>
                    <p className={muted ? "muted" : ""} style={{ margin: "6px 0", lineHeight: 1.5, whiteSpace: "pre-wrap" }}>{v}</p>
                  </div>)}
                </div>}
                {who.length > 0 && <div className={who.length === 1 ? "" : who.length === 2 ? "grid2" : "grid3"} style={{ gap: 14, marginTop: 14 }}>
                  {who.map(([label, v]) => <div key={label}>
                    <div className="lab">{label}</div>
                    <b>{v}</b>
                  </div>)}
                </div>}
              </>;
            })()}

            <div style={{ marginTop: 20 }}>
              <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
                <h3 style={{ margin: 0 }}>Reply and suggested actions</h3>
                <span className="chip approved">
                  {item.plans.length} plan{item.plans.length === 1 ? "" : "s"}
                </span>
              </div>

              {item.plans.map(renderPlan)}
            </div>

            <div className="row" style={{ justifyContent: "flex-end", marginTop: 16 }}>
              <button
                className="btn"
                onClick={() => {
                  const review = reviews.find(
                    r => String(r.reviewId) === String(item.reviewId)
                  );
                  if (review) open(review);
                }}
              >
                Open investigation →
              </button>
            </div>
          </section>
        ))}
      </div>
    ) : (
      <div className="panel muted" style={{ marginTop: 20 }}>
        <b>Suggested actions are being prepared.</b>
        <div style={{ marginTop: 6 }}>
          Connect <b>/api/action-plans</b> to show saved action plans here.
        </div>
      </div>
    )}
  </>;
}

function Approval({ reviews, setStatus, onDelete, open, toast }) {
  const [tab, setTab] = useState("pending");
  const list = reviews.filter(r => r.status === tab);
  const cnt = s => reviews.filter(r => r.status === s).length;
  const tabs = [["pending", "Awaiting approval"], ["approved", "Approved"], ["rejected", "Rejected"]];
  return <>
    <PageHead title="Approvals" sub="Check what the agents drafted before it goes out." />
    <div className="tabs" role="tablist">{tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{l} ({cnt(k)})</button>)}</div>
    {list.length === 0 && <div className="panel muted">Nothing here yet.</div>}
    {list.map(r => <section key={r.id} className="panel">
      <div className="row" style={{ justifyContent: "space-between" }}><span><b>{r.doctor}</b> <span className="small muted">{r.id}</span></span><Sev v={r.severity} /></div>
      <div style={{ margin: "8px 0" }}><CatDot c={r.category} /></div>
      <p className="muted" style={{ marginBottom: 14 }}>{r.response}</p>
      <div className="row">
        {tab !== "approved" && <button className="btn pri" onClick={() => { setStatus(r.id, "approved"); toast("Approved " + r.id); }}>Approve</button>}
        {tab !== "rejected" && <button className="btn danger" onClick={() => { setStatus(r.id, "rejected"); toast("Rejected " + r.id); }}>Reject</button>}
        {tab === "rejected" && <button className="btn danger" onClick={() => onDelete(r)}>Delete permanently</button>}
        <button className="btn" onClick={() => open(r)}>Edit reply</button>
      </div></section>)}
  </>;
}

/* ------------------------------ reports ------------------------------ */
function Reports({ reviews }) {
  const by = key => { const m = {}; reviews.forEach(r => { (m[r[key]] ||= []).push(r.severity); }); return Object.entries(m).map(([k, a]) => ({ k, n: a.length, avg: a.reduce((x, y) => x + y, 0) / a.length })).sort((a, b) => b.avg - a.avg); };
  const Block = ({ title, rows }) => <section className="panel" style={{ marginTop: 0 }}><h2 className="ph2">{title}</h2>
    {rows.map(r => <div className="hb" key={r.k}><div className="t"><span>{r.k} <span className="small muted">({r.n})</span></span><b>{r.avg.toFixed(1)}</b></div><div className="track"><div style={{ width: r.avg / 5 * 100 + "%" }} /></div></div>)}</section>;
  return <>
    <PageHead title="Reports" sub="Average severity out of 5, with the number of reviews in brackets." />
    <div className="grid2"><Block title="By doctor" rows={by("doctor")} /><Block title="By clinic" rows={by("clinic")} /><Block title="By department" rows={by("department")} /><Block title="By source" rows={by("source")} /></div>
  </>;
}

/* ------------------------------ settings ----------------------------- */
function Switch({ on, onChange, label, disabled }) { return <button role="switch" aria-checked={on} aria-label={label} disabled={disabled} className="sw" onClick={() => onChange(!on)} />; }
function Settings({ settings, setSettings, toast }) {
  const [draft, setDraft] = useState(settings);
  const set = (k, v) => setDraft(d => ({ ...d, [k]: v }));

  useEffect(() => {
    applyTheme(draft.theme);
    if (draft.theme !== "system" || !window.matchMedia) return;
    const media = window.matchMedia("(prefers-color-scheme: light)");
    const onChange = () => applyTheme("system");
    media.addEventListener?.("change", onChange);
    return () => media.removeEventListener?.("change", onChange);
  }, [draft.theme]);
  const src = (k, v) => setDraft(d => ({ ...d, sources: { ...d.sources, [k]: v } }));
  return <>
    <PageHead title="Settings" sub="Choose what AegisCare watches and how it behaves." />
    <div className="panel">
      <div className="setrow"><div><h3>Organisation</h3><p>Shown on reports and in alert emails.</p></div>
        <div><div className="field"><label className="fl" htmlFor="org">Organisation name</label><input id="org" className="f" value={draft.org} onChange={e => set("org", e.target.value)} /></div>
          <div className="field"><label className="fl" htmlFor="em">Alert email</label><input id="em" type="email" className="f" placeholder="you@your-domain.com" value={draft.email} onChange={e => set("email", e.target.value)} /></div>
</div></div>
      <div className="setrow"><div><h3>Review sources</h3><p>Reviews are collected from the sources you turn on.</p></div>
        <div>{Object.keys(draft.sources).map(k => <div className="tog" key={k}><span>{k}</span><Switch on={draft.sources[k]} onChange={v => src(k, v)} label={k} /></div>)}</div></div>
      <div className="setrow"><div><h3>Agents</h3><p>Control when a review is escalated and how replies are drafted.</p></div>
        <div><div className="field"><label className="fl" htmlFor="sev">Investigate reviews at severity {draft.threshold} or higher</label>
          <input id="sev" type="range" min="1" max="5" value={draft.threshold} onChange={e => set("threshold", +e.target.value)} style={{ width: "100%", accentColor: "var(--brand)" }} /></div>
          <div className="tog"><span>Draft replies automatically<small>The action agent writes a reply for each case.</small></span><Switch on={draft.autoDraft} onChange={v => set("autoDraft", v)} label="Draft replies automatically" /></div>
          <div className="tog"><span>Require human approval<small>Always on for patient-facing replies.</small></span><Switch on={true} disabled onChange={() => { }} label="Require human approval" /></div></div></div>
      <div className="setrow"><div><h3>Notifications</h3><p>Choose which emails you receive.</p></div>
        <div><div className="tog"><span>Alert me to severity 4 and 5 cases</span><Switch on={draft.notifyHigh} onChange={v => set("notifyHigh", v)} label="Severity alerts" /></div>
          <div className="tog"><span>Send a weekly summary</span><Switch on={draft.weekly} onChange={v => set("weekly", v)} label="Weekly summary" /></div></div></div>
      <div className="setrow"><div><h3>API connection</h3><p>The backend that runs the three agents.</p></div>
        <div className="field"><label className="fl" htmlFor="api">API base URL</label><input id="api" className="f" value={draft.api} onChange={e => set("api", e.target.value)} /></div></div>
    </div>
    <div className="row" style={{ marginTop: 20 }}>
      <button className="btn pri" onClick={() => { setSettings(draft); toast("Settings saved"); }}>Save settings</button>
      <button className="btn" onClick={() => setDraft(settings)}>Discard changes</button>
    </div>
  </>;
}

/* -------------------------------- about ------------------------------- */
function About({ go }) {
  return <>
    <PageHead title="About AegisCare AI" sub="Turning patient voices into clearer insights and better care." />
    <section className="panel" style={{ padding: "clamp(24px,4vw,48px)", marginBottom: 18, background: "radial-gradient(circle at 90% 10%, rgba(206,127,32,.15), transparent 34%),var(--surface)" }}>
      <span className="hero-eyebrow">OUR PURPOSE</span>
      <h2 style={{ fontSize: "clamp(28px,4vw,44px)", lineHeight: 1.15, maxWidth: 820, margin: "14px 0" }}>Better care begins with listening.</h2>
      <p className="muted" style={{ fontSize: 17, lineHeight: 1.8, maxWidth: 850 }}>AegisCare AI is a patient-experience intelligence platform designed to help healthcare teams make sense of hospital reviews. It organizes patient feedback into clear signals, highlights issues that may need attention, and helps teams plan practical service improvements.</p>
      <div className="row" style={{ marginTop: 24, flexWrap: "wrap" }}>
        <button className="btn pri" onClick={() => go("dashboard")}>Explore the dashboard <span aria-hidden="true">↗</span></button>
        <button className="btn" onClick={() => go("try")}>Try the workflow <span aria-hidden="true">→</span></button>
      </div>
    </section>
    <div className="cols" style={{ alignItems: "stretch" }}>
      <section className="panel">
        <span className="hero-eyebrow">OUR MISSION</span>
        <h2 className="ph2" style={{ marginTop: 12 }}>Make patient feedback actionable</h2>
        <p className="muted" style={{ lineHeight: 1.8 }}>Patient reviews can reveal recurring concerns about communication, waiting times, facilities, billing, and the overall care experience. AegisCare helps teams move beyond reading reviews one by one toward structured review, investigation, and follow-through.</p>
      </section>
      <section className="panel">
        <span className="hero-eyebrow">OUR APPROACH</span>
        <h2 className="ph2" style={{ marginTop: 12 }}>From feedback to follow-through</h2>
        <p className="muted" style={{ lineHeight: 1.8 }}>The platform supports a workflow that triages reviews, investigates underlying causes, and proposes corrective and preventive actions for teams to review. AI-generated insights are intended to support human decision-making, not replace clinical judgment.</p>
      </section>
    </div>
    <section className="panel" style={{ marginTop: 18 }}>
      <span className="hero-eyebrow">THE AEGISCARE WORKFLOW</span>
      <div className="cols" style={{ marginTop: 18, alignItems: "stretch" }}>
        <div><div className="feature-icon" style={{ marginBottom: 12 }}>01</div><h3>Intake &amp; triage</h3><p className="muted" style={{ lineHeight: 1.7 }}>Identify sentiment, severity, complaint category, and the appropriate route for each review.</p></div>
        <div><div className="feature-icon" style={{ marginBottom: 12 }}>02</div><h3>Investigation</h3><p className="muted" style={{ lineHeight: 1.7 }}>Examine evidence and contextual factors to identify possible root causes and accountable teams.</p></div>
        <div><div className="feature-icon" style={{ marginBottom: 12 }}>03</div><h3>Action planning</h3><p className="muted" style={{ lineHeight: 1.7 }}>Turn findings into proposed immediate, corrective, and preventive actions with ownership and measures of success.</p></div>
      </div>
    </section>
  </>;
}

/* ------------------------------ contact ------------------------------ */
const CONTACT_EMAIL = "dhanyashreemv27@gmail.com";
const CONTACT_TOPICS = ["Product demo", "Pricing", "Technical support", "Appointments", "Account or sign-in", "Feedback", "Other"];
function Contact({ apiBaseUrl = API.baseUrl, auth }) {
  const base = String(apiBaseUrl || API.baseUrl).trim().replace(/\/+$/, "");
  const [f, setF] = useState(() => ({ name: auth?.name || "", email: auth?.email || "", topic: auth?.role === "patient" ? "Appointments" : "Product demo", msg: "" }));
  const [state, setState] = useState({ status: "idle", text: "" }); // idle | sending | sent | saved | error
  useEffect(() => { setF(x => ({ ...x, name: x.name || auth?.name || "", email: x.email || auth?.email || "" })); }, [auth?.name, auth?.email]);
  const ok = f.name.trim() && /\S+@\S+\.\S+/.test(f.email) && f.msg.trim();
  const mailto = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`[AegisCare] ${f.topic}: message from ${f.name}`)}&body=${encodeURIComponent(`${f.msg}\n\n${f.name}\n${f.email}`)}`;
  const send = async () => {
    if (!ok) return;
    setState({ status: "sending", text: "" });
    try {
      const res = await fetch(`${base}/contact`, { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: f.name, email: f.email, topic: f.topic, message: f.msg }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : `Could not send your message (${res.status}).`);
      setState({ status: data.emailed ? "sent" : "saved", text: data.message || "" });
    } catch (e) {
      setState({ status: "error", text: e.message || "Could not send your message." });
    }
  };
  const reset = () => { setF(x => ({ ...x, msg: "" })); setState({ status: "idle", text: "" }); };
  return <>
    <PageHead title="Contact us" sub="Questions, a demo, an appointment issue or a problem with a review? Write to us and we'll reply by email." />
    <div className="cols">
      <section className="panel">
        {state.status === "sent" ? <div role="status">
          <p className="n">MESSAGE SENT</p><h2 className="ph2">Thank you, {f.name.split(" ")[0] || "there"}</h2>
          <p className="muted" style={{ margin: "8px 0 16px", lineHeight: 1.6 }}>Your message reached our team at {CONTACT_EMAIL}. We'll reply to <b>{f.email}</b>.</p>
          <button className="btn" onClick={reset}>Write another message</button>
        </div> : state.status === "saved" ? <div role="status">
          <p className="n">MESSAGE SAVED</p><h2 className="ph2">We have your message</h2>
          <p className="muted" style={{ margin: "8px 0 16px", lineHeight: 1.6 }}>{state.text} To make sure it reaches us right away, you can also send it from your own email app.</p>
          <div className="row"><a className="btn pri" href={mailto}>Send with my email app</a><button className="btn" onClick={reset}>Write another message</button></div>
        </div> : <>
          <p className="n">SEND A MESSAGE</p>
          <div className="field"><label className="fl" htmlFor="ct-name">Name</label><input id="ct-name" className="f" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} autoComplete="name" /></div>
          <div className="field"><label className="fl" htmlFor="ct-email">Email</label><input id="ct-email" type="email" className="f" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} autoComplete="email" /></div>
          <div className="field"><label className="fl" htmlFor="ct-topic">Topic</label><select id="ct-topic" className="f" value={f.topic} onChange={e => setF({ ...f, topic: e.target.value })}>{CONTACT_TOPICS.map(t => <option key={t}>{t}</option>)}</select></div>
          <div className="field"><label className="fl" htmlFor="ct-msg">Message</label><textarea id="ct-msg" className="f" rows="6" maxLength={5000} value={f.msg} onChange={e => setF({ ...f, msg: e.target.value })} placeholder="How can we help?" /></div>
          {state.status === "error" && <p role="alert" style={{ color: "var(--crit)", margin: "0 0 12px" }}>{state.text} You can also <a href={mailto}>email us directly</a>.</p>}
          <button className="btn pri" disabled={!ok || state.status === "sending"} onClick={send}>{state.status === "sending" ? "Sending…" : "Send message"}</button>
        </>}
      </section>
      <section className="panel">
        <p className="n">DETAILS</p><h2 className="ph2">Reach the AegisCare team</h2>
        <div className="rowline"><span className="muted">Email</span><b style={{ textAlign: "right" }}><a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></b></div>
        <div className="rowline"><span className="muted">Reply time</span><b style={{ textAlign: "right" }}>Usually within 2 working days</b></div>
        <div className="rowline"><span className="muted">For</span><b style={{ textAlign: "right" }}>Patients, doctors and hospitals</b></div>
        <p className="small muted" style={{ marginTop: 14, lineHeight: 1.6 }}>Please don't include medical reports or your ABHA number in messages. For a medical emergency, call 112.</p>
      </section>
    </div>
  </>;
}

/* --------------------------- accounts & roles --------------------------- */
const ROLE_LABEL = { patient: "Patient", doctor: "Doctor", organization: "Organization" };
const ROLE_OPTIONS = [
  { key: "patient", title: "Patient", desc: "I want to understand hospital and doctor reviews before choosing care." },
  { key: "doctor", title: "Doctor", desc: "I want to see what patients say about me and my clinic." },
  { key: "organization", title: "Organization", desc: "I represent a hospital, clinic or health group and manage patient feedback." },
];
const ORG_TYPES = ["Hospital", "Clinic", "Hospital group / chain", "Diagnostic centre", "Other"];
const EMPTY_AUTH = { signedIn: false, email: "", name: "", picture: "", businessConnected: false, onboarded: false, role: "", profile: {}, isAdmin: false, hasAbha: false, hasHpr: false };

function mapAuth(data) {
  const user = data?.user || {};
  return {
    signedIn: !!data?.signed_in,
    email: data?.email || user.email || "",
    name: user.name || data?.name || "",
    picture: user.picture || data?.picture || "",
    businessConnected: !!(data?.business_profile_connected || user.business_profile_connected),
    onboarded: !!data?.onboarded,
    role: data?.role || "",
    profile: data?.profile || {},
    isAdmin: !!data?.is_admin,
    hasAbha: !!data?.has_abha,
    hasHpr: !!data?.has_hpr,
  };
}

// Accounts that keep seeing the original, full review-management console
// (Dashboard/Reviews/Investigation/Action center/Reports/Approvals with all
// existing data) instead of the newer, simplified Organization landing page.
const FULL_ACCESS_EMAILS = ["dhanyashreemv63@gmail.com"];
function hasFullAccess(auth) {
  return !!auth?.signedIn && FULL_ACCESS_EMAILS.includes(String(auth.email || "").trim().toLowerCase());
}

function Onboarding({ apiBaseUrl = API.baseUrl, auth, go, onSaved }) {
  const p = auth?.profile || {};
  const editing = !!auth?.onboarded;
  const [role, setRole] = useState(p.role || "");
  const [form, setForm] = useState({ org_name: p.org_name || "", org_type: p.org_type || "", designation: p.designation || "", specialty: p.specialty || "", city: p.city || "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const base = String(apiBaseUrl || API.baseUrl).trim().replace(/\/+$/, "");
  // ABHA (patients) and HPR ID (doctors) are optional and saved in their own tables after the profile.
  const [abhaNumber, setAbhaNumber] = useState("");
  const [abhaAddress, setAbhaAddress] = useState("");
  const [skipAbha, setSkipAbha] = useState(false);
  const [hprId, setHprId] = useState("");
  const askAbha = role === "patient" && !auth?.hasAbha;
  const askHpr = role === "doctor" && !auth?.hasHpr;
  const abhaEntered = askAbha && !skipAbha && !!(abhaNumber.trim() || abhaAddress.trim());

  const submit = async () => {
    setErr("");
    if (!role) { setErr("Choose who you are to continue."); return; }
    if (abhaEntered) { const v = abhaInputError(abhaNumber, abhaAddress); if (v) { setErr(v); return; } }
    if (askHpr && hprId.trim()) { const v = hprInputError(hprId); if (v) { setErr(v); return; } }
    if (role === "doctor" && !form.specialty.trim()) { setErr("Enter your specialty."); return; }
    if (role === "doctor" && !form.org_name.trim()) { setErr("Enter the hospital or clinic you practise at."); return; }
    if (role === "organization" && !form.org_name.trim()) { setErr("Enter your organization's name."); return; }
    const payload = role === "patient" ? { role, city: form.city, specialty: auth?.role === "patient" ? (p.specialty || "") : "" }
      : role === "doctor" ? { role, specialty: form.specialty, org_name: form.org_name, city: form.city }
        : { role, org_name: form.org_name, org_type: form.org_type, designation: form.designation, city: form.city };
    setBusy(true);
    try {
      const res = await apiFetch(`${base}/profile`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : `Could not save your profile (${res.status}).`);
      // The profile save is an upsert, so if the ID below fails the person can fix it and press Continue again.
      if (abhaEntered) {
        await readJsonOrThrow(await apiFetch(`${base}/patient/abha`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ abha_number: abhaNumber, abha_address: abhaAddress, share_with_doctors: true }) }), "Your profile was saved, but the ABHA could not be saved");
        data.has_abha = true;
      }
      if (askHpr && hprId.trim()) {
        await readJsonOrThrow(await apiFetch(`${base}/doctor/hpr`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ hpr_id: hprId }) }), "Your profile was saved, but the HPR ID could not be saved");
        data.has_hpr = true;
      }
      onSaved(data);
    } catch (e) { setErr(e.message || "Could not save your profile."); }
    finally { setBusy(false); }
  };

  const field = (id, label, key, placeholder) => <div className="field" style={{ textAlign: "left" }}>
    <label className="fl" htmlFor={id}>{label}</label>
    <input id={id} className="f" value={form[key]} onChange={e => set(key, e.target.value)} placeholder={placeholder} style={{ width: "100%", boxSizing: "border-box" }} />
  </div>;

  return <section className="panel" style={{ maxWidth: 640, margin: "40px auto", padding: 32 }}>
    <p className="n" style={{ letterSpacing: ".12em", textAlign: "center" }}>{editing ? "YOUR PROFILE" : "ONE LAST STEP"}</p>
    <h1 style={{ fontSize: 30, margin: "10px 0", textAlign: "center" }}>{editing ? "Edit your profile" : `Welcome${auth?.name ? ", " + auth.name.split(" ")[0] : ""}. Who are you?`}</h1>
    <p className="muted" style={{ lineHeight: 1.7, textAlign: "center", marginBottom: 22 }}>We use this to set up a dashboard that fits you. Everything you analyse stays in your own account.</p>

    <div style={{ display: "grid", gap: 12, marginBottom: 22 }} role="radiogroup" aria-label="I am a">
      {ROLE_OPTIONS.map(o => <button key={o.key} type="button" className="pfx-role" role="radio" aria-checked={role === o.key} onClick={() => setRole(o.key)}
        style={{
          textAlign: "left", padding: "14px 16px", borderRadius: 12, cursor: "pointer", color: "var(--text)", background: "var(--surface)",
          border: role === o.key ? "2px solid var(--brand)" : "1px solid var(--line)"
        }}>
        <div style={{ fontWeight: 600, fontSize: 16 }}>{o.title}</div>
        <div className="small muted" style={{ marginTop: 3 }}>{o.desc}</div>
      </button>)}
    </div>

    {role && <div style={{ display: "grid", gap: 14 }}>
      {role === "doctor" && <>
        {field("ob-specialty", "Specialty", "specialty", "e.g. Cardiology")}
        {field("ob-clinic", "Hospital / clinic you practise at", "org_name", "e.g. Apollo Clinic")}
        {askHpr ? <div className="field" style={{ textAlign: "left" }}>
          <label className="fl" htmlFor="ob-hpr">HPR ID (optional)</label>
          <input id="ob-hpr" className="f" autoComplete="off" value={hprId} onChange={e => setHprId(e.target.value)} placeholder="14 digits or dr.name@hpr" style={{ width: "100%", boxSizing: "border-box" }} />
          <div className="small muted" style={{ marginTop: 4 }}>Your Healthcare Professionals Registry ID. Self-declared until ABDM verification is added.</div>
        </div> : <p className="small muted" style={{ margin: 0, textAlign: "left" }}>Your HPR ID is saved. Manage it from My patients.</p>}
      </>}
      {role === "patient" && (askAbha
        ? <div style={{ display: "grid", gap: 10, padding: 14, borderRadius: 12, border: "1px solid var(--line)", textAlign: "left" }}>
          <div><b>ABHA health ID</b> <span className="small muted">(optional)</span>
            <div className="small muted" style={{ marginTop: 4 }}>Your 14-digit Ayushman Bharat Health Account number. Don't have one? <a href={ABHA_CREATE_URL} target="_blank" rel="noopener noreferrer">Create it free at abha.abdm.gov.in ↗</a></div>
          </div>
          {skipAbha
            ? <div className="small muted">Skipped. You can add it any time from Prep & Perk. <button type="button" className="btn" style={{ marginLeft: 6, padding: "4px 10px" }} onClick={() => setSkipAbha(false)}>Add it now</button></div>
            : <>
              <AbhaFields idPrefix="ob-abha" number={abhaNumber} address={abhaAddress} onNumber={setAbhaNumber} onAddress={setAbhaAddress} />
              <div><button type="button" className="btn" style={{ padding: "4px 10px" }} onClick={() => { setSkipAbha(true); setAbhaNumber(""); setAbhaAddress(""); }}>Skip for now</button></div>
            </>}
        </div>
        : <p className="small muted" style={{ margin: 0, textAlign: "left" }}>Your ABHA is saved. Manage it from Prep & Perk.</p>)}
      {role === "organization" && <>
        {field("ob-org", "Organization name", "org_name", "e.g. City Care Hospitals")}
        <div className="field" style={{ textAlign: "left" }}>
          <label className="fl" htmlFor="ob-orgtype">Organization type</label>
          <select id="ob-orgtype" className="f" value={form.org_type} onChange={e => set("org_type", e.target.value)} style={{ width: "100%", boxSizing: "border-box" }}>
            <option value="">Select type (optional)</option>
            {ORG_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        {field("ob-designation", "Your role in the organization", "designation", "e.g. Head of Patient Experience")}
      </>}
      {field("ob-city", "City (optional)", "city", "e.g. New Delhi")}
    </div>}

    {err && <p role="alert" style={{ color: "var(--crit)", margin: "16px 0 0" }}>{err}</p>}
    <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 24 }}>
      {editing && <button className="btn" onClick={() => go("dashboard")} disabled={busy}>Cancel</button>}
      <button className="btn pri" onClick={submit} disabled={busy} style={{ minWidth: 180 }}>{busy ? "Saving…" : editing ? "Save changes" : "Continue to dashboard →"}</button>
    </div>
  </section>;
}

/* =====================================================================
   ABHA (patients) and HPR ID (doctors).
   Format checks only: IDs are "Self-declared" until ABDM verification
   is integrated (phase 2). The backend repeats every check.
   ===================================================================== */
const ABHA_CREATE_URL = "https://abha.abdm.gov.in/abha/v3/register";
const ABHA_ADDRESS_PATTERN = /^[a-z0-9][a-z0-9._]{6,16}[a-z0-9]@(abdm|sbx)$/;
const HPR_ADDRESS_PATTERN = /^[a-z0-9][a-z0-9._]{2,30}[a-z0-9]@hpr$/;
// Shows typed digits as XX-XXXX-XXXX-XXXX while the person types.
function formatAbhaDigits(value) {
  const d = String(value || "").replace(/\D/g, "").slice(0, 14);
  return [d.slice(0, 2), d.slice(2, 6), d.slice(6, 10), d.slice(10, 14)].filter(Boolean).join("-");
}
function abhaInputError(number, address) {
  const digits = String(number || "").replace(/\D/g, "");
  const addr = String(address || "").trim().toLowerCase();
  if (!digits && !addr) return "Enter your 14-digit ABHA number or your ABHA address.";
  if (digits && digits.length !== 14) return "ABHA number must be 14 digits, e.g. 91-1234-5678-9012.";
  if (addr && !ABHA_ADDRESS_PATTERN.test(addr)) return "ABHA address must look like yourname@abdm (8-18 letters, numbers, '.' or '_').";
  return "";
}
function hprInputError(value) {
  const raw = String(value || "").trim().toLowerCase();
  if (!raw) return "";
  if (/^[\d\s-]+$/.test(raw)) return raw.replace(/\D/g, "").length === 14 ? "" : "HPR ID must be 14 digits.";
  return HPR_ADDRESS_PATTERN.test(raw) ? "" : "HPR ID must be 14 digits or an HPR address like dr.name@hpr.";
}
async function readJsonOrThrow(res, fallback) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : `${fallback} (${res.status}).`);
  return data;
}
const IdBadge = ({ verified }) => <span className="chip" title={verified ? "Checked with ABDM" : "Entered by the account holder. Not yet checked with ABDM."}
  style={{ marginLeft: 8, fontSize: 11 }}>{verified ? "Verified" : "Self-declared"}</span>;

/* Fields shared by Onboarding and the ABHA card. */
function AbhaFields({ idPrefix, number, address, onNumber, onAddress }) {
  return <>
    <div className="field" style={{ textAlign: "left" }}>
      <label className="fl" htmlFor={idPrefix + "-num"}>ABHA number</label>
      <input id={idPrefix + "-num"} className="f" inputMode="numeric" autoComplete="off" value={number}
        onChange={e => onNumber(formatAbhaDigits(e.target.value))} placeholder="XX-XXXX-XXXX-XXXX" style={{ width: "100%", boxSizing: "border-box" }} />
    </div>
    <div className="field" style={{ textAlign: "left" }}>
      <label className="fl" htmlFor={idPrefix + "-addr"}>ABHA address (optional)</label>
      <input id={idPrefix + "-addr"} className="f" autoComplete="off" autoCapitalize="none" value={address}
        onChange={e => onAddress(e.target.value.trim().toLowerCase())} placeholder="yourname@abdm" style={{ width: "100%", boxSizing: "border-box" }} />
    </div>
  </>;
}

/* Step 5: ABHA card on the patient dashboard (Prep & Perk, next to the care profile). */
function AbhaCard({ apiBaseUrl = API.baseUrl, onAbhaChange }) {
  const base = String(apiBaseUrl || API.baseUrl).trim().replace(/\/+$/, "");
  const [abha, setAbha] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [revealed, setRevealed] = useState(null);
  const [number, setNumber] = useState("");
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");

  const load = async () => {
    try { const d = await readJsonOrThrow(await apiFetch(`${base}/patient/abha`), "Could not load your ABHA"); setAbha(d.abha); }
    catch (e) { setErr(e.message); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [base]);

  const startEdit = async () => {
    setErr(""); setNote("");
    try {
      const d = await readJsonOrThrow(await apiFetch(`${base}/patient/abha?reveal=true`), "Could not load your ABHA");
      setNumber(d.abha?.abha_number || ""); setAddress(d.abha?.abha_address || "");
    } catch (_) { setNumber(""); setAddress(""); }
    setEditing(true);
  };
  const save = async () => {
    const v = abhaInputError(number, address);
    if (v) { setErr(v); return; }
    setErr(""); setBusy(true);
    try {
      const d = await readJsonOrThrow(await apiFetch(`${base}/patient/abha`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ abha_number: number, abha_address: address, share_with_doctors: !!abha?.share_with_doctors })
      }), "Could not save your ABHA");
      setAbha(d.abha); setEditing(false); setRevealed(null); setNote("ABHA saved.");
      if (onAbhaChange) onAbhaChange(true);
    } catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  };
  const remove = async () => {
    if (!window.confirm("Remove your ABHA from AegisCare? Doctors you shared it with will no longer see it.")) return;
    setBusy(true); setErr("");
    try {
      await readJsonOrThrow(await apiFetch(`${base}/patient/abha`, { method: "DELETE" }), "Could not remove your ABHA");
      setAbha(null); setRevealed(null); setNote("ABHA removed.");
      if (onAbhaChange) onAbhaChange(false);
    } catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  };
  const toggleShare = async (on) => {
    setErr("");
    try {
      const d = await readJsonOrThrow(await apiFetch(`${base}/patient/abha/sharing`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ share_with_doctors: on })
      }), "Could not update sharing");
      setAbha(d.abha);
    } catch (e) { setErr(e.message); }
  };
  const toggleReveal = async () => {
    if (revealed) { setRevealed(null); return; }
    try { const d = await readJsonOrThrow(await apiFetch(`${base}/patient/abha?reveal=true`), "Could not load your ABHA"); setRevealed(d.abha); }
    catch (e) { setErr(e.message); }
  };

  const shown = revealed || abha;
  return <section className="panel" style={{ marginBottom: 20 }} aria-label="Your ABHA health ID">
    <p className="n">YOUR HEALTH ID</p>
    <h2 className="ph2" style={{ margin: "4px 0 6px" }}>ABHA (Ayushman Bharat Health Account){abha && <IdBadge verified={abha.verified} />}</h2>
    {loading ? <p className="muted small">Loading…</p>
      : editing || !abha ? <>
        <p className="muted small" style={{ margin: "0 0 14px" }}>
          {abha ? "Update your ABHA details." : "Add your ABHA so doctors you choose can find your health records."}{" "}
          Don't have one? <a href={ABHA_CREATE_URL} target="_blank" rel="noopener noreferrer">Create it free at abha.abdm.gov.in ↗</a>
        </p>
        <AbhaFields idPrefix="abha-card" number={number} address={address} onNumber={setNumber} onAddress={setAddress} />
        <div className="row" style={{ marginTop: 6 }}>
          <button className="btn pri" onClick={save} disabled={busy}>{busy ? "Saving…" : "Save ABHA"}</button>
          {editing && <button className="btn" onClick={() => { setEditing(false); setErr(""); }} disabled={busy}>Cancel</button>}
        </div>
      </> : <>
        <div style={{ display: "grid", gap: 6, margin: "8px 0 14px" }}>
          {abha.has_number && <div><span className="small muted">ABHA number </span><b style={{ fontFamily: "ui-monospace, monospace", letterSpacing: ".04em" }}>{shown.abha_number || abha.abha_number_masked}</b></div>}
          {abha.has_address && <div><span className="small muted">ABHA address </span><b>{shown.abha_address || abha.abha_address_masked}</b></div>}
          <p className="small muted" style={{ margin: 0 }}>Self-declared: we have checked the format only. ABDM verification is coming soon.</p>
        </div>
        <label style={{ display: "flex", alignItems: "center", gap: 10, margin: "0 0 14px" }}>
          <Switch on={!!abha.share_with_doctors} onChange={toggleShare} label="Share my ABHA with my doctors by default" />
          <span className="small">Share with my doctors by default <span className="muted">(you can still choose per appointment)</span></span>
        </label>
        <div className="row">
          <button className="btn" onClick={toggleReveal}>{revealed ? "Hide" : "Show full ID"}</button>
          <button className="btn" onClick={startEdit} disabled={busy}>Edit</button>
          <button className="btn" onClick={remove} disabled={busy} style={{ color: "var(--crit)" }}>Remove</button>
        </div>
      </>}
    {err && <p role="alert" style={{ color: "var(--crit)", marginTop: 10 }}>{err}</p>}
    {note && !err && <p role="status" style={{ color: "var(--good)", marginTop: 10 }}>{note}</p>}
  </section>;
}

/* Step 5: dismissible reminder for patients who have not added an ABHA yet. */
function AbhaReminder({ auth, go }) {
  const key = "aegiscare_abha_reminder_dismissed:" + (auth?.email || "guest");
  const [hidden, setHidden] = useState(() => { try { return localStorage.getItem(key) === "1"; } catch (_) { return false; } });
  if (!auth?.signedIn || auth.role !== "patient" || auth.hasAbha || hidden) return null;
  const dismiss = () => { setHidden(true); try { localStorage.setItem(key, "1"); } catch (_) { } };
  return <section className="panel" role="note" style={{ marginBottom: 20, display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
    <div style={{ flex: "1 1 280px" }}>
      <p className="n" style={{ margin: 0 }}>ADD YOUR ABHA</p>
      <p style={{ margin: "6px 0 0" }}>Link your Ayushman Bharat Health Account so doctors you choose can see your health ID.{" "}
        <a href={ABHA_CREATE_URL} target="_blank" rel="noopener noreferrer" className="small">Don't have one? Create it free ↗</a></p>
    </div>
    <div className="row">
      <button className="btn pri" onClick={() => go("patient-glow")}>Add ABHA</button>
      <button className="btn" onClick={dismiss} aria-label="Dismiss ABHA reminder">Not now</button>
    </div>
  </section>;
}

/* Step 7: doctor's own HPR ID (shown on the doctor dashboard and My patients page). */
function DoctorHprCard({ apiBaseUrl = API.baseUrl, onHprChange }) {
  const base = String(apiBaseUrl || API.baseUrl).trim().replace(/\/+$/, "");
  const [hpr, setHpr] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => {
    apiFetch(`${base}/doctor/hpr`).then(r => readJsonOrThrow(r, "Could not load your HPR ID")).then(d => setHpr(d.hpr)).catch(e => setErr(e.message)).finally(() => setLoading(false));
  }, [base]);
  const save = async () => {
    const v = value.trim() ? hprInputError(value) : "Enter your HPR ID.";
    if (v) { setErr(v); return; }
    setBusy(true); setErr("");
    try {
      const d = await readJsonOrThrow(await apiFetch(`${base}/doctor/hpr`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ hpr_id: value }) }), "Could not save your HPR ID");
      setHpr(d.hpr); setEditing(false); if (onHprChange) onHprChange(true);
    } catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  };
  const remove = async () => {
    if (!window.confirm("Remove your HPR ID from AegisCare?")) return;
    setBusy(true); setErr("");
    try { await readJsonOrThrow(await apiFetch(`${base}/doctor/hpr`, { method: "DELETE" }), "Could not remove your HPR ID"); setHpr(null); if (onHprChange) onHprChange(false); }
    catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  };
  return <section className="panel" style={{ marginBottom: 20 }} aria-label="Your HPR ID">
    <p className="n">YOUR PROFESSIONAL ID</p>
    <h2 className="ph2" style={{ margin: "4px 0 6px" }}>HPR ID (Healthcare Professionals Registry){hpr && <IdBadge verified={hpr.verified} />}</h2>
    {loading ? <p className="muted small">Loading…</p>
      : hpr && !editing ? <>
        <p style={{ margin: "8px 0 14px" }}><b style={{ fontFamily: "ui-monospace, monospace", letterSpacing: ".04em" }}>{hpr.hpr_id}</b></p>
        <div className="row"><button className="btn" onClick={() => { setValue(hpr.hpr_id); setEditing(true); }}>Edit</button><button className="btn" onClick={remove} disabled={busy} style={{ color: "var(--crit)" }}>Remove</button></div>
      </> : <>
        <p className="muted small" style={{ margin: "0 0 12px" }}>Optional. Patients see a badge next to your name when they search for you. Format check only for now.</p>
        <div className="field"><label className="fl" htmlFor="hpr-card">HPR ID</label>
          <input id="hpr-card" className="f" autoComplete="off" value={value} onChange={e => setValue(e.target.value)} placeholder="14 digits or dr.name@hpr" /></div>
        <div className="row"><button className="btn pri" onClick={save} disabled={busy}>{busy ? "Saving…" : "Save HPR ID"}</button>{editing && <button className="btn" onClick={() => { setEditing(false); setErr(""); }}>Cancel</button>}</div>
      </>}
    {err && <p role="alert" style={{ color: "var(--crit)", marginTop: 10 }}>{err}</p>}
  </section>;
}

/* Step 6d: doctor's "My patients" page. ABHA is shown only where that patient consented for that appointment. */
function DoctorPatients({ apiBaseUrl = API.baseUrl, onHprChange }) {
  const base = String(apiBaseUrl || API.baseUrl).trim().replace(/\/+$/, "");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [revealed, setRevealed] = useState({});
  useEffect(() => {
    apiFetch(`${base}/doctor/patients`).then(r => readJsonOrThrow(r, "Could not load your patients")).then(d => setItems(d.items || [])).catch(e => setErr(e.message)).finally(() => setLoading(false));
  }, [base]);
  const reveal = async (id) => {
    if (revealed[id]) { setRevealed(r => { const n = { ...r }; delete n[id]; return n; }); return; }
    try {
      const d = await readJsonOrThrow(await apiFetch(`${base}/doctor/patients/${id}/abha`), "Could not load this ABHA");
      setRevealed(r => ({ ...r, [id]: d }));
    } catch (e) { setErr(e.message); }
  };
  const dateLabel = (v) => v ? String(v).slice(0, 10) : "—";
  return <div className="page">
    <PageHead title="My patients" sub="Appointment requests from patients who chose you on AegisCare. ABHA IDs appear only when the patient has agreed to share them for that visit." />
    <DoctorHprCard apiBaseUrl={apiBaseUrl} onHprChange={onHprChange} />
    <section className="panel">
      <p className="n">APPOINTMENT REQUESTS</p>
      {loading ? <p className="muted small">Loading…</p>
        : err ? <p role="alert" style={{ color: "var(--crit)" }}>{err}</p>
          : !items.length ? <EmptyArt kind="calendar" title="No patients yet" text="When a patient picks you from the AegisCare doctor list while booking, their request shows up here." />
            : <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 640 }}>
                <thead><tr className="small muted" style={{ textAlign: "left" }}>
                  <th style={{ padding: "8px 6px" }}>Patient</th><th style={{ padding: "8px 6px" }}>Date</th><th style={{ padding: "8px 6px" }}>Reason</th><th style={{ padding: "8px 6px" }}>Status</th><th style={{ padding: "8px 6px" }}>ABHA</th>
                </tr></thead>
                <tbody>{items.map(a => <tr key={a.id} style={{ borderTop: "1px solid var(--line)", verticalAlign: "top" }}>
                  <td style={{ padding: "10px 6px" }}><b>{a.patient_name || "Patient"}</b>{a.specialty && <div className="small muted">{a.specialty}</div>}</td>
                  <td style={{ padding: "10px 6px", whiteSpace: "nowrap" }}>{dateLabel(a.appointment_date)}<div className="small muted">{a.appointment_time}</div></td>
                  <td style={{ padding: "10px 6px" }} className="small">{a.reason || <span className="muted">—</span>}</td>
                  <td style={{ padding: "10px 6px" }}><span className="chip">{a.status || "requested"}</span></td>
                  <td style={{ padding: "10px 6px" }}>
                    {a.abha_shared ? <>
                      <div style={{ fontFamily: "ui-monospace, monospace" }}>{revealed[a.id] ? (revealed[a.id].abha_number || revealed[a.id].abha_address) : a.abha_masked}</div>
                      {revealed[a.id]?.abha_number && revealed[a.id]?.abha_address && <div className="small">{revealed[a.id].abha_address}</div>}
                      <div className="small muted">{a.abha_status}</div>
                      <button className="btn" style={{ marginTop: 6, padding: "4px 10px" }} onClick={() => reveal(a.id)}>{revealed[a.id] ? "Hide" : "Reveal"}</button>
                    </> : <span className="small muted">Not shared</span>}
                  </td>
                </tr>)}</tbody>
              </table>
              <p className="small muted" style={{ marginTop: 12 }}>Each time you reveal a full ABHA it is recorded for the patient's privacy.</p>
            </div>}
    </section>
  </div>;
}

/* Step 6a: search doctors registered on AegisCare from the booking form. */
function DoctorPicker({ base, selected, onSelect }) {
  const [q, setQ] = useState("");
  const [items, setItems] = useState([]);
  const [busy, setBusy] = useState(false);
  const [searched, setSearched] = useState(false);
  useEffect(() => {
    if (q.trim().length < 2) { setItems([]); setSearched(false); return; }
    const t = setTimeout(async () => {
      setBusy(true);
      try { const d = await readJsonOrThrow(await apiFetch(`${base}/doctors?q=${encodeURIComponent(q.trim())}`), "Doctor search failed"); setItems(d.items || []); }
      catch (_) { setItems([]); }
      finally { setBusy(false); setSearched(true); }
    }, 300);
    return () => clearTimeout(t);
  }, [q, base]);
  if (selected) return <div className="field" style={{ gridColumn: "1/-1" }}>
    <span className="fl">Doctor on AegisCare</span>
    <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
      <span className="chip" style={{ color: "var(--good)" }}>✓ Linked: {selected.name}{selected.specialty ? ` · ${selected.specialty}` : ""}</span>
      <button type="button" className="btn" style={{ padding: "4px 10px" }} onClick={() => onSelect(null)}>Change</button>
    </div>
  </div>;
  return <div className="field" style={{ gridColumn: "1/-1" }}>
    <label className="fl" htmlFor="ap-docsearch">Find a doctor registered on AegisCare (optional)</label>
    <input id="ap-docsearch" className="f" value={q} onChange={e => setQ(e.target.value)} placeholder="Search by name, specialty, clinic or city" autoComplete="off" />
    {busy && <div className="small muted" style={{ marginTop: 4 }}>Searching…</div>}
    {!busy && items.length > 0 && <div role="listbox" aria-label="Registered doctors" style={{ display: "grid", gap: 6, marginTop: 8 }}>
      {items.map(d => <button key={d.doctor_sub} type="button" role="option" aria-selected="false" className="btn" style={{ textAlign: "left", justifyContent: "flex-start" }} onClick={() => { onSelect(d); setQ(""); }}>
        <span><b>{d.name}</b>{d.has_hpr && <span className="small muted"> · HPR on file</span>}<span className="small muted">{[d.specialty, d.org_name, d.city].filter(Boolean).length ? " · " + [d.specialty, d.org_name, d.city].filter(Boolean).join(" · ") : ""}</span></span>
      </button>)}
    </div>}
    {!busy && searched && !items.length && <div className="small muted" style={{ marginTop: 4 }}>No registered doctor matches. You can still type the doctor or clinic name below.</div>}
  </div>;
}

/* =====================================================================
   CARE RECORD (patient health profile, medical reports, appointment
   workflow, doctor patient profile). Data lives in the backend; a doctor
   only reaches a patient through an appointment that patient booked.
   ===================================================================== */
const REPORT_CATEGORIES = ["Blood Tests", "Scans", "Prescriptions", "Discharge Summaries", "Other Reports"];
const APPT_STATUSES = ["pending", "confirmed", "completed", "cancelled"];
const STATUS_LABEL = { pending: "Pending", confirmed: "Confirmed", completed: "Completed", cancelled: "Cancelled", requested: "Pending" };
const GENDERS = ["Female", "Male", "Non-binary", "Other", "Prefer not to say"];
const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const PREP_CHECKLIST = [
  ["profile", "My health profile below is up to date"],
  ["meds", "I have listed every medicine I take, with doses"],
  ["allergies", "I have noted my allergies"],
  ["reports", "I have uploaded recent reports and scans"],
  ["symptoms", "I wrote down my symptoms: when they started and what makes them better or worse"],
  ["questions", "I wrote my top 3 questions for the doctor"],
  ["id", "I have my ABHA / ID and insurance details ready"],
  ["companion", "I know how I'm getting there, and who is coming with me if needed"],
];
const apiBase = (u) => String(u || API.baseUrl).trim().replace(/\/+$/, "");
const fmtDate = (v) => { if (!v) return "—"; const d = new Date(String(v).length <= 10 ? v + "T00:00:00" : v); return isNaN(d) ? String(v) : d.toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" }); };
const fmtSize = (n) => !n ? "" : n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`;
const splitLines = (v) => String(v || "").split(/\n|;/).map(s => s.trim()).filter(Boolean);
const StatusChip = ({ s }) => { const k = String(s || "pending").toLowerCase(); return <span className={"chip " + (k === "completed" ? "approved" : k === "cancelled" ? "rejected" : "pending")}>{STATUS_LABEL[k] || k}</span>; };

/* View or download a protected file: fetched with the session cookie, then opened from memory. */
async function openProtectedFile(url, fileName, download) {
  const res = await apiFetch(url + (download ? (url.includes("?") ? "&" : "?") + "download=true" : ""));
  if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(typeof d.detail === "string" ? d.detail : `Could not open the file (${res.status}).`); }
  const blobUrl = URL.createObjectURL(await res.blob());
  if (download) {
    const a = document.createElement("a"); a.href = blobUrl; a.download = fileName || "report"; document.body.appendChild(a); a.click(); a.remove();
  } else {
    const w = window.open(blobUrl, "_blank", "noopener");
    if (!w) { const a = document.createElement("a"); a.href = blobUrl; a.target = "_blank"; a.rel = "noopener"; document.body.appendChild(a); a.click(); a.remove(); }
  }
  setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
}

function InfoList({ value, empty = "Not provided" }) {
  const items = splitLines(value);
  return items.length ? <ul style={{ margin: "4px 0 0", paddingLeft: 18, lineHeight: 1.6 }}>{items.map((x, i) => <li key={i}>{x}</li>)}</ul> : <p className="small muted" style={{ margin: "4px 0 0" }}>{empty}</p>;
}
function InfoRow({ label, children }) {
  return <div style={{ display: "grid", gridTemplateColumns: "minmax(110px, 38%) 1fr", gap: 10, padding: "7px 0", borderTop: "1px solid var(--line)" }}>
    <span className="small muted">{label}</span><span style={{ overflowWrap: "anywhere" }}>{children ?? <span className="muted">—</span>}</span>
  </div>;
}
function Tabs({ tabs, value, onChange, label }) {
  return <div className="act-tabs" role="tablist" aria-label={label} style={{ marginBottom: 14 }}>
    {tabs.map(([k, l, n]) => <button key={k} type="button" role="tab" aria-selected={value === k} className={"act-tab" + (value === k ? " on" : "")} onClick={() => onChange(k)}>
      {l}{n !== undefined && n !== null && <span className="small muted" style={{ marginLeft: 6 }}>{n}</span>}
    </button>)}
  </div>;
}

/* ---------------- Patient: health profile form ---------------- */
function useHealthProfile(apiBaseUrl) {
  const base = apiBase(apiBaseUrl);
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const load = async () => {
    try { setData(await readJsonOrThrow(await apiFetch(`${base}/patient/health`), "Could not load your health profile")); setErr(""); }
    catch (e) { setErr(e.message); }
  };
  useEffect(() => { load(); }, [base]);
  const save = async (values) => {
    const d = await readJsonOrThrow(await apiFetch(`${base}/patient/health`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) }), "Could not save your health profile");
    setData(cur => ({ ...(cur || {}), health: d.health }));
    return d.health;
  };
  return { data, health: data?.health || {}, err, reload: load, save };
}

const HEALTH_SECTIONS = [
  ["Personal details", [
    ["full_name", "Full name", "text", "As on your ID"], ["date_of_birth", "Date of birth", "date"], ["age", "Age (if you prefer not to give a date of birth)", "number"],
    ["gender", "Gender", "select", GENDERS], ["blood_group", "Blood group", "select", BLOOD_GROUPS],
    ["height_cm", "Height (cm)", "number"], ["weight_kg", "Weight (kg)", "number"],
  ]],
  ["Contact", [
    ["phone", "Phone", "tel", "+91 98765 43210"], ["contact_email", "Email", "email"], ["address", "Address", "textarea"], ["emergency_contact", "Emergency contact (name & phone)", "text"],
  ]],
  ["Medical history", [
    ["existing_conditions", "Existing conditions", "textarea", "One per line, e.g. Type 2 diabetes (since 2019)"],
    ["past_history", "Past medical history", "textarea", "Hospital stays, major illnesses"],
    ["surgeries", "Surgeries / procedures", "textarea"], ["previous_diagnoses", "Previous diagnoses", "textarea"],
    ["family_history", "Family history", "textarea", "e.g. Father: heart disease"],
  ]],
  ["Medicines & allergies", [
    ["medications", "Current medications", "textarea", "Name, dose and how often. One per line"],
    ["allergies", "Known allergies", "textarea", "Medicines, foods, others. Write 'None known' if none"],
  ]],
  ["For this visit", [
    ["current_symptoms", "Current symptoms", "textarea", "What, since when, how severe"], ["concerns", "Concerns & questions", "textarea"],
    ["notes_for_doctor", "Important to tell the doctor", "textarea", "Pregnancy, recent travel, anything else"], ["lifestyle", "Lifestyle", "textarea", "Smoking, alcohol, exercise, diet, sleep"],
  ]],
];

function HealthProfileForm({ apiBaseUrl, profile, onSaved, onCancel, sections }) {
  const { health, save } = profile;
  const [form, setForm] = useState(() => ({ ...health }));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => { setForm({ ...health }); }, [health?.updated_at]);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const shown = HEALTH_SECTIONS.filter(([t]) => !sections || sections.includes(t));
  const submit = async (e) => {
    e.preventDefault(); setErr(""); setBusy(true);
    const values = {};
    shown.forEach(([, fields]) => fields.forEach(([k]) => { values[k] = form[k] ?? ""; }));
    try { await save(values); onSaved && onSaved(); }
    catch (ex) { setErr(ex.message); }
    finally { setBusy(false); }
  };
  return <form onSubmit={submit} style={{ display: "grid", gap: 18 }}>
    {shown.map(([title, fields]) => <fieldset key={title} style={{ border: "1px solid var(--line)", borderRadius: 14, padding: "14px 16px", margin: 0 }}>
      <legend style={{ padding: "0 6px", fontWeight: 600 }}>{title}</legend>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(220px,100%),1fr))", gap: 12 }}>
        {fields.map(([k, label, type, extra]) => <div key={k} className="field" style={{ gridColumn: type === "textarea" ? "1/-1" : undefined, margin: 0 }}>
          <label className="fl" htmlFor={"hp-" + k}>{label}</label>
          {type === "textarea" ? <textarea id={"hp-" + k} className="f" rows="3" value={form[k] || ""} placeholder={extra || ""} onChange={e => set(k, e.target.value)} style={{ width: "100%", boxSizing: "border-box" }} />
            : type === "select" ? <select id={"hp-" + k} className="f" value={form[k] || ""} onChange={e => set(k, e.target.value)} style={{ width: "100%", boxSizing: "border-box" }}><option value="">Select</option>{extra.map(o => <option key={o} value={o}>{o}</option>)}</select>
              : <input id={"hp-" + k} className="f" type={type} value={form[k] ?? ""} placeholder={extra || ""} max={type === "date" ? new Date().toISOString().slice(0, 10) : undefined} onChange={e => set(k, e.target.value)} style={{ width: "100%", boxSizing: "border-box" }} />}
        </div>)}
      </div>
    </fieldset>)}
    {err && <p role="alert" style={{ color: "var(--crit)", margin: 0 }}>{err}</p>}
    <div className="row"><button className="btn pri" type="submit" disabled={busy}>{busy ? "Saving…" : "Save health information"}</button>{onCancel && <button className="btn" type="button" onClick={onCancel} disabled={busy}>Cancel</button>}</div>
    <p className="small muted" style={{ margin: 0 }}>Saved to your account. A doctor sees it only when you book an appointment with them.</p>
  </form>;
}

/* ---------------- Patient: Prepare for your visit (Activities → Prepare) ---------------- */
function PrepareForVisit({ apiBaseUrl, go }) {
  const base = apiBase(apiBaseUrl);
  const profile = useHealthProfile(apiBaseUrl);
  const h = profile.health;
  const [editing, setEditing] = useState(false);
  const [appts, setAppts] = useState([]);
  const [reportCount, setReportCount] = useState(0);
  const [saved, setSaved] = useState("");
  useEffect(() => {
    apiFetch(`${base}/appointments`).then(r => r.ok ? r.json() : { items: [] }).then(d => setAppts(d.items || [])).catch(() => { });
    apiFetch(`${base}/patient/reports`).then(r => r.ok ? r.json() : { items: [] }).then(d => setReportCount((d.items || []).length)).catch(() => { });
  }, [base]);
  const today = new Date().toISOString().slice(0, 10);
  const next = appts.filter(a => ["pending", "confirmed"].includes(a.status) && String(a.appointment_date).slice(0, 10) >= today)
    .sort((a, b) => String(a.appointment_date).localeCompare(String(b.appointment_date)))[0];
  const checklist = h.checklist || {};
  const toggle = async (k) => { try { await profile.save({ checklist: { ...checklist, [k]: !checklist[k] } }); } catch (e) { setSaved(e.message); } };
  const done = PREP_CHECKLIST.filter(([k]) => checklist[k]).length;
  const missing = [["full_name", "name"], ["gender", "gender"], ["phone", "phone"], ["medications", "medications"], ["allergies", "allergies"]].filter(([k]) => !h[k]).map(([, l]) => l);
  if (!(h.age || h.date_of_birth)) missing.splice(1, 0, "age");
  const chips = (v) => splitLines(v).slice(0, 6).map((x, i) => <span key={i} className="chip" style={{ margin: "0 6px 6px 0" }}>{x}</span>);

  return <section style={{ display: "grid", gap: 16, marginBottom: 20, gridTemplateColumns: "minmax(0,1fr)" }} aria-label="Prepare for your visit">
    <div className="panel" style={{ margin: 0 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "flex-start" }}>
        <div><p className="n" style={{ margin: 0 }}>HEALTH SUMMARY</p>
          <h2 className="ph2" style={{ margin: "6px 0 2px" }}>{h.full_name || "Your health at a glance"}</h2>
          <p className="small muted" style={{ margin: 0 }}>{[h.age != null && `${h.age} yrs`, h.gender, h.blood_group && `Blood group ${h.blood_group}`, h.height_cm && `${h.height_cm} cm`, h.weight_kg && `${h.weight_kg} kg`].filter(Boolean).join(" · ") || "Add your details so your doctor has the full picture."}</p>
        </div>
        <div className="row"><button className="btn pri" onClick={() => setEditing(e => !e)}>{editing ? "Close editor" : "Update my information"}</button><button className="btn" onClick={() => go("patient-records")}>Medical reports ({reportCount})</button></div>
      </div>
      {profile.err && <p role="alert" style={{ color: "var(--crit)" }}>{profile.err}</p>}
      {missing.length > 0 && !editing && <p className="small" style={{ margin: "12px 0 0", color: "var(--warn)" }}>Missing before your visit: {missing.join(", ")}.</p>}
      {next && <p style={{ margin: "12px 0 0" }}>Next appointment: <b>{fmtDate(next.appointment_date)}, {next.appointment_time}</b> with {next.doctor_name || next.provider_name} <StatusChip s={next.status} /></p>}
    </div>

    {editing ? <div className="panel" style={{ margin: 0 }}><HealthProfileForm apiBaseUrl={apiBaseUrl} profile={profile} onSaved={() => { setEditing(false); setSaved("Saved. Your doctor will see the updated information."); }} onCancel={() => setEditing(false)} /></div>
      : <div className="grid2" style={{ alignItems: "start", gap: 16 }}>
        <div className="panel" style={{ margin: 0 }}>
          <p className="n" style={{ margin: 0 }}>MEDICAL HISTORY</p>
          <h3 style={{ margin: "10px 0 2px", fontSize: 15 }}>Existing conditions</h3><InfoList value={h.existing_conditions} />
          <h3 style={{ margin: "12px 0 2px", fontSize: 15 }}>Previous diagnoses</h3><InfoList value={h.previous_diagnoses} />
          <h3 style={{ margin: "12px 0 2px", fontSize: 15 }}>Past history & surgeries</h3><InfoList value={[h.past_history, h.surgeries].filter(Boolean).join("\n")} />
        </div>
        <div className="panel" style={{ margin: 0 }}>
          <p className="n" style={{ margin: 0 }}>MEDICINES & ALLERGIES</p>
          <h3 style={{ margin: "10px 0 6px", fontSize: 15 }}>Current medications</h3>{splitLines(h.medications).length ? <div>{chips(h.medications)}</div> : <p className="small muted" style={{ margin: 0 }}>None listed</p>}
          <h3 style={{ margin: "12px 0 6px", fontSize: 15, color: "var(--crit)" }}>Known allergies</h3>{splitLines(h.allergies).length ? <div>{chips(h.allergies)}</div> : <p className="small muted" style={{ margin: 0 }}>None listed</p>}
        </div>
        <div className="panel" style={{ margin: 0 }}>
          <p className="n" style={{ margin: 0 }}>SYMPTOMS & CONCERNS</p>
          <h3 style={{ margin: "10px 0 2px", fontSize: 15 }}>Current symptoms</h3><InfoList value={h.current_symptoms} />
          <h3 style={{ margin: "12px 0 2px", fontSize: 15 }}>Concerns & questions</h3><InfoList value={h.concerns} />
        </div>
        <div className="panel" style={{ margin: 0, borderColor: "var(--brand)" }}>
          <p className="n" style={{ margin: 0 }}>SHARE WITH YOUR DOCTOR</p>
          <InfoList value={[h.notes_for_doctor, h.lifestyle && `Lifestyle: ${h.lifestyle}`, h.family_history && `Family history: ${h.family_history}`].filter(Boolean).join("\n")} empty="Nothing added yet. Use 'Update my information' to add pregnancy, recent travel, or anything else important." />
        </div>
      </div>}
    {saved && <p role="status" style={{ color: "var(--ok)", margin: 0 }}>{saved}</p>}

    <div className="panel" style={{ margin: 0 }}>
      <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}><p className="n" style={{ margin: 0 }}>PRE-APPOINTMENT CHECKLIST</p><span className="small muted">{done} of {PREP_CHECKLIST.length} done</span></div>
      <div style={{ height: 6, borderRadius: 99, background: "var(--surface-2)", margin: "10px 0 12px", overflow: "hidden" }}><i style={{ display: "block", height: "100%", width: `${done / PREP_CHECKLIST.length * 100}%`, background: "var(--ok)", transition: "width .3s" }} /></div>
      <div style={{ display: "grid", gap: 8 }}>
        {PREP_CHECKLIST.map(([k, l]) => <label key={k} style={{ display: "flex", gap: 10, alignItems: "flex-start", cursor: "pointer" }}>
          <input type="checkbox" checked={!!checklist[k]} onChange={() => toggle(k)} style={{ marginTop: 3 }} /><span style={{ textDecoration: checklist[k] ? "line-through" : "none", opacity: checklist[k] ? .7 : 1 }}>{l}</span>
        </label>)}
      </div>
    </div>
  </section>;
}

/* ---------------- Patient: medical reports ---------------- */
function MedicalReports({ apiBaseUrl }) {
  const base = apiBase(apiBaseUrl);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [maxMb, setMaxMb] = useState(10);
  const [filter, setFilter] = useState("all");
  const [file, setFile] = useState(null);
  const [meta, setMeta] = useState({ title: "", category: "Blood Tests", report_date: "", notes: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const [editId, setEditId] = useState(null);
  const [edit, setEdit] = useState({});
  const fileRef = useRef(null);
  const load = async () => {
    try { const d = await readJsonOrThrow(await apiFetch(`${base}/patient/reports`), "Could not load your reports"); setItems(d.items || []); setMaxMb(d.max_mb || 10); }
    catch (e) { setErr(e.message); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [base]);
  const pick = (f) => {
    setErr(""); setNote("");
    if (!f) { setFile(null); return; }
    if (!/\.(pdf|jpe?g|png)$/i.test(f.name) || !/^(application\/pdf|image\/(jpeg|png))$/.test(f.type || "application/pdf")) { setErr("Only PDF, JPG and PNG files can be uploaded."); setFile(null); return; }
    if (f.size > maxMb * 1024 * 1024) { setErr(`Reports must be ${maxMb} MB or smaller.`); setFile(null); return; }
    setFile(f); setMeta(m => ({ ...m, title: m.title || f.name.replace(/\.[^.]+$/, "") }));
  };
  const upload = async (e) => {
    e.preventDefault();
    if (!file) { setErr("Choose a file to upload."); return; }
    setBusy(true); setErr(""); setNote("");
    try {
      const data_base64 = await new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(String(r.result).split(",")[1] || ""); r.onerror = () => reject(new Error("Could not read the file.")); r.readAsDataURL(file); });
      await readJsonOrThrow(await apiFetch(`${base}/patient/reports`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...meta, file_name: file.name, data_base64 }) }), "Upload failed");
      setFile(null); if (fileRef.current) fileRef.current.value = ""; setMeta(m => ({ title: "", category: m.category, report_date: "", notes: "" }));
      setNote("Report uploaded. It is part of your medical profile and visible to doctors you book with."); await load();
    } catch (ex) { setErr(ex.message); }
    finally { setBusy(false); }
  };
  const saveEdit = async (id) => {
    try { await readJsonOrThrow(await apiFetch(`${base}/patient/reports/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(edit) }), "Could not update the report"); setEditId(null); await load(); }
    catch (ex) { setErr(ex.message); }
  };
  const remove = async (r) => {
    if (!window.confirm(`Delete "${r.title}"? Doctors will no longer be able to see it.`)) return;
    try { await readJsonOrThrow(await apiFetch(`${base}/patient/reports/${r.id}`, { method: "DELETE" }), "Could not delete the report"); await load(); }
    catch (ex) { setErr(ex.message); }
  };
  const open = (r, download) => openProtectedFile(`${base}/patient/reports/${r.id}/file`, r.file_name, download).catch(ex => setErr(ex.message));
  const counts = Object.fromEntries(REPORT_CATEGORIES.map(c => [c, items.filter(r => r.category === c).length]));
  const shown = filter === "all" ? items : items.filter(r => r.category === filter);

  return <div style={{ display: "grid", gap: 16, gridTemplateColumns: "minmax(0,1fr)" }}>
    <section className="panel" style={{ margin: 0 }}>
      <p className="n">UPLOAD A REPORT</p><h2 className="ph2" style={{ marginTop: 6 }}>Add a medical report</h2>
      <form onSubmit={upload} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(200px,100%),1fr))", gap: 12, marginTop: 10 }}>
        <div className="field" style={{ gridColumn: "1/-1", margin: 0 }}><label className="fl" htmlFor="rp-file">File (PDF, JPG or PNG, up to {maxMb} MB) *</label>
          <input id="rp-file" ref={fileRef} className="f" type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={e => pick(e.target.files?.[0])} /></div>
        <div className="field" style={{ margin: 0 }}><label className="fl" htmlFor="rp-title">Report name</label><input id="rp-title" className="f" value={meta.title} onChange={e => setMeta(m => ({ ...m, title: e.target.value }))} placeholder="e.g. CBC – Nov 2026" /></div>
        <div className="field" style={{ margin: 0 }}><label className="fl" htmlFor="rp-cat">Category *</label><select id="rp-cat" className="f" value={meta.category} onChange={e => setMeta(m => ({ ...m, category: e.target.value }))}>{REPORT_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></div>
        <div className="field" style={{ margin: 0 }}><label className="fl" htmlFor="rp-date">Report date</label><input id="rp-date" className="f" type="date" max={new Date().toISOString().slice(0, 10)} value={meta.report_date} onChange={e => setMeta(m => ({ ...m, report_date: e.target.value }))} /></div>
        <div className="field" style={{ gridColumn: "1/-1", margin: 0 }}><label className="fl" htmlFor="rp-notes">Notes (optional)</label><input id="rp-notes" className="f" value={meta.notes} onChange={e => setMeta(m => ({ ...m, notes: e.target.value }))} placeholder="e.g. Fasting sample, ordered by Dr. Rao" /></div>
        <div style={{ gridColumn: "1/-1" }}><button className="btn pri" type="submit" disabled={busy || !file}>{busy ? "Uploading…" : "Upload report"}</button></div>
      </form>
      {err && <p role="alert" style={{ color: "var(--crit)", marginTop: 10 }}>{err}</p>}
      {note && <p role="status" style={{ color: "var(--ok)", marginTop: 10 }}>{note}</p>}
    </section>

    <section className="panel" style={{ margin: 0 }}>
      <p className="n">YOUR REPORTS</p>
      <Tabs label="Report categories" value={filter} onChange={setFilter} tabs={[["all", "All", items.length], ...REPORT_CATEGORIES.map(c => [c, c, counts[c]])]} />
      {loading ? <p className="muted small">Loading…</p> : !shown.length ? <EmptyArt kind="search" title={filter === "all" ? "No reports yet" : `No ${filter.toLowerCase()} yet`} text="Upload blood tests, scans, prescriptions or discharge summaries so your doctor can see them." />
        : <div style={{ display: "grid", gap: 10 }}>{shown.map(r => <div key={r.id} style={{ border: "1px solid var(--line)", borderRadius: 12, padding: 12, display: "grid", gap: 8 }}>
          {editId === r.id ? <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(180px,100%),1fr))", gap: 10 }}>
            <input className="f" aria-label="Report name" value={edit.title ?? ""} onChange={e => setEdit(x => ({ ...x, title: e.target.value }))} />
            <select className="f" aria-label="Category" value={edit.category} onChange={e => setEdit(x => ({ ...x, category: e.target.value }))}>{REPORT_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select>
            <input className="f" type="date" aria-label="Report date" value={edit.report_date || ""} onChange={e => setEdit(x => ({ ...x, report_date: e.target.value }))} />
            <div className="row"><button className="btn pri" onClick={() => saveEdit(r.id)}>Save</button><button className="btn" onClick={() => setEditId(null)}>Cancel</button></div>
          </div> : <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            <div style={{ minWidth: 0 }}><b>{r.title}</b> <span className="chip" style={{ marginLeft: 6 }}>{r.category}</span>
              <div className="small muted">{r.report_date ? `Report date ${fmtDate(r.report_date)}` : `Uploaded ${fmtDate(r.uploaded_at)}`} · {r.file_name} · {fmtSize(r.size_bytes)}</div>
              {r.notes && <div className="small" style={{ marginTop: 2 }}>{r.notes}</div>}</div>
            <div className="row"><button className="btn" onClick={() => open(r, false)}>View</button><button className="btn" onClick={() => open(r, true)}>Download</button>
              <button className="btn" onClick={() => { setEditId(r.id); setEdit({ title: r.title, category: r.category, report_date: r.report_date ? String(r.report_date).slice(0, 10) : "" }); }}>Edit</button>
              <button className="btn" style={{ color: "var(--crit)" }} onClick={() => remove(r)}>Delete</button></div>
          </div>}
        </div>)}</div>}
    </section>
  </div>;
}

/* ---------------- Patient: "My records" page (health profile + reports) ---------------- */
function PatientRecords({ apiBaseUrl, go }) {
  const [tab, setTab] = useState(() => { try { return sessionStorage.getItem("aegiscare_records_tab") || "reports"; } catch (_) { return "reports"; } });
  const profile = useHealthProfile(apiBaseUrl);
  const [saved, setSaved] = useState("");
  const change = (t) => { setTab(t); try { sessionStorage.setItem("aegiscare_records_tab", t); } catch (_) { } };
  return <div className="page">
    <PageHead title="My records" sub="Your medical reports and health profile. Doctors you book with can see them for your appointment; other patients never can.">
      <button className="btn" onClick={() => go("patient-activities")}>Prepare for a visit</button>
    </PageHead>
    <Tabs label="Records" value={tab} onChange={change} tabs={[["reports", "Medical reports"], ["profile", "Health profile"]]} />
    {tab === "reports" ? <MedicalReports apiBaseUrl={apiBaseUrl} />
      : <section className="panel">{profile.err && <p role="alert" style={{ color: "var(--crit)" }}>{profile.err}</p>}
        {profile.data ? <HealthProfileForm apiBaseUrl={apiBaseUrl} profile={profile} onSaved={() => setSaved("Health information saved.")} /> : <p className="muted small">Loading…</p>}
        {saved && <p role="status" style={{ color: "var(--ok)" }}>{saved}</p>}</section>}
  </div>;
}

/* ---------------- Patient: doctor's update on an appointment ---------------- */
// Doctor's confirmation (timing, schedule, documents, message) as the patient sees it.
function ConfirmationNote({ a }) {
  if (!a.confirmed_at || a.status === "cancelled") return null;
  return <div className="confirm-note" style={{ marginTop: 10, padding: 12, borderRadius: 12, border: "1px solid var(--ok)", display: "grid", gap: 6 }}>
    <b className="small" style={{ color: "var(--ok)" }}>Confirmed by {a.doctor_name || "your doctor"} · {fmtDate(a.appointment_date)}, {a.appointment_time}</b>
    {a.schedule_notes && <div><span className="small muted">Schedule </span><span style={{ whiteSpace: "pre-wrap" }}>{a.schedule_notes}</span></div>}
    {a.documents_to_bring && <div><span className="small muted">Please bring</span><ul style={{ margin: "4px 0 0", paddingLeft: 18 }}>{splitLines(a.documents_to_bring).map((x, i) => <li key={i}>{x}</li>)}</ul></div>}
    {a.doctor_message && <div><span className="small muted">Message </span><span style={{ whiteSpace: "pre-wrap" }}>{a.doctor_message}</span></div>}
  </div>;
}

function DoctorUpdate({ a }) {
  const rx = Array.isArray(a.prescription) ? a.prescription : [];
  if (!a.diagnosis && !a.consultation_notes && !rx.length && !a.investigations && !a.follow_up) return <ConfirmationNote a={a} />;
  return <><ConfirmationNote a={a} /><div style={{ marginTop: 10, padding: 12, borderRadius: 12, background: "var(--surface-2)", display: "grid", gap: 6 }}>
    <b className="small">From {a.doctor_name || "your doctor"}{a.doctor_updated_at ? ` · ${fmtDate(a.doctor_updated_at)}` : ""}</b>
    {a.diagnosis && <div><span className="small muted">Diagnosis </span>{a.diagnosis}</div>}
    {rx.length > 0 && <div><span className="small muted">Prescription</span>
      <ul style={{ margin: "4px 0 0", paddingLeft: 18 }}>{rx.map((m, i) => <li key={i}><b>{m.medicine}</b>{[m.dose, m.frequency, m.duration].filter(Boolean).length ? ` · ${[m.dose, m.frequency, m.duration].filter(Boolean).join(" · ")}` : ""}{m.instructions ? <span className="muted"> · {m.instructions}</span> : null}</li>)}</ul></div>}
    {a.investigations && <div><span className="small muted">Tests advised </span>{a.investigations}</div>}
    {a.consultation_notes && <div><span className="small muted">Doctor's notes </span><span style={{ whiteSpace: "pre-wrap" }}>{a.consultation_notes}</span></div>}
    {a.follow_up && <div><span className="small muted">Follow-up </span>{a.follow_up}</div>}
  </div></>;
}

/* Doctor accepts an appointment: final timing, schedule, documents and a message, sent to the patient by email + SMS. */
const DOC_SUGGESTIONS = ["Previous prescriptions", "Recent blood test reports", "Scan / X-ray reports", "Discharge summary", "ID proof and ABHA card", "List of current medicines"];
function toTimeInput(t) {
  const m = String(t || "").trim().match(/^(\d{1,2}):(\d{2})\s*([AaPp][Mm])?$/);
  if (!m) return "";
  let h = Number(m[1]); const ap = (m[3] || "").toLowerCase();
  if (ap === "pm" && h < 12) h += 12; if (ap === "am" && h === 12) h = 0;
  return `${String(h).padStart(2, "0")}:${m[2]}`;
}
function ConfirmAppointmentPanel({ base, a, onDone }) {
  const already = !!a.confirmed_at && a.status === "confirmed";
  const [open, setOpen] = useState(!already);
  const [f, setF] = useState(() => ({
    appointment_date: String(a.appointment_date || "").slice(0, 10), appointment_time: toTimeInput(a.appointment_time) || "10:00",
    schedule_notes: a.schedule_notes || "", documents_to_bring: a.documents_to_bring || "", doctor_message: a.doctor_message || "",
  }));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [result, setResult] = useState(null);
  const last = result?.notification || a.notification;
  const addDoc = d => setF(x => ({ ...x, documents_to_bring: splitLines(x.documents_to_bring).includes(d) ? x.documents_to_bring : [x.documents_to_bring.trim(), d].filter(Boolean).join("\n") }));
  const send = async () => {
    setBusy(true); setErr(""); setResult(null);
    try {
      const r = await readJsonOrThrow(await apiFetch(`${base}/doctor/appointments/${a.id}/confirm`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) }), "Could not confirm");
      setResult(r); setOpen(false); onDone && onDone();
    } catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  };
  if (a.status === "cancelled" || a.status === "completed") return null;
  const status = (k, label) => last?.[k] && <span className={last[k].sent ? "chip approved" : "chip pending"} title={last[k].error || ""}>{label}: {last[k].sent ? `sent${last[k].to ? ` to ${last[k].to}` : ""}` : (last[k].error || "not sent")}</span>;
  return <section className="panel confirm-panel" style={{ margin: 0, display: "grid", gap: 12, borderLeft: "3px solid var(--brand)" }}>
    <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
      <div><p className="n" style={{ margin: 0 }}>{already ? "APPOINTMENT CONFIRMED" : "NEW APPOINTMENT REQUEST"}</p>
        <h3 style={{ margin: "6px 0 0" }}>{already ? `${fmtDate(a.appointment_date)}, ${a.appointment_time}` : "Accept and send timing to the patient"}</h3>
        <p className="small muted" style={{ margin: "4px 0 0" }}>{already ? (last && (last.email?.sent || last.sms?.sent) ? `Sent to the patient by ${[last.email?.sent && "email", last.sms?.sent && "SMS"].filter(Boolean).join(" and ")}. They also see it on their Appointments page.` : "The patient sees these details on their Appointments page. Email/SMS could not be sent (see below).") : `Patient asked for ${fmtDate(a.appointment_date)}, ${a.appointment_time}. Set the final time, the schedule and the documents to bring.`}</p></div>
      {already && !open && <button className="btn" onClick={() => setOpen(true)}>Change & notify again</button>}
    </div>
    {last && <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>{status("email", "Email")}{status("sms", "SMS")}</div>}
    {result && <p role="status" style={{ color: "var(--ok)", margin: 0 }}>{result.message}</p>}
    {open && <>
      <div className="grid2" style={{ gap: 12 }}>
        <div className="field" style={{ margin: 0 }}><label className="fl" htmlFor="cf-date">Date</label><input id="cf-date" type="date" className="f" value={f.appointment_date} onChange={e => setF(x => ({ ...x, appointment_date: e.target.value }))} /></div>
        <div className="field" style={{ margin: 0 }}><label className="fl" htmlFor="cf-time">Time</label><input id="cf-time" type="time" className="f" value={f.appointment_time} onChange={e => setF(x => ({ ...x, appointment_time: e.target.value }))} /></div>
      </div>
      <div className="field" style={{ margin: 0 }}><label className="fl" htmlFor="cf-sched">Schedule</label><textarea id="cf-sched" className="f" rows="2" value={f.schedule_notes} onChange={e => setF(x => ({ ...x, schedule_notes: e.target.value }))} placeholder="e.g. Arrive 15 minutes early at reception, OPD room 4. Consultation about 20 minutes. Come fasting for blood tests." /></div>
      <div className="field" style={{ margin: 0 }}><label className="fl" htmlFor="cf-docs">Documents to bring <span className="muted small">(one per line)</span></label>
        <textarea id="cf-docs" className="f" rows="3" value={f.documents_to_bring} onChange={e => setF(x => ({ ...x, documents_to_bring: e.target.value }))} placeholder="e.g. Previous prescriptions" />
        <div className="row" style={{ gap: 6, flexWrap: "wrap", marginTop: 6 }}>{DOC_SUGGESTIONS.map(d => <button type="button" key={d} className="btn" style={{ padding: "4px 10px", fontSize: 12 }} onClick={() => addDoc(d)}>+ {d}</button>)}</div></div>
      <div className="field" style={{ margin: 0 }}><label className="fl" htmlFor="cf-msg">Message to the patient</label><textarea id="cf-msg" className="f" rows="3" value={f.doctor_message} onChange={e => setF(x => ({ ...x, doctor_message: e.target.value }))} placeholder="e.g. Please continue your current medicines until we meet." /></div>
      {err && <p role="alert" style={{ color: "var(--crit)", margin: 0 }}>{err}</p>}
      <div className="row">
        <button className="btn pri" onClick={send} disabled={busy || !f.appointment_date || !f.appointment_time}>{busy ? "Sending…" : already ? "Update & notify patient" : "Accept & notify patient"}</button>
        {already && <button className="btn" onClick={() => setOpen(false)} disabled={busy}>Cancel</button>}
      </div>
      <p className="small muted" style={{ margin: 0 }}>The patient gets an email and an SMS (to the phone number in their health profile) and sees everything on their Appointments page.</p>
    </>}
  </section>;
}

/* ---------------- Doctor: appointment queue + patient profile ---------------- */
function DoctorQueueCard({ apiBaseUrl, go }) {
  const base = apiBase(apiBaseUrl);
  const [d, setD] = useState(null);
  useEffect(() => { apiFetch(`${base}/doctor/appointments`).then(r => r.ok ? r.json() : null).then(setD).catch(() => { }); }, [base]);
  if (!d) return null;
  const today = new Date().toISOString().slice(0, 10);
  const todays = d.items.filter(i => String(i.appointment_date).slice(0, 10) === today && i.status !== "cancelled").length;
  return <section className="panel" style={{ marginBottom: 20, display: "flex", gap: 20, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
    <div><p className="n" style={{ margin: 0 }}>APPOINTMENTS</p><h2 className="ph2" style={{ margin: "6px 0 0" }}>{d.counts.pending} pending · {d.counts.confirmed} confirmed · {todays} today</h2>
      {d.demo_doctor && <p className="small muted" style={{ margin: "4px 0 0" }}>Includes the demo doctor's queue: every patient booking without choosing a doctor arrives here.</p>}</div>
    <button className="btn pri" onClick={() => go("my-patients")}>Open my patients</button>
  </section>;
}

function PrescriptionEditor({ rows, onChange }) {
  const set = (i, k, v) => onChange(rows.map((r, j) => j === i ? { ...r, [k]: v } : r));
  return <div style={{ display: "grid", gap: 8 }}>
    {rows.map((r, i) => <div key={i} style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr 2fr auto", gap: 6, alignItems: "center" }} className="rx-row">
      <input className="f" aria-label={`Medicine ${i + 1}`} placeholder="Medicine & strength" value={r.medicine || ""} onChange={e => set(i, "medicine", e.target.value)} />
      <input className="f" aria-label="Dose" placeholder="Dose" value={r.dose || ""} onChange={e => set(i, "dose", e.target.value)} />
      <input className="f" aria-label="Frequency" placeholder="e.g. 1-0-1" value={r.frequency || ""} onChange={e => set(i, "frequency", e.target.value)} />
      <input className="f" aria-label="Duration" placeholder="e.g. 5 days" value={r.duration || ""} onChange={e => set(i, "duration", e.target.value)} />
      <input className="f" aria-label="Instructions" placeholder="After food…" value={r.instructions || ""} onChange={e => set(i, "instructions", e.target.value)} />
      <button type="button" className="btn" aria-label={`Remove medicine ${i + 1}`} onClick={() => onChange(rows.filter((_, j) => j !== i))}>✕</button>
    </div>)}
    <div><button type="button" className="btn" onClick={() => onChange([...rows, { medicine: "", dose: "", frequency: "", duration: "", instructions: "" }])}>+ Add medicine</button></div>
  </div>;
}

function DoctorPatientProfile({ apiBaseUrl, appointmentId, onBack, onChanged, onOpenAppointment }) {
  const base = apiBase(apiBaseUrl);
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  const [tab, setTab] = useState("consult");
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const load = async () => {
    try {
      const data = await readJsonOrThrow(await apiFetch(`${base}/doctor/appointments/${appointmentId}`), "Could not load this patient");
      setD(data); setErr("");
      const a = data.appointment;
      setForm({ status: a.status, diagnosis: a.diagnosis || "", consultation_notes: a.consultation_notes || "", investigations: a.investigations || "", follow_up: a.follow_up || "", prescription: Array.isArray(a.prescription) && a.prescription.length ? a.prescription : [{ medicine: "", dose: "", frequency: "", duration: "", instructions: "" }] });
    } catch (e) { setErr(e.message); }
  };
  useEffect(() => { setD(null); setNote(""); load(); }, [base, appointmentId]);
  const save = async (extra = {}) => {
    setBusy(true); setNote(""); setErr("");
    try {
      const body = { ...form, ...extra, prescription: (form.prescription || []).filter(r => String(r.medicine || "").trim()) };
      const res = await readJsonOrThrow(await apiFetch(`${base}/doctor/appointments/${appointmentId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }), "Could not save");
      const n = res.notification;
      const sentTo = n ? [n.email?.sent && "email", n.sms?.sent && "SMS"].filter(Boolean) : [];
      const failed = n ? [["Email", n.email], ["SMS", n.sms]].filter(([, x]) => x && !x.sent).map(([k, x]) => `${k}: ${x.error || "not sent"}`) : [];
      setNote(n ? `Confirmed. ${sentTo.length ? `Patient notified by ${sentTo.join(" and ")}.` : "Patient sees it on their Appointments page."}${failed.length ? ` ${failed.join(" · ")}` : ""}` : "Saved. The patient can see the update on their dashboard.");
      await load(); onChanged && onChanged();
    } catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  };
  if (err && !d) return <section className="panel"><button className="btn" onClick={onBack}>← All appointments</button><p role="alert" style={{ color: "var(--crit)" }}>{err}</p></section>;
  if (!d || !form) return <section className="panel"><p className="muted">Loading patient…</p></section>;
  const p = d.patient, a = d.appointment, snap = a.patient_snapshot || {};
  const openReport = (r, download) => openProtectedFile(`${base}/doctor/appointments/${appointmentId}/reports/${r.id}/file`, r.file_name, download).catch(e => setErr(e.message));
  const reportList = (list, emptyText) => !list.length ? <p className="small muted">{emptyText}</p> : <div style={{ display: "grid", gap: 8 }}>{list.map(r => <div key={r.id} style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", alignItems: "center", border: "1px solid var(--line)", borderRadius: 10, padding: 10 }}>
    <div><b>{r.title}</b> <span className="chip">{r.category}</span><div className="small muted">{r.report_date ? fmtDate(r.report_date) : `Uploaded ${fmtDate(r.uploaded_at)}`} · {fmtSize(r.size_bytes)}{r.notes ? ` · ${r.notes}` : ""}</div></div>
    <div className="row"><button className="btn" onClick={() => openReport(r, false)}>View</button><button className="btn" onClick={() => openReport(r, true)}>Download</button></div></div>)}</div>;
  const tabs = [["consult", "Consultation"], ["overview", "Profile"], ["history", "Medical history"], ["reports", "Reports", d.reports.length], ["labs", "Labs & investigations", d.lab_reports.length + d.investigations.length], ["rx", "Prescriptions", d.prescriptions.length], ["appts", "Appointments", d.history.length]];

  return <div style={{ display: "grid", gap: 16, gridTemplateColumns: "minmax(0,1fr)" }}>
    <section className="panel" style={{ margin: 0 }}>
      <button className="btn" onClick={onBack} style={{ marginBottom: 12 }}>← All appointments</button>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div><p className="n" style={{ margin: 0 }}>PATIENT PROFILE</p><h2 className="ph2" style={{ margin: "6px 0 2px" }}>{p.name}</h2>
          <p className="small muted" style={{ margin: 0 }}>{[p.age != null && `${p.age} yrs`, p.gender, p.blood_group && `Blood group ${p.blood_group}`].filter(Boolean).join(" · ") || "Age and gender not provided"}</p>
          <p className="small" style={{ margin: "6px 0 0" }}>ABHA: {p.abha ? <b style={{ fontFamily: "ui-monospace, monospace" }}>{p.abha.abha_number || p.abha.abha_address}</b> : <span className="muted">{p.abha_status}</span>}{p.abha && <IdBadge verified={p.abha.verified} />}</p></div>
        <div style={{ textAlign: "right" }}><StatusChip s={a.status} /><div className="small" style={{ marginTop: 6 }}><b>{fmtDate(a.appointment_date)}, {a.appointment_time}</b></div>
          <div className="small muted">{a.reason || "No reason given"}</div></div>
      </div>
      {splitLines(p.allergies).length > 0 && <p style={{ margin: "12px 0 0", padding: "8px 12px", borderRadius: 10, border: "1px solid var(--crit)", color: "var(--crit)" }}><b>Allergies:</b> {splitLines(p.allergies).join(", ")}</p>}
    </section>
    <Tabs label="Patient sections" value={tab} onChange={setTab} tabs={tabs} />

    {tab === "consult" && <ConfirmAppointmentPanel key={a.id} base={base} a={a} onDone={async () => { await load(); onChanged && onChanged(); }} />}
    {tab === "consult" && <section className="panel" style={{ margin: 0, display: "grid", gap: 14 }}>
      <div className="grid2" style={{ gap: 14 }}>
        <div><p className="n" style={{ margin: 0 }}>REASON FOR CONSULTATION</p><p style={{ margin: "6px 0 0" }}>{a.reason || "—"}</p>
          {(a.symptoms || snap.current_symptoms) && <><p className="n" style={{ margin: "12px 0 0" }}>SYMPTOMS</p><p style={{ margin: "6px 0 0", whiteSpace: "pre-wrap" }}>{a.symptoms || snap.current_symptoms}</p></>}</div>
        <div><p className="n" style={{ margin: 0 }}>AT A GLANCE</p>
          <InfoRow label="Conditions">{splitLines(p.existing_conditions).join(", ") || null}</InfoRow>
          <InfoRow label="Medications">{splitLines(p.medications).join(", ") || null}</InfoRow>
          <InfoRow label="Reports">{d.reports.length ? `${d.reports.length} on file` : "None uploaded"}</InfoRow></div>
      </div>
      <div className="field" style={{ margin: 0 }}><label className="fl" htmlFor="dc-status">Appointment status</label>
        <select id="dc-status" className="f" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))} style={{ maxWidth: 260 }}>{APPT_STATUSES.map(s => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select></div>
      <div className="field" style={{ margin: 0 }}><label className="fl" htmlFor="dc-dx">Diagnosis</label><input id="dc-dx" className="f" value={form.diagnosis} onChange={e => setForm(f => ({ ...f, diagnosis: e.target.value }))} placeholder="e.g. Tension-type headache" /></div>
      <div className="field" style={{ margin: 0 }}><span className="fl">Prescription</span><PrescriptionEditor rows={form.prescription} onChange={rx => setForm(f => ({ ...f, prescription: rx }))} /></div>
      <div className="field" style={{ margin: 0 }}><label className="fl" htmlFor="dc-tests">Tests advised</label><input id="dc-tests" className="f" value={form.investigations} onChange={e => setForm(f => ({ ...f, investigations: e.target.value }))} placeholder="e.g. CBC, TSH" /></div>
      <div className="field" style={{ margin: 0 }}><label className="fl" htmlFor="dc-notes">Consultation notes</label><textarea id="dc-notes" className="f" rows="4" value={form.consultation_notes} onChange={e => setForm(f => ({ ...f, consultation_notes: e.target.value }))} placeholder="Findings and advice. The patient can read these notes." /></div>
      <div className="field" style={{ margin: 0 }}><label className="fl" htmlFor="dc-fu">Follow-up</label><input id="dc-fu" className="f" value={form.follow_up} onChange={e => setForm(f => ({ ...f, follow_up: e.target.value }))} placeholder="e.g. Review in 2 weeks with reports" /></div>
      {err && <p role="alert" style={{ color: "var(--crit)", margin: 0 }}>{err}</p>}
      {note && <p role="status" style={{ color: "var(--ok)", margin: 0 }}>{note}</p>}
      <div className="row">
        <button className="btn pri" onClick={() => save()} disabled={busy}>{busy ? "Saving…" : "Save consultation"}</button>
        {a.status !== "completed" && <button className="btn" onClick={() => save({ status: "completed" })} disabled={busy}>Save & mark completed</button>}
      </div>
    </section>}

    {tab === "overview" && <section className="panel" style={{ margin: 0 }}><div className="grid2" style={{ gap: 20 }}>
      <div><p className="n">PERSONAL & DEMOGRAPHIC</p>
        <InfoRow label="Name">{p.name}</InfoRow><InfoRow label="Date of birth">{p.date_of_birth ? fmtDate(p.date_of_birth) : null}</InfoRow><InfoRow label="Age">{p.age}</InfoRow>
        <InfoRow label="Gender">{p.gender}</InfoRow><InfoRow label="Blood group">{p.blood_group}</InfoRow>
        <InfoRow label="Height / weight">{[p.height_cm && `${p.height_cm} cm`, p.weight_kg && `${p.weight_kg} kg`].filter(Boolean).join(" / ") || null}</InfoRow>
        <InfoRow label="ABHA">{p.abha ? `${p.abha.abha_number || ""}${p.abha.abha_address ? ` ${p.abha.abha_address}` : ""} (${p.abha.status})` : p.abha_status}</InfoRow></div>
      <div><p className="n">CONTACT</p>
        <InfoRow label="Phone">{p.phone ? <a href={`tel:${String(p.phone).replace(/[^\d+]/g, "")}`}>{p.phone}</a> : null}</InfoRow>
        <InfoRow label="Email">{p.contact_email || p.account_email}</InfoRow><InfoRow label="Address">{p.address}</InfoRow><InfoRow label="Emergency contact">{p.emergency_contact}</InfoRow>
        <InfoRow label="Lifestyle">{p.lifestyle}</InfoRow><InfoRow label="Patient's note">{p.notes_for_doctor}</InfoRow></div>
    </div></section>}

    {tab === "history" && <section className="panel" style={{ margin: 0 }}><div className="grid2" style={{ gap: 20 }}>
      <div><p className="n">EXISTING CONDITIONS</p><InfoList value={p.existing_conditions} /><p className="n" style={{ marginTop: 16 }}>PAST MEDICAL HISTORY</p><InfoList value={p.past_history} />
        <p className="n" style={{ marginTop: 16 }}>SURGERIES / PROCEDURES</p><InfoList value={p.surgeries} /><p className="n" style={{ marginTop: 16 }}>PREVIOUS DIAGNOSES</p><InfoList value={p.previous_diagnoses} /></div>
      <div><p className="n" style={{ color: "var(--crit)" }}>ALLERGIES</p><InfoList value={p.allergies} empty="None recorded" /><p className="n" style={{ marginTop: 16 }}>CURRENT MEDICATIONS</p><InfoList value={p.medications} />
        <p className="n" style={{ marginTop: 16 }}>FAMILY HISTORY</p><InfoList value={p.family_history} /><p className="n" style={{ marginTop: 16 }}>CURRENT SYMPTOMS & CONCERNS</p><InfoList value={[p.current_symptoms, p.concerns].filter(Boolean).join("\n")} /></div>
    </div></section>}

    {tab === "reports" && <section className="panel" style={{ margin: 0 }}><p className="n">UPLOADED MEDICAL REPORTS</p>{reportList(d.reports, "The patient has not uploaded any reports.")}</section>}
    {tab === "labs" && <section className="panel" style={{ margin: 0 }}><p className="n">LAB RESULTS & SCANS</p>{reportList(d.lab_reports, "No blood tests or scans uploaded.")}
      <p className="n" style={{ marginTop: 18 }}>TESTS ADVISED AT EARLIER VISITS</p>
      {d.investigations.length ? <ul style={{ paddingLeft: 18 }}>{d.investigations.map(x => <li key={x.appointment_id}><b>{fmtDate(x.date)}</b>: {x.text}</li>)}</ul> : <p className="small muted">None yet.</p>}</section>}
    {tab === "rx" && <section className="panel" style={{ margin: 0 }}><p className="n">PREVIOUS PRESCRIPTIONS</p>
      {d.prescriptions.length ? d.prescriptions.map(x => <div key={x.appointment_id} style={{ borderTop: "1px solid var(--line)", padding: "10px 0" }}><b>{fmtDate(x.date)}</b> <span className="small muted">{x.doctor_name}{x.diagnosis ? ` · ${x.diagnosis}` : ""}</span>
        <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>{x.items.map((m, i) => <li key={i}><b>{m.medicine}</b> {[m.dose, m.frequency, m.duration, m.instructions].filter(Boolean).join(" · ")}</li>)}</ul></div>)
        : <p className="small muted">No prescriptions issued on AegisCare yet.</p>}
      {splitLines(p.medications).length > 0 && <><p className="n" style={{ marginTop: 16 }}>MEDICINES THE PATIENT REPORTS TAKING</p><InfoList value={p.medications} /></>}</section>}
    {tab === "appts" && <section className="panel" style={{ margin: 0 }}><p className="n">APPOINTMENT HISTORY</p>
      {d.history.map(h => <div key={h.id} style={{ borderTop: "1px solid var(--line)", padding: "10px 0", display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
        <div><b>{fmtDate(h.appointment_date)}, {h.appointment_time}</b> <StatusChip s={h.status} />{h.id === a.id && <span className="small muted"> · this appointment</span>}
          <div className="small muted">{h.reason || "—"}{h.diagnosis ? ` · Diagnosis: ${h.diagnosis}` : ""}</div></div>
        {h.id !== a.id && <button className="btn" onClick={() => onOpenAppointment(h.id)}>Open</button>}</div>)}</section>}
  </div>;
}

function DoctorAppointments({ apiBaseUrl, onHprChange }) {
  const base = apiBase(apiBaseUrl);
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [status, setStatus] = useState("all");
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState(null);
  const load = async () => {
    try { setData(await readJsonOrThrow(await apiFetch(`${base}/doctor/appointments`), "Could not load appointments")); setErr(""); }
    catch (e) { setErr(e.message); }
  };
  // New bookings appear on their own: refresh every 20 seconds while this page is open.
  useEffect(() => { load(); const t = setInterval(load, 20000); return () => clearInterval(t); }, [base]);
  const items = data?.items || [];
  const term = q.trim().toLowerCase();
  const shown = items.filter(i => (status === "all" || i.status === status) && (!term || [i.patient_name, i.reason, i.patient_key].some(v => String(v || "").toLowerCase().includes(term))));
  const patients = Object.values(items.reduce((m, i) => { (m[i.patient_key] = m[i.patient_key] || { ...i, visits: 0 }).visits++; return m; }, {}));

  if (openId) return <div className="page"><DoctorPatientProfile apiBaseUrl={apiBaseUrl} appointmentId={openId} onBack={() => { setOpenId(null); load(); }} onChanged={load} onOpenAppointment={setOpenId} /></div>;
  return <div className="page">
    <PageHead title="My patients" sub="Appointments booked by patients, with their profile, history and reports. You see only patients who booked with you.">
      <button className="btn" onClick={load}>Refresh</button>
    </PageHead>
    <DoctorHprCard apiBaseUrl={apiBaseUrl} onHprChange={onHprChange} />
    {data?.demo_doctor && <p className="small muted" style={{ margin: "0 0 12px" }}>Demo mode: you are also handling the demo doctor's queue, so appointments booked without choosing a doctor appear here.</p>}
    <section className="panel">
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
        <Tabs label="Appointment status" value={status} onChange={setStatus} tabs={[["all", "All", items.length], ...APPT_STATUSES.map(s => [s, STATUS_LABEL[s], data?.counts?.[s] ?? 0])]} />
        <input className="f" type="search" aria-label="Search patients" placeholder="Search patient or reason" value={q} onChange={e => setQ(e.target.value)} style={{ maxWidth: 260 }} />
      </div>
      {err && <p role="alert" style={{ color: "var(--crit)" }}>{err}</p>}
      {!data ? <p className="muted small">Loading…</p> : !shown.length ? <EmptyArt kind="calendar" title={items.length ? "No appointments match" : "No appointments yet"} text="When a patient books an appointment, it appears here automatically." />
        : <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", minWidth: 720 }}>
          <thead><tr className="small muted" style={{ textAlign: "left" }}>{["Patient", "Date & time", "Reason", "Status", "Records", ""].map(h => <th key={h} style={{ padding: "8px 6px" }}>{h}</th>)}</tr></thead>
          <tbody>{shown.map(i => <tr key={i.id} style={{ borderTop: "1px solid var(--line)", verticalAlign: "top" }}>
            <td style={{ padding: "10px 6px" }}><b>{i.patient_name}</b><div className="small muted">{[i.patient_key, i.age != null && `${i.age} yrs`, i.gender].filter(Boolean).join(" · ")}</div>{i.phone && <div className="small">{i.phone}</div>}</td>
            <td style={{ padding: "10px 6px", whiteSpace: "nowrap" }}>{fmtDate(i.appointment_date)}<div className="small muted">{i.appointment_time}</div></td>
            <td style={{ padding: "10px 6px" }} className="small">{i.reason || <span className="muted">—</span>}{i.diagnosis && <div className="muted">Dx: {i.diagnosis}</div>}</td>
            <td style={{ padding: "10px 6px" }}><StatusChip s={i.status} /></td>
            <td style={{ padding: "10px 6px" }} className="small">{i.report_count} report{i.report_count === 1 ? "" : "s"}<div className="muted">ABHA {i.abha_shared ? "shared" : "not shared"}</div></td>
            <td style={{ padding: "10px 6px" }}><button className="btn pri" onClick={() => setOpenId(i.id)}>Open</button></td>
          </tr>)}</tbody></table></div>}
    </section>
    {patients.length > 0 && <section className="panel" style={{ marginTop: 20 }}>
      <p className="n">PATIENTS ({patients.length})</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(min(220px,100%),1fr))", gap: 10 }}>
        {patients.map(pt => <button key={pt.patient_key} type="button" className="btn" style={{ textAlign: "left", display: "block", padding: 12 }} onClick={() => setOpenId(pt.id)}>
          <b>{pt.patient_name}</b><div className="small muted">{[pt.age != null && `${pt.age} yrs`, pt.gender].filter(Boolean).join(" · ") || pt.patient_key} · {pt.visits} appointment{pt.visits === 1 ? "" : "s"}</div>
        </button>)}
      </div>
    </section>}
  </div>;
}


/* ---- small dependency-free pie chart (SVG) ---- */
const PIE_COLORS = ["#6e2232", "#a85a4a", "#141110", "#c9a27a", "#76352e", "#8c7b68"];
function PieChart({ data = [], size = 190, emptyText = "Nothing to show yet" }) {
  const items = data.filter(d => Number(d.value) > 0);
  const total = items.reduce((a, d) => a + Number(d.value), 0);
  const c = size / 2, r = size / 2 - 6;
  let angle = -Math.PI / 2;
  const pt = a => [c + r * Math.cos(a), c + r * Math.sin(a)];
  const slices = items.map((d, i) => {
    const frac = d.value / total, start = angle, end = angle + frac * 2 * Math.PI;
    angle = end;
    const [x1, y1] = pt(start), [x2, y2] = pt(end);
    return {
      ...d, frac, color: d.color || PIE_COLORS[i % PIE_COLORS.length],
      path: `M${c} ${c} L${x1.toFixed(2)} ${y1.toFixed(2)} A${r} ${r} 0 ${frac > 0.5 ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`
    };
  });
  const summary = total ? slices.map(s => `${s.label}: ${s.value}`).join(", ") : emptyText;
  return <div style={{ display: "flex", gap: 24, alignItems: "center", flexWrap: "wrap" }}>
    <svg className="pfx-pie" width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`Pie chart. ${summary}`}>
      {total === 0
        ? <circle cx={c} cy={c} r={r - 7} fill="none" stroke="var(--line)" strokeWidth="14" strokeDasharray="4 6" />
        : slices.length === 1
          ? <circle cx={c} cy={c} r={r} fill={slices[0].color} />
          : slices.map(s => <path key={s.label} className="pfx-slice" style={{ transformOrigin: `${c}px ${c}px` }} d={s.path} fill={s.color} stroke="var(--surface)" strokeWidth="2" />)}
    </svg>
    <div style={{ display: "grid", gap: 8, minWidth: 160 }}>
      {total === 0 ? <span className="small muted">{emptyText}</span>
        : slices.map(s => <div key={s.label} style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <i style={{ width: 12, height: 12, borderRadius: 3, background: s.color, display: "inline-block", flexShrink: 0 }} />
          <span>{s.label}</span>
          <b style={{ marginLeft: "auto", paddingLeft: 12 }}>{s.value} <span className="small muted">({Math.round(s.frac * 100)}%)</span></b>
        </div>)}
    </div>
  </div>;
}

/* ---- separate Appointments page for patients ---- */
function PatientAppointments({ apiBaseUrl = API.baseUrl, go, prefill, clearPrefill, prefs, defaultSpecialty, auth }) {
  const base = String(apiBaseUrl || API.baseUrl).trim().replace(/\/+$/, "");
  const blank = { provider_name: "", specialty: "", appointment_date: "", appointment_time: "", reason: "", symptoms: "", doctor_sub: "", share_abha: false };
  // Step 6: link to a registered AegisCare doctor + per-appointment ABHA consent.
  const [linkedDoctor, setLinkedDoctor] = useState(null);
  const [abhaShareDefault, setAbhaShareDefault] = useState(false);
  const hasAbha = !!auth?.hasAbha;
  useEffect(() => {
    if (!hasAbha) return;
    apiFetch(`${base}/patient/abha`).then(r => r.ok ? r.json() : null).then(d => { if (d?.abha) setAbhaShareDefault(!!d.abha.share_with_doctors); }).catch(() => { });
  }, [base, hasAbha]);
  const [appointments, setAppointments] = useState([]);
  const [apptMessages, setApptMessages] = useState([]);
  const loadMessages = () => apiFetch(`${base}/patient/feedback`).then(r => r.ok ? r.json() : null).then(d => d && setApptMessages(d.items || [])).catch(() => { });
  useEffect(() => { loadMessages(); }, [base]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(() => ({ ...blank, provider_name: prefill?.provider_name || "", specialty: prefill?.specialty || defaultSpecialty || "", appointment_time: TIME_PREF[prefs?.patientTimePref] || "" }));
  const [hospital] = useState(() => prefill ? { name: prefill.provider_name || "", mapsUrl: prefill.maps_url || "", city: prefill.city || "" } : null);
  const [avail, setAvail] = useState(null);
  const [availBusy, setAvailBusy] = useState(false);
  const [availErr, setAvailErr] = useState("");
  const autoChecked = useRef(false);
  const safeUrl = (u) => /^https?:\/\//i.test(u || "") ? u : null;
  const checkAvailability = async (refresh = false) => {
    const nm = form.provider_name.trim();
    if (!nm) { setAvailErr("Enter a doctor or hospital name first."); return; }
    setAvailErr(""); setAvailBusy(true);
    try {
      const res = await apiFetch(`${base}/patient/hospital-availability`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: nm, city: hospital?.city || "", specialty: form.specialty || "", maps_url: hospital && hospital.name === nm ? hospital.mapsUrl : "", refresh }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || `Could not check the hospital (${res.status}).`);
      setAvail(data);
    } catch (err) { setAvailErr(err.message || "Could not check the hospital."); setAvail(null); }
    finally { setAvailBusy(false); }
  };
  const chosenDay = form.appointment_date ? new Date(form.appointment_date + "T00:00:00").toLocaleDateString("en-US", { weekday: "long" }) : "";
  const dayRow = avail?.hours?.find(h => h.day === chosenDay);
  const dayClosed = !!dayRow && /closed/i.test(dayRow.hours);
  const [showBooking, setShowBooking] = useState(!!prefill);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const setField = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const dateLabel = (v) => v ? String(v).slice(0, 10) : "—";
  const pickDoctor = (d) => {
    setLinkedDoctor(d);
    if (d) setForm(f => ({ ...f, doctor_sub: d.doctor_sub, provider_name: d.name || f.provider_name, specialty: d.specialty || f.specialty, share_abha: hasAbha && abhaShareDefault }));
    else setForm(f => ({ ...f, doctor_sub: "", share_abha: false }));
  };
  // Demo: the AegisCare demo doctor is preselected, so every booking reaches a doctor dashboard.
  // A hospital chosen in Find care keeps its name as the place of visit.
  const [defaultDoctor, setDefaultDoctor] = useState(null);
  const [healthMissing, setHealthMissing] = useState([]);
  useEffect(() => {
    apiFetch(`${base}/doctors/default`).then(r => r.ok ? r.json() : null).then(d => {
      if (!d) return;
      setDefaultDoctor(d);
      setLinkedDoctor(cur => cur || d);
      setForm(f => f.doctor_sub ? f : { ...f, doctor_sub: d.doctor_sub, provider_name: f.provider_name || d.name, specialty: f.specialty || d.specialty || "" });
    }).catch(() => { });
    apiFetch(`${base}/patient/health`).then(r => r.ok ? r.json() : null).then(d => {
      const h = d?.health || {};
      setHealthMissing([["full_name", "name"], ["age", "age"], ["gender", "gender"], ["phone", "phone"], ["allergies", "allergies"], ["medications", "medications"]].filter(([k]) => h[k] === undefined || h[k] === null || h[k] === "").map(([, l]) => l));
    }).catch(() => { });
  }, [base]);
  useEffect(() => { setForm(f => f.doctor_sub ? { ...f, share_abha: hasAbha && abhaShareDefault } : f); }, [hasAbha, abhaShareDefault]);
  const cancelAppointment = async (a) => {
    if (!window.confirm("Cancel this appointment?")) return;
    setError("");
    try { await readJsonOrThrow(await apiFetch(`${base}/appointments/${a.id}/cancel`, { method: "POST" }), "Could not cancel the appointment"); await load(); }
    catch (err) { setError(err.message); }
  };
  const toggleApptShare = async (a) => {
    setError("");
    try {
      const d = await readJsonOrThrow(await apiFetch(`${base}/appointments/${a.id}/abha-share`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ share: !a.abha_shared }) }), "Could not update ABHA sharing");
      setAppointments(list => list.map(x => x.id === a.id ? { ...x, abha_shared: d.abha_shared } : x));
    } catch (err) { setError(err.message); }
  };
  const load = async () => {
    try {
      const res = await apiFetch(`${base}/appointments`);
      if (res.ok) { const d = await res.json(); setAppointments(d.items || []); }
    } catch (e) { console.warn("Appointments load failed", e); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); if (prefill && clearPrefill) clearPrefill(); }, [base]);
  useEffect(() => { if (prefs?.patientAutoCheck !== false && prefill?.provider_name && !autoChecked.current) { autoChecked.current = true; checkAvailability(false); } }, []);
  const book = async (e) => {
    e.preventDefault(); setError(""); setNotice("");
    if (!form.provider_name.trim() || !form.appointment_date || !form.appointment_time) { setError("Please enter a doctor/clinic, date, and preferred time."); return; }
    setBusy(true);
    try {
      const res = await apiFetch(`${base}/appointments`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || `Could not save appointment request (${res.status}).`);
      setForm(defaultDoctor ? { ...blank, doctor_sub: defaultDoctor.doctor_sub, provider_name: defaultDoctor.name, specialty: defaultDoctor.specialty || "", share_abha: hasAbha && abhaShareDefault } : blank); setLinkedDoctor(defaultDoctor); setShowBooking(false);
      setNotice(data?.appointment?.doctor_sub ? "Your appointment has been sent to the doctor. You'll see its status and the doctor's notes here." : "Your appointment request has been saved. Please confirm the slot with the hospital using the options above.");
      await load();
    } catch (err) { setError(err.message || "Could not save appointment request."); }
    finally { setBusy(false); }
  };
  return <div className="page">
    <PageHead title="Appointments" sub="Request a visit with a doctor or clinic and keep track of what you've submitted.">
      <button className="btn" onClick={() => go("patient-dashboard")}>← Back to My care</button>
    </PageHead>
    <section className="panel" style={{ marginBottom: 20 }}>
      <p className="n">HOSPITAL AVAILABILITY</p><h2 className="ph2">Check with the hospital</h2>
      <p className="small muted" style={{ lineHeight: 1.6 }}>We look up the hospital's official website, phone and opening hours. Live doctor slots can't be read automatically for most hospitals, so finish booking on their own page or by phone.</p>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 12 }}>
        <button className="btn pri" onClick={() => checkAvailability(false)} disabled={availBusy || !form.provider_name.trim()}>{availBusy ? "Checking the hospital's website…" : "Check availability"}</button>
        {avail && !availBusy && <button className="btn" onClick={() => checkAvailability(true)}>Refresh</button>}
      </div>
      {availBusy && <p className="small muted" style={{ marginTop: 10 }}>This can take up to 30 seconds.</p>}
      {availErr && <p role="alert" style={{ color: "var(--crit)", marginTop: 10 }}>{availErr}</p>}
      {avail && avail.found === false && <p className="small muted" style={{ marginTop: 10 }}>{(avail.warnings || []).join(" ") || "No information found for this hospital."}</p>}
      {avail && avail.found && <div style={{ display: "grid", gap: 16, marginTop: 16 }}>
        <div>
          <b>{avail.hospital?.name}</b>
          {avail.hospital?.address && <div className="small muted">{avail.hospital.address}</div>}
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 10 }}>
            {safeUrl(avail.booking_url) && <a className="btn pri" href={safeUrl(avail.booking_url)} target="_blank" rel="noopener noreferrer">Open hospital booking page ↗</a>}
            {safeUrl(avail.hospital?.website) && <a className="btn" href={safeUrl(avail.hospital.website)} target="_blank" rel="noopener noreferrer">Hospital website ↗</a>}
            {avail.hospital?.phone && <a className="btn" href={"tel:" + avail.hospital.phone.replace(/[^\d+]/g, "")}>Call {avail.hospital.phone}</a>}
            {safeUrl(avail.hospital?.maps_url) && <a className="btn" href={safeUrl(avail.hospital.maps_url)} target="_blank" rel="noopener noreferrer">Google Maps ↗</a>}
          </div>
          {!safeUrl(avail.booking_url) && <p className="small muted" style={{ marginTop: 8 }}>No online booking page was found{avail.hospital?.phone ? " — please call to book." : "."}</p>}
        </div>
        {chosenDay && dayRow && <p role="status" style={{ margin: 0, color: dayClosed ? "var(--crit)" : "var(--good)" }}>{dayClosed ? `Listed as closed on ${chosenDay}. Please choose another date.` : `Listed hours on ${chosenDay}: ${dayRow.hours}. Confirm the doctor's slot with the hospital.`}</p>}
        {avail.hours?.length > 0 && <div><b className="small">Opening hours</b><div className="small muted" style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "2px 16px", marginTop: 6 }}>{avail.hours.map(h => <React.Fragment key={h.day}><span>{h.day}</span><span>{h.hours}</span></React.Fragment>)}</div></div>}
        {avail.timings?.length > 0 && <div><b className="small">OPD timings from the hospital's website</b>{avail.timings.map((t, i) => <div key={i} className="small muted" style={{ marginTop: 4 }}>{t}</div>)}</div>}
        <div><b className="small">Doctors listed on the hospital's website</b>
          {avail.doctors?.length > 0
            ? <div style={{ display: "grid", gap: 4, marginTop: 6 }}>{avail.doctors.map(d => <div key={d.name} className="small"><b>{d.name}</b>{d.detail && <span className="muted"> · {d.detail}</span>}</div>)}
              {!avail.doctors_specialty_filtered && <span className="small muted">Couldn't match these to your specialty, so this is the start of their list.</span>}</div>
            : <p className="small muted" style={{ margin: "6px 0 0" }}>No doctor list could be read automatically.{safeUrl(avail.doctors_url) && <> <a href={safeUrl(avail.doctors_url)} target="_blank" rel="noopener noreferrer">Open their doctors page ↗</a></>}</p>}
        </div>
        {(avail.warnings || []).map((w, i) => <p key={i} className="small" style={{ margin: 0, color: "var(--warn, #e5c07b)" }}>{w}</p>)}
        <p className="small muted" style={{ margin: 0 }}>{avail.cached ? "Saved information from a recent check. Use Refresh for the latest." : "Checked just now."} AegisCare cannot confirm a doctor's slot; the hospital does.</p>
      </div>}
    </section>
    <div className="grid2" style={{ alignItems: "start", marginBottom: 20 }}>
      <section className="panel"><p className="n">BOOKING REQUEST</p><h2 className="ph2">Request an appointment</h2>
        <p className="small muted">Choose a provider from your care search or enter one manually. This saves a request; it does not confirm a real clinic booking.</p>
        {notice && !showBooking && <p role="status" style={{ color: "var(--good)", marginTop: 12 }}>{notice}</p>}
        {error && !showBooking && <p role="alert" style={{ color: "var(--crit)", marginTop: 12 }}>{error}</p>}
        {!showBooking && <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 12 }}>
          <button className="btn pri" onClick={() => { setShowBooking(true); setNotice(""); }}>Start appointment request</button>
          <button className="btn" onClick={() => go("patient-dashboard")}>Find a provider first</button>
        </div>}
        {showBooking && <form onSubmit={book} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(200px,100%),1fr))", gap: 14, marginTop: 18 }}>
          <DoctorPicker base={base} selected={linkedDoctor} onSelect={pickDoctor} />
          <div className="field"><label className="fl" htmlFor="ap-provider">Doctor / clinic name *</label><input id="ap-provider" className="f" value={form.provider_name} onChange={e => setField("provider_name", e.target.value)} required placeholder="e.g. Dr. Priya Sharma" /></div>
          <div className="field"><label className="fl" htmlFor="ap-spec">Specialty</label><input id="ap-spec" className="f" value={form.specialty} onChange={e => setField("specialty", e.target.value)} placeholder="e.g. ENT" /></div>
          <div className="field"><label className="fl" htmlFor="ap-date">Preferred date *</label><input id="ap-date" className="f" type="date" min={new Date().toISOString().slice(0, 10)} value={form.appointment_date} onChange={e => setField("appointment_date", e.target.value)} required /></div>
          <div className="field"><label className="fl" htmlFor="ap-time">Preferred time *</label><input id="ap-time" className="f" type="time" value={form.appointment_time} onChange={e => setField("appointment_time", e.target.value)} required /></div>
          <div className="field" style={{ gridColumn: "1/-1" }}><label className="fl" htmlFor="ap-reason">Reason for visit (optional)</label><textarea id="ap-reason" className="f" rows="3" value={form.reason} onChange={e => setField("reason", e.target.value)} placeholder="What you're experiencing, for how long, and any questions you want answered" /></div>
          <div className="field" style={{ gridColumn: "1/-1" }}><label className="fl" htmlFor="ap-symptoms">Current symptoms (optional)</label><textarea id="ap-symptoms" className="f" rows="2" value={form.symptoms || ""} onChange={e => setField("symptoms", e.target.value)} placeholder="e.g. Fever since Monday, worse at night" /></div>
          {linkedDoctor && <div className="small" style={{ gridColumn: "1/-1", padding: 12, borderRadius: 12, background: "var(--surface-2)" }}>
            {linkedDoctor.name} will receive this request with your name, age, gender, contact details, medical history, medicines, allergies and uploaded reports{form.share_abha ? ", and your ABHA ID" : ""}.
            {healthMissing.length > 0 && <div style={{ marginTop: 6, color: "var(--warn)" }}>Your profile is missing: {healthMissing.join(", ")}. <button type="button" className="btn" style={{ padding: "2px 10px" }} onClick={() => go("patient-records")}>Complete it</button></div>}
          </div>}
          {linkedDoctor && <div className="field" style={{ gridColumn: "1/-1" }}>
            {hasAbha
              ? <label style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                <input type="checkbox" checked={!!form.share_abha} onChange={e => setField("share_abha", e.target.checked)} style={{ marginTop: 3 }} />
                <span>Share my ABHA with this doctor<div className="small muted">Only {linkedDoctor.name} can see it, only for this appointment. You can stop sharing any time.</div></span>
              </label>
              : <span className="small muted">Add your ABHA in Prep & Perk if you'd like to share it with this doctor.</span>}
          </div>}
          {error && <p role="alert" style={{ color: "var(--crit)", gridColumn: "1/-1" }}>{error}</p>}
          <div style={{ gridColumn: "1/-1", display: "flex", gap: 10 }}><button className="btn pri" type="submit" disabled={busy}>{busy ? "Saving…" : "Save appointment request"}</button><button className="btn" type="button" onClick={() => { setShowBooking(false); setError(""); }} disabled={busy}>Cancel</button></div>
        </form>}
      </section>
      <section className="panel"><p className="n">YOUR APPOINTMENTS</p><h2 className="ph2">Recent requests</h2>
        {loading ? <p className="muted small" style={{ marginTop: 12 }}>Loading…</p>
          : appointments.length ? <div style={{ display: "grid", gap: 12, marginTop: 12 }}>{appointments.map((a, ai) => <div key={a.id} className="pfx-item" style={{ "--i": ai, borderTop: "1px solid var(--line)", paddingTop: 12 }}><b>{a.provider_name}</b><div className="small muted">{a.specialty || "Doctor / clinic"} · {dateLabel(a.appointment_date)} · {a.appointment_time}</div><StatusChip s={a.status} /><ApptTrack status={a.status} />{a.reason && <p className="small muted">{a.reason}</p>}<DoctorUpdate a={a} />{a.doctor_sub && <LinkedDoctorProfile base={base} doctorSub={a.doctor_sub} />}<AppointmentMessages base={base} a={a} items={apptMessages} onSent={loadMessages} />{["pending", "confirmed", "requested"].includes(a.status) && <button type="button" className="btn" style={{ padding: "2px 10px", marginTop: 6 }} onClick={() => cancelAppointment(a)}>Cancel appointment</button>}{a.doctor_sub && <div className="small" style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginTop: 6 }}><span className="muted">{a.abha_shared ? "ABHA shared with this doctor" : "ABHA not shared"}</span>{(a.abha_shared || hasAbha) && <button type="button" className="btn" style={{ padding: "2px 10px" }} onClick={() => toggleApptShare(a)}>{a.abha_shared ? "Stop sharing" : "Share ABHA"}</button>}</div>}</div>)}</div>
            : <EmptyArt kind="calendar" title="No appointment requests yet" text="Choose a hospital from Find care to send your first request." />}
      </section>
    </div>
  </div>;
}

/* ---- "Popular for you" + creative health tips, driven by the patient's usual type of care ---- */
const CARE_TIPS = {
  "Dentist": { habit: "Brushed morning and night", tips: [
    { e: "music", h: "Brush to a two-minute playlist", b: "Hum a favourite song through twice, about two minutes, every morning and night. Short brushing misses more than you think." },
    { e: "sparkle", h: "Floss is a daily date", b: "Your brush can't reach the tight gaps between teeth. Floss or use tiny interdental brushes once a day." },
    { e: "cup", h: "Sip less, not longer", b: "Sugary or fizzy drinks all day keep teeth under attack. Have them with meals and chase them with water." },
    { e: "tooth", h: "Retire your brush", b: "Swap your brush head every three months, or sooner once the bristles splay out like a tired paintbrush." },
    { e: "drop", h: "Spit, don't rinse", b: "After brushing, spit out the foam but skip the big rinse so the fluoride keeps protecting your teeth." },
  ] },
  "General Physician": { habit: "Drank enough water and moved", tips: [
    { e: "drop", h: "Pale-gold is the goal", b: "Pale yellow urine is a handy sign you're drinking enough. Keep a bottle where you can see it." },
    { e: "leaf", h: "Colour your plate", b: "Aim for several colours of fruit and vegetables each day. Each colour brings different nutrients." },
    { e: "moon", h: "Protect your sleep", b: "Most adults do best on 7 to 9 hours. A steady bedtime does more than one long lie-in." },
    { e: "clipboard", h: "Know your numbers", b: "Blood pressure, blood sugar and weight are worth checking regularly. Ask your doctor how often suits you." },
  ] },
  "ENT": { habit: "Gave my ears a break from loud sound", tips: [
    { e: "music", h: "The 60/60 rule", b: "Keep headphone volume at or below about 60% and take a break after around 60 minutes." },
    { e: "ban", h: "Don't dig, don't poke", b: "Skip cotton buds and sharp objects inside the ear canal. Ears clean themselves." },
    { e: "wind", h: "Gentle nose, one side at a time", b: "Blow one nostril at a time and gently. Forceful blowing can push mucus towards your ears." },
    { e: "chat", h: "Treat your voice like an instrument", b: "Sip water, rest after long talking, and avoid shouting over noise." },
  ] },
  "Ophthalmology": { habit: "Took screen eye-breaks", tips: [
    { e: "eye", h: "20-20-20", b: "Every 20 minutes, look at something 20 feet away for 20 seconds. Your focusing muscles will thank you." },
    { e: "eye", h: "Sunglasses are sunscreen for eyes", b: "Choose lenses that block UV, and wear them on bright days and near water." },
    { e: "shield", h: "Hands off", b: "Rubbing irritates and can spread germs. Use a clean cool compress or lubricating drops if your doctor agrees." },
    { e: "eye", h: "Blink on purpose", b: "We blink less on screens. A slow, full blink now and then keeps eyes comfortable." },
  ] },
  "Dermatology": { habit: "Wore sunscreen", tips: [
    { e: "sun", h: "Sunscreen is the daily armour", b: "Use broad-spectrum SPF 30 or higher, and reapply every two hours outdoors." },
    { e: "drop", h: "Lukewarm, not lava", b: "Very hot showers strip skin oils. Keep them short, then moisturise while skin is still damp." },
    { e: "pin", h: "Map your moles", b: "Once a month, look for new spots or ones that change in size, shape or colour, and show anything unusual to a doctor." },
    { e: "drop", h: "Less is more", b: "A gentle cleanser and a moisturiser beat a long routine of strong products." },
  ] },
  "Cardiology": { habit: "Moved for 30 minutes", tips: [
    { e: "walk", h: "Make your heart sweat a little", b: "Brisk walking for about 150 minutes a week is a classic target. Split it into 10-minute bursts if that's easier." },
    { e: "sparkle", h: "Be salt-savvy", b: "Packaged food hides a lot of salt. Check labels and taste before you add more." },
    { e: "clipboard", h: "Know your pressure", b: "Blood pressure usually has no symptoms. Ask how often you should check it." },
    { e: "ban", h: "Smoke-free is heart-friendly", b: "Stopping smoking is one of the biggest single gifts to your heart, at any age." },
  ] },
  "Gastroenterology": { habit: "Ate slowly and drank water", tips: [
    { e: "food", h: "Chew like a food critic", b: "Slow, well-chewed meals are easier on your stomach and help you notice when you're full." },
    { e: "leaf", h: "Fibre plus water", b: "Fruit, vegetables, pulses and whole grains work best when you drink enough fluid with them." },
    { e: "clock", h: "Keep a meal rhythm", b: "Regular meal times help many digestive systems settle into a pattern." },
    { e: "moon", h: "Dinner, then dusk", b: "Leave a gap of a couple of hours between a heavy meal and lying down." },
  ] },
  "Orthopedics": { habit: "Took stretch breaks", tips: [
    { e: "clock", h: "Stand up every 30 to 60 minutes", b: "Set a timer, stand, roll your shoulders and walk a few steps. Joints like motion." },
    { e: "flame", h: "Warm up before you go", b: "Five minutes of gentle movement before exercise prepares muscles and joints." },
    { e: "cup", h: "Feed your bones", b: "Calcium-rich foods, vitamin D and weight-bearing activity all support bone strength." },
    { e: "check", h: "Ear, shoulder, hip", b: "Imagine a line through your ear, shoulder and hip when you sit or stand. It's a quick posture check." },
  ] },
  "Neurology": { habit: "Slept 7 or more hours", tips: [
    { e: "moon", h: "Sleep is brain maintenance", b: "Regular, sufficient sleep supports memory and mood. Keep the same bedtime when you can." },
    { e: "brain", h: "Cross-train your brain", b: "Learn something new, read, play, or have a proper conversation. Variety keeps the mind active." },
    { e: "shield", h: "Protect your head", b: "Wear a helmet when cycling or riding a two-wheeler, and buckle up in a car." },
    { e: "clipboard", h: "Keep a headache diary", b: "Note when headaches start, what you ate, slept and did. Patterns help your doctor." },
  ] },
  "Pulmonology": { habit: "Did a breathing exercise", tips: [
    { e: "wind", h: "Belly breathing break", b: "Place a hand on your belly and breathe slowly so it rises. A few minutes can ease tension." },
    { e: "ban", h: "Keep the air clean", b: "Avoid smoke, including second-hand smoke, and ventilate indoor spaces." },
    { e: "walk", h: "Grow your lungs' stamina", b: "Regular activity helps your breathing muscles work efficiently." },
    { e: "syringe", h: "Ask about vaccines", b: "Flu and some other vaccines protect your lungs. Ask your doctor which are right for you." },
  ] },
  "Gynecology": { habit: "Moved my body and tracked my cycle", tips: [
    { e: "calendar", h: "Know your normal", b: "Tracking your cycle helps you spot changes early and gives your doctor useful detail." },
    { e: "steth", h: "Ask about screening", b: "Which check-ups you need depends on age and history, so ask your doctor for your schedule." },
    { e: "leaf", h: "Planning a pregnancy?", b: "Talk to your doctor beforehand. They can advise on supplements such as folic acid." },
    { e: "walk", h: "Move gently, often", b: "Regular movement and stretching can ease many period discomforts for some people." },
  ] },
  "Pediatrics": { habit: "Handwashing and a rainbow plate", tips: [
    { e: "syringe", h: "Keep the vaccine calendar", b: "Follow your paediatrician's schedule and keep the vaccination card somewhere safe." },
    { e: "drop", h: "Sing it twice", b: "Washing hands for as long as it takes to sing Happy Birthday twice helps keep germs away." },
    { e: "leaf", h: "Build a rainbow plate", b: "Offer a new colour of fruit or vegetable often. Children may need many tries to accept it." },
    { e: "ban", h: "Screen-free zones", b: "Keep meals and bedtime screen-free so there's room for talk, play and sleep." },
  ] },
  "Urology": { habit: "Drank enough water", tips: [
    { e: "drop", h: "Keep it pale", b: "Drinking enough fluid through the day helps your kidneys and urinary system." },
    { e: "drop", h: "Don't hold it", b: "Go when you need to. Regularly holding on can irritate the bladder." },
    { e: "sparkle", h: "Go easy on salt", b: "A high-salt diet can affect kidney health, so taste before adding more." },
    { e: "flag", h: "Don't wait on warning signs", b: "Blood in the urine, burning or pain deserves a prompt visit to a doctor." },
  ] },
  "Endocrinology": { habit: "Took a walk after a meal", tips: [
    { e: "walk", h: "The after-dinner stroll", b: "A short walk after meals can help your body manage blood sugar." },
    { e: "food", h: "Steady, not spiky", b: "Regular meals with fibre and protein help avoid big swings in energy." },
    { e: "flask", h: "Know your key tests", b: "Ask your doctor which tests, such as HbA1c or thyroid tests, you need and how often." },
    { e: "moon", h: "Sleep is hormonal too", b: "Poor sleep can affect appetite and blood sugar, so protect your rest." },
  ] },
  "Mental Health": { habit: "Did something calming", tips: [
    { e: "box", h: "Box breathing", b: "Breathe in for 4, hold 4, out for 4, hold 4. Repeat a few rounds when you feel wound up." },
    { e: "sun", h: "Daylight and a walk", b: "Morning light and a little movement can lift mood and help sleep." },
    { e: "chat", h: "Text one person", b: "Reach out to one friend or family member today. Small contact counts." },
    { e: "heart", h: "Asking for help is strength", b: "If low mood, worry or stress is affecting daily life, talking to a professional can help. If you feel unsafe, contact local emergency services or a crisis line." },
  ] },
};

const localDayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const popularScore = (h) => (Number(h.averageRating) || 0) * Math.log(2 + (Number(h.ratingCount) || 0));

const SPEC_ICON = { "Dentist": "tooth", "General Physician": "steth", "ENT": "ear", "Ophthalmology": "eye", "Dermatology": "drop", "Cardiology": "heart", "Gastroenterology": "food", "Orthopedics": "bone", "Neurology": "brain", "Pulmonology": "lung", "Gynecology": "leaf", "Pediatrics": "user", "Urology": "drop", "Endocrinology": "check", "Mental Health": "leaf" };
// Cards tinted with hsl(var(--h) …) use only hues from the brand palette
// (amber, olive, terracotta, gold, sage) instead of any random hue (which gave purple/pink cards).
const PALETTE_HUES = [348, 8, 22, 34, 356];
const hueOf = (str) => PALETTE_HUES[[...String(str || "")].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7) % PALETTE_HUES.length];
const SC_CSS = `
.sc-hero{position:relative;overflow:hidden;border-radius:22px;padding:30px;border:1px solid var(--line,#cfc8b8);
  background:radial-gradient(120% 150% at 0% 0%,color-mix(in srgb,var(--brand,#6e2232) 40%,transparent),transparent 60%),
             radial-gradient(90% 120% at 100% 100%,color-mix(in srgb,#a85a4a 28%,transparent),transparent 60%);
  display:flex;align-items:center;justify-content:space-between;gap:24px;flex-wrap:wrap}
.sc-hero h2{margin:6px 0 8px;font-size:clamp(26px,4vw,40px);line-height:1.1}
.sc-float{font-size:92px;line-height:1;animation:scFloat 5s ease-in-out infinite;filter:drop-shadow(0 14px 22px rgba(0,0,0,.35))}
.sc-chips{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}
.sc-chip{padding:6px 12px;border-radius:999px;font-size:13px;font-weight:600;background:color-mix(in srgb,var(--brand,#6e2232) 18%,transparent);border:1px solid color-mix(in srgb,var(--brand,#6e2232) 40%,transparent)}
.sc-title{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin:30px 0 12px;flex-wrap:wrap}
.sc-title h3{margin:0;font-size:22px}
.sc-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(320px,100%),1fr));gap:18px}
.sc-list{display:grid;gap:12px}
.sc-row{position:relative;display:grid;grid-template-columns:auto 1fr;gap:14px;align-items:center;padding:14px;border-radius:16px;border:1px solid var(--line,#cfc8b8);
  background:linear-gradient(145deg,color-mix(in srgb,var(--brand,#6e2232) 10%,transparent),transparent);transition:transform .25s,box-shadow .25s,border-color .25s;animation:scRise .5s both}
.sc-row:hover{transform:translateY(-3px);box-shadow:0 12px 28px rgba(0,0,0,.28);border-color:color-mix(in srgb,var(--brand,#6e2232) 60%,transparent)}
.sc-rank{width:46px;height:46px;border-radius:14px;display:grid;place-items:center;font-size:24px;font-weight:700;background:color-mix(in srgb,var(--brand,#6e2232) 20%,transparent)}
.sc-avatar{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font-weight:700;color:#fff;font-size:16px}
.sc-name{display:flex;justify-content:space-between;gap:8px;align-items:baseline}
.sc-stars{position:relative;display:inline-block;letter-spacing:2px;font-size:15px;line-height:1}
.sc-stars-bg{color:color-mix(in srgb,currentColor 22%,transparent)}
.sc-stars-fg{position:absolute;left:0;top:0;overflow:hidden;white-space:nowrap;color:#f2c14e}
.sc-heat{height:5px;border-radius:99px;background:color-mix(in srgb,currentColor 12%,transparent);margin-top:8px;overflow:hidden}
.sc-heat i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#a85a4a,var(--brand,#6e2232),#35111b);transform-origin:left;animation:scGrow .9s .15s both}
.sc-skel{height:76px;border-radius:16px;background:linear-gradient(100deg,transparent 30%,color-mix(in srgb,currentColor 12%,transparent) 50%,transparent 70%),color-mix(in srgb,currentColor 6%,transparent);background-size:200% 100%;animation:scShimmer 1.3s linear infinite}
.sc-spot{position:relative;display:flex;gap:22px;align-items:center;padding:24px;border-radius:22px;border:1px solid color-mix(in srgb,var(--brand,#6e2232) 50%,transparent);overflow:hidden;
  background:linear-gradient(135deg,color-mix(in srgb,var(--brand,#6e2232) 26%,transparent),color-mix(in srgb,#a85a4a 14%,transparent))}
.sc-spot::after{content:"";position:absolute;inset:-40%;background:conic-gradient(from 0deg,transparent,color-mix(in srgb,var(--brand,#6e2232) 30%,transparent),transparent 30%);animation:scSpin 9s linear infinite;pointer-events:none}
.sc-spot>*{position:relative;z-index:1}
.sc-spot-emoji{font-size:64px;line-height:1;animation:scFloat 4s ease-in-out infinite}
.sc-fade{animation:scFade .5s both}
.sc-flipgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(230px,100%),1fr));gap:16px;margin-top:16px}
.sc-card3d{perspective:900px;height:200px;background:none;border:0;padding:0;cursor:pointer;text-align:left;color:inherit;font:inherit}
.sc-inner{position:relative;width:100%;height:100%;transition:transform .6s cubic-bezier(.2,.8,.2,1);transform-style:preserve-3d}
.sc-card3d.flip .sc-inner{transform:rotateY(180deg)}
.sc-card3d:hover .sc-inner{filter:brightness(1.06)}
.sc-face{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:18px;padding:18px;display:flex;flex-direction:column;justify-content:space-between;
  border:1px solid hsl(var(--h) 60% 60% / .45);background:linear-gradient(150deg,hsl(var(--h) 70% 60% / .26),hsl(var(--h) 70% 45% / .07))}
.sc-back{transform:rotateY(180deg);background:linear-gradient(150deg,hsl(var(--h) 70% 55% / .38),hsl(var(--h) 70% 40% / .12));justify-content:center;gap:8px;font-size:14px;line-height:1.55;overflow:auto}
.sc-emoji{font-size:44px;line-height:1}
.sc-hint{font-size:12px;opacity:.65}
.sc-habit{position:relative;overflow:hidden;display:grid;grid-template-columns:auto 1fr;gap:26px;align-items:center;padding:26px;border-radius:22px;border:1px solid var(--line,#cfc8b8);
  background:linear-gradient(135deg,color-mix(in srgb,#a85a4a 14%,transparent),color-mix(in srgb,var(--brand,#6e2232) 12%,transparent))}
@media(max-width:720px){.sc-habit{grid-template-columns:1fr;justify-items:center;text-align:center}}
.sc-ring{position:relative;width:132px;height:132px}
.sc-ring svg{transform:rotate(-90deg)}
.sc-ring-num{position:absolute;inset:0;display:grid;place-items:center;text-align:center;font-weight:800;font-size:30px;line-height:1}
.sc-ring-num small{display:block;font-size:11px;font-weight:600;opacity:.7;margin-top:2px}
.sc-orbs{display:flex;gap:10px;flex-wrap:wrap;margin:12px 0}
.sc-orb{width:58px;height:70px;border-radius:18px;border:1px solid var(--line,#cfc8b8);background:color-mix(in srgb,currentColor 5%,transparent);color:inherit;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font:inherit;transition:transform .2s,background .3s}
.sc-orb:hover{transform:translateY(-3px)}
.sc-orb .dow{font-size:11px;opacity:.7;text-transform:uppercase;letter-spacing:.5px}
.sc-orb .num{font-size:18px;font-weight:700}
.sc-orb.today{outline:2px solid var(--brand,#6e2232);outline-offset:2px;animation:scPulse 2s ease-in-out infinite}
.sc-orb.on{background:linear-gradient(145deg,#a85a4a,var(--brand,#6e2232));color:#f7f1e8;border-color:transparent}
.sc-orb.on .num{animation:scPop .4s both}
.sc-badges{display:flex;gap:10px;flex-wrap:wrap;margin-top:6px}
.sc-badge{display:flex;align-items:center;gap:8px;padding:8px 12px;border-radius:14px;font-size:13px;font-weight:600;border:1px dashed var(--line,#cfc8b8);opacity:.45;filter:grayscale(1)}
.sc-badge.on{opacity:1;filter:none;border:1px solid color-mix(in srgb,#f2c14e 70%,transparent);background:color-mix(in srgb,#f2c14e 16%,transparent);animation:scPop .5s both}
.sc-confetti{position:absolute;left:50%;top:40%;pointer-events:none}
.sc-confetti i{position:absolute;width:8px;height:13px;border-radius:2px;opacity:0;animation:scConf 1.7s ease-out var(--d) forwards}
@keyframes scFloat{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-12px) rotate(4deg)}}
@keyframes scRise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@keyframes scGrow{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes scShimmer{from{background-position:200% 0}to{background-position:-200% 0}}
@keyframes scSpin{to{transform:rotate(360deg)}}
@keyframes scFade{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes scPulse{0%,100%{outline-color:var(--brand,#6e2232)}50%{outline-color:transparent}}
@keyframes scPop{0%{transform:scale(.4)}70%{transform:scale(1.25)}100%{transform:scale(1)}}
@keyframes scConf{0%{opacity:1;transform:translate(0,0) rotate(0)}100%{opacity:0;transform:translate(var(--x),calc(var(--y) + 280px)) rotate(var(--r))}}
@media (prefers-reduced-motion:reduce){.sc-float,.sc-spot-emoji,.sc-spot::after,.sc-orb.today,.sc-row,.sc-heat i,.sc-skel,.sc-confetti i{animation:none!important}.sc-inner{transition:none}}
`;

function StarMeter({ value }) {
  const pct = Math.max(0, Math.min(5, Number(value) || 0)) / 5 * 100;
  return <span className="sc-stars" role="img" aria-label={`${Number(value || 0).toFixed(1)} out of 5`}><span className="sc-stars-bg">★★★★★</span><span className="sc-stars-fg" style={{ width: pct + "%" }}>★★★★★</span></span>;
}

function SpecialtyCare({ spec, city, base, chooseHospital, go }) {
  const info = CARE_TIPS[spec];
  const [hospitals, setHospitals] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loadingH, setLoadingH] = useState(false);
  const [loadingD, setLoadingD] = useState(false);
  const [done, setDone] = useState(() => { try { return JSON.parse(localStorage.getItem(`aegiscare_habit_${spec}`) || "[]"); } catch (e) { return []; } });
  const tipCount = (info?.tips || []).length;
  const todayIdx = Math.floor((new Date() - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
  const [tipIdx, setTipIdx] = useState(tipCount ? todayIdx % tipCount : 0);
  const [flipped, setFlipped] = useState({});
  const [burst, setBurst] = useState(false);
  const confetti = useMemo(() => Array.from({ length: 32 }, () => ({ x: (Math.random() - 0.5) * 560, y: -(140 + Math.random() * 220), r: Math.random() * 720, d: Math.random() * 0.35, h: Math.floor(Math.random() * 360) })), []);

  useEffect(() => {
    if (!spec || !city) return;
    const cacheKey = `aegiscare_popular_${spec}_${city.toLowerCase()}`;
    try {
      const c = JSON.parse(sessionStorage.getItem(cacheKey) || "null");
      if (c && Date.now() - c.t < 30 * 60 * 1000) { setHospitals(c.h || []); setDoctors(c.d || []); return; }
    } catch (e) { }
    let live = true;
    const opts = { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ specialty: spec, city, max_results: 8 }) };
    const got = { h: null, d: null };
    const save = () => { if (got.h && got.d) { try { sessionStorage.setItem(cacheKey, JSON.stringify({ t: Date.now(), h: got.h, d: got.d })); } catch (e) { } } };
    setLoadingH(true); setLoadingD(true);
    (async () => {
      try {
        const res = await apiFetch(`${base}/patient/hospital-search`, opts);
        const data = res.ok ? await res.json() : {};
        const list = (Array.isArray(data.hospitals) ? data.hospitals : []).sort((a, b) => popularScore(b) - popularScore(a)).slice(0, 6);
        if (live) setHospitals(list);
        got.h = list; save();
      } catch (e) { console.warn("Popular hospitals failed", e); }
      finally { if (live) setLoadingH(false); }
    })();
    (async () => {
      try {
        const res = await apiFetch(`${base}/patient/popular-doctors`, opts);
        const data = res.ok ? await res.json() : {};
        const list = (Array.isArray(data.doctors) ? data.doctors : []).slice(0, 6);
        if (live) setDoctors(list);
        got.d = list; save();
      } catch (e) { console.warn("Popular doctors failed", e); }
      finally { if (live) setLoadingD(false); }
    })();
    return () => { live = false; };
  }, [spec, city, base]);

  if (!spec) return <section style={{ marginBottom: 20 }}>
    <style>{SC_CSS}</style>
    <div className="sc-hero">
      <div style={{ maxWidth: 560 }}>
        <p className="n">POPULAR FOR YOU</p>
        <h2>Make this page yours</h2>
        <p className="muted" style={{ lineHeight: 1.65 }}>Pick your usual type of care, such as Dentist, in Settings. We'll bring you popular doctors and hospitals near you, daily health tips and a habit streak to keep you going.</p>
        <button className="btn pri" style={{ marginTop: 8 }} onClick={() => go("settings")}>Choose my care type</button>
      </div>
      <div className="sc-float" aria-hidden="true"><Gl n="compass" /></div>
    </div>
  </section>;

  const tips = info?.tips || [];
  const tip = tips.length ? tips[tipIdx % tips.length] : null;
  const last7 = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return d; });
  const todayKey = localDayKey(new Date());
  const weekCount = last7.filter(d => done.includes(localDayKey(d))).length;
  const toggleDay = (key) => {
    const adding = !done.includes(key);
    const next = adding ? [...done, key] : done.filter(k => k !== key);
    setDone(next);
    try { localStorage.setItem(`aegiscare_habit_${spec}`, JSON.stringify(next.slice(-60))); } catch (e) { }
    if (adding && last7.filter(d => next.includes(localDayKey(d))).length === 7) { setBurst(true); setTimeout(() => setBurst(false), 2400); }
  };
  let streak = 0;
  { const d = new Date(); if (!done.includes(localDayKey(d))) d.setDate(d.getDate() - 1); while (done.includes(localDayKey(d))) { streak++; d.setDate(d.getDate() - 1); } }
  const maxScoreH = Math.max(1, ...hospitals.map(popularScore));
  const MEDAL_TONE = ["#c9a227", "#9aa3ad", "#b0713b"];
  const medal = (i) => i < 3 ? <span style={{ color: MEDAL_TONE[i] }}><Gl n="medal" /></span> : `#${i + 1}`;
  const C = 2 * Math.PI * 50;

  return <section style={{ marginBottom: 20 }}>
    <style>{SC_CSS}</style>

    <div className="sc-hero">
      <div style={{ flex: "1 1 360px" }}>
        <p className="n">POPULAR FOR YOU</p>
        <h2>Your {spec} corner</h2>
        <p className="muted" style={{ margin: 0, lineHeight: 1.6, maxWidth: 560 }}>{city ? `Popular care near ${city}, ` : ""}plus tiny habits that make a big difference. Updated every time you visit.</p>
        <div className="sc-chips">
          {city && <span className="sc-chip"><Gl n="pin" /> {city}</span>}
          <span className="sc-chip"><Gl n="hospital" /> {hospitals.length} place{hospitals.length === 1 ? "" : "s"}</span>
          <span className="sc-chip"><Gl n="steth" /> {doctors.length} doctor{doctors.length === 1 ? "" : "s"}</span>
          <span className="sc-chip">{streak > 0 ? <><Gl n="flame" /> {streak}-day streak</> : <><Gl n="leaf" /> Start your streak</>}</span>
        </div>
      </div>
      <div className="sc-float" aria-hidden="true"><Gl n={SPEC_ICON[spec] || "steth"} /></div>
    </div>

    {!city && <p className="small muted" style={{ marginTop: 14 }}>Add your city to see places near you. <button className="btn" onClick={() => { const el = document.getElementById("care-profile"); if (el) { el.scrollIntoView({ behavior: "smooth", block: "center" }); setTimeout(() => document.getElementById("pg-city")?.focus(), 400); } else go("settings"); }}>Add my city</button></p>}

    {city && <>
      <div className="sc-title"><h3><Gl n="trophy" /> Popular near you</h3><span className="small muted">Ranked by rating and how many people rated</span></div>
      <div className="sc-cols">
        <div>
          <b>Hospitals and clinics</b>
          <div className="sc-list" style={{ marginTop: 10 }}>
            {loadingH && [0, 1, 2].map(i => <div key={i} className="sc-skel" />)}
            {loadingH && <span className="small muted">Finding popular places in {city}… this can take up to 30 seconds the first time.</span>}
            {!loadingH && hospitals.length === 0 && <span className="small muted">No places found for this area yet.</span>}
            {hospitals.map((h, i) => <div key={h.name} className="sc-row" style={{ animationDelay: `${i * 70}ms` }}>
              <div className="sc-rank" aria-label={`Rank ${i + 1}`}>{medal(i)}</div>
              <div>
                <div className="sc-name"><b>{h.name}</b>{i === 0 && <span className="sc-chip" style={{ padding: "2px 8px", fontSize: 11 }}><Gl n="flame" /> Trending</span>}</div>
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginTop: 4 }}>
                  {h.averageRating != null && <><StarMeter value={h.averageRating} /><b>{Number(h.averageRating).toFixed(1)}</b></>}
                  <span className="small muted">{h.ratingCount ? `${h.ratingCount} rating${h.ratingCount === 1 ? "" : "s"} · ` : ""}{h.source && h.source !== "database" ? "Google Maps" : "AegisCare reviews"}</span>
                </div>
                <div className="small muted">{h.location || city}</div>
                <div className="sc-heat" aria-hidden="true"><i style={{ width: Math.max(8, popularScore(h) / maxScoreH * 100) + "%" }} /></div>
                <button className="btn" style={{ marginTop: 10 }} onClick={() => chooseHospital(h)}>Request appointment →</button>
              </div>
            </div>)}
          </div>
        </div>
        <div>
          <b>Doctors patients rate well</b>
          <div className="sc-list" style={{ marginTop: 10 }}>
            {loadingD && [0, 1, 2].map(i => <div key={i} className="sc-skel" />)}
            {!loadingD && doctors.length === 0 && <span className="small muted">No doctors with patient feedback in our reviews for this area yet.</span>}
            {doctors.map((d, i) => {
              const hue = hueOf(d.name);
              const initials = d.name.replace(/^Dr\.?\s+/i, "").split(/\s+/).slice(0, 2).map(w => w[0]).join("").toUpperCase();
              return <div key={d.name + d.hospital} className="sc-row" style={{ animationDelay: `${i * 70}ms` }}>
                <div className="sc-avatar" style={{ background: `linear-gradient(135deg,hsl(${hue} 70% 55%),hsl(${(hue + 50) % 360} 70% 45%))` }} aria-hidden="true">{initials}</div>
                <div>
                  <div className="sc-name"><b>{d.name}</b>{i === 0 && <span className="sc-chip" style={{ padding: "2px 8px", fontSize: 11 }}><Gl n="star" /> Top rated</span>}</div>
                  <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginTop: 4 }}>
                    {d.averageRating != null && <><StarMeter value={d.averageRating} /><b>{Number(d.averageRating).toFixed(1)}</b></>}
                    <span className="small muted">{d.reviewCount} review{d.reviewCount === 1 ? "" : "s"}</span>
                  </div>
                  <div className="small muted">{d.hospital || "Hospital not listed"}{d.location ? ` · ${d.location}` : ""}</div>
                  {d.hospital && <button className="btn" style={{ marginTop: 10 }} onClick={() => chooseHospital({ name: d.hospital, specialties: [spec], mapsUrl: "" })}>Request at {d.hospital} →</button>}
                </div>
              </div>;
            })}
          </div>
        </div>
      </div>
    </>}

    {tips.length > 0 && <>
      <div className="sc-title"><h3><Gl n="bulb" /> Tip of the moment</h3><button className="btn" onClick={() => setTipIdx(i => (i + 1) % tips.length)}>Surprise me ↻</button></div>
      {tip && <div className="sc-spot">
        <div className="sc-spot-emoji" aria-hidden="true"><Gl n={tip.e} /></div>
        <div key={tipIdx} className="sc-fade"><div className="small muted">{tipIdx % tips.length === todayIdx % tips.length ? "TODAY'S PICK" : "TIP"} · {spec.toUpperCase()}</div><b style={{ fontSize: 22 }}>{tip.h}</b><p className="muted" style={{ margin: "6px 0 0", lineHeight: 1.65 }}>{tip.b}</p></div>
      </div>}

      <div className="sc-title"><h3><Gl n="sparkle" /> Flip a card</h3><span className="small muted">Tap to reveal the tip</span></div>
      <div className="sc-flipgrid">
        {tips.map((t, i) => <button key={t.h} className={"sc-card3d" + (flipped[i] ? " flip" : "")} style={{ "--h": hueOf(t.h) }} aria-pressed={!!flipped[i]} aria-label={`${t.h}. Tap to ${flipped[i] ? "hide" : "show"} the tip`} onClick={() => setFlipped(f => ({ ...f, [i]: !f[i] }))}>
          <span className="sc-inner">
            <span className="sc-face"><span className="sc-emoji" aria-hidden="true"><Gl n={t.e} /></span><span><b style={{ fontSize: 17 }}>{t.h}</b><br /><span className="sc-hint">Tap to flip ↻</span></span></span>
            <span className="sc-face sc-back"><b>{t.h}</b><span>{t.b}</span></span>
          </span>
        </button>)}
      </div>

      <div className="sc-title"><h3><Gl n="flame" /> Habit streak</h3><span className="small muted">Saved on this device</span></div>
      <div className="sc-habit">
        {burst && <div className="sc-confetti" aria-hidden="true">{confetti.map((p, i) => <i key={i} style={{ "--x": p.x + "px", "--y": p.y + "px", "--r": p.r + "deg", "--d": p.d + "s", background: `hsl(${p.h} 85% 60%)` }} />)}</div>}
        <div className="sc-ring" role="img" aria-label={`${weekCount} of 7 days done this week`}>
          <svg width="132" height="132" viewBox="0 0 132 132"><circle cx="66" cy="66" r="50" fill="none" stroke="currentColor" strokeOpacity=".12" strokeWidth="12" /><circle cx="66" cy="66" r="50" fill="none" stroke="url(#scg)" strokeWidth="12" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - weekCount / 7)} style={{ transition: "stroke-dashoffset .8s cubic-bezier(.2,.8,.2,1)" }} /><defs><linearGradient id="scg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#a85a4a" /><stop offset="100%" stopColor="#6e2232" /></linearGradient></defs></svg>
          <div className="sc-ring-num"><span>{weekCount}/7<small>this week</small></span></div>
        </div>
        <div>
          <b style={{ fontSize: 18 }}>{info.habit}</b>
          <div className="small muted">{weekCount === 7 ? "Perfect week! You're a champion." : streak > 0 ? `${streak}-day streak. Keep it going!` : "Tap a day when you've done it and watch the ring fill."}</div>
          <div className="sc-orbs">
            {last7.map(d => { const k = localDayKey(d); const on = done.includes(k); return <button key={k} className={"sc-orb" + (on ? " on" : "") + (k === todayKey ? " today" : "")} aria-pressed={on} aria-label={`${d.toDateString()}${on ? ", done" : ""}`} onClick={() => toggleDay(k)}><span className="dow">{d.toLocaleDateString("en-US", { weekday: "short" })}</span><span className="num">{on ? "✓" : d.getDate()}</span></button>; })}
          </div>
          <div className="sc-badges">
            <span className={"sc-badge" + (weekCount >= 3 ? " on" : "")}><Gl n="leaf" /> Spark · 3 days</span>
            <span className={"sc-badge" + (weekCount >= 5 ? " on" : "")}><Gl n="sparkle" /> Glow · 5 days</span>
            <span className={"sc-badge" + (weekCount >= 7 ? " on" : "")}><Gl n="medal" /> Champion · 7 days</span>
          </div>
        </div>
      </div>
      <p className="small muted" style={{ marginTop: 14 }}>General wellbeing tips, not medical advice. Talk to a doctor about anything that worries you.</p>
    </>}
  </section>;
}

function PatientDashboard({ auth, apiBaseUrl = API.baseUrl, go, onChooseProvider, prefs, onAbhaChange }) {
  const stored = (() => { try { return JSON.parse(sessionStorage.getItem("aegiscare_care_search") || "null") || {}; } catch (_) { return {}; } })();
  const base = String(apiBaseUrl || API.baseUrl).trim().replace(/\/+$/, "");
  const [appointments, setAppointments] = useState([]);
  const [usage, setUsage] = useState({ try_it_count: 0, appointment_requests: 0 });
  const [symptom, setSymptom] = useState(stored.symptom || "");
  const [city, setCity] = useState(auth?.profile?.city || "");
  const [careBusy, setCareBusy] = useState(false);
  const [careError, setCareError] = useState("");
  const [careNote, setCareNote] = useState(stored.note || "");
  const [careResults, setCareResults] = useState(Array.isArray(stored.results) ? stored.results : []);
  const [careSearched, setCareSearched] = useState(!!stored.searched);
  const [careUrgent, setCareUrgent] = useState(!!stored.urgent);
  const [prepTopic, setPrepTopic] = useState(stored.prepTopic || "");
  const [careSources, setCareSources] = useState({ database: 0, google: 0 });
  const [selectedHospital, setSelectedHospital] = useState(null);
  const [activeTab, setActiveTab] = useState("find");
  useEffect(() => {
    try { sessionStorage.setItem("aegiscare_care_search", JSON.stringify({ results: careResults, searched: careSearched, note: careNote, symptom, urgent: careUrgent, prepTopic })); } catch (_) { }
  }, [careResults, careSearched, careNote, symptom, careUrgent, prepTopic]);
  const refresh = async () => {
    try {
      const [a, u] = await Promise.all([
        apiFetch(`${base}/appointments`),
        apiFetch(`${base}/usage`)
      ]);
      if (a.ok) { const d = await a.json(); setAppointments(d.items || []); }
      if (u.ok) setUsage(await u.json());
    } catch (e) { console.warn("Patient dashboard refresh failed", e); }
  };
  useEffect(() => { refresh(); }, [base]);
  const startTryIt = async () => {
    try { await apiFetch(`${base}/usage/try-it`, { method: "POST" }); await refresh(); } catch (e) { console.warn("Usage tracking failed", e); }
    go("try");
  };
  // Local keyword fallback, used only if the LLM symptom-triage endpoint
  // is unavailable (no GROQ_API_KEY, network issue, etc).
  const guessSpecialtyLocally = (text) => {
    const s = text.toLowerCase();
    const specialtyMap = [
      [/ear|hearing|earache|ear pain|tinnitus/, "ENT (Ear, Nose and Throat)"],
      [/tooth|teeth|gum|dental/, "Dentist"],
      [/eye|vision|blurred/, "Ophthalmology"],
      [/skin|rash|itch|acne/, "Dermatology"],
      [/heart|chest|palpitation/, "Cardiology"],
      [/stomach|abdomen|nausea|digestion/, "Gastroenterology"],
      [/bone|joint|back pain|knee/, "Orthopedics"],
      [/fever|cold|cough|sore throat/, "General Physician"],
      [/mental|anxiety|stress|depress/, "Mental Health Professional"],
      [/pregnan|period|menstrual/, "Gynecology"]
    ];
    const matched = specialtyMap.find(([patterns]) => patterns.some(p => p.test(s)));
    return matched?.[1] || "General Physician";
  };

  // Local DB-only fallback, used only if the merged hospital-search endpoint
  // is unavailable. Groups raw /reviews rows by hospital name client-side.
  const searchHospitalsLocally = async (recommendedSpecialty) => {
    const res = await apiFetch(`${base}/reviews`);
    if (!res.ok) throw new Error(`Could not load review data (${res.status}).`);
    const payload = await res.json();
    const rows = getRows(payload, ["reviews", "results", "items", "data", "rows"]);
    const pick = (obj, keys) => firstValue(obj, keys, "");
    const grouped = new Map();
    rows.forEach((r) => {
      const name = String(pick(r, ["hospital_name", "hospital", "clinic_name", "organization_name", "business_name", "provider_name", "business", "place_name", "name", "organization"]) || "").trim();
      if (!name) return;
      const specialty = String(pick(r, ["specialty", "department", "category", "medical_specialty"]) || "").trim();
      const location = String(pick(r, ["city", "location", "area", "address", "locality"]) || "").trim();
      const text = String(pick(r, ["review_text", "review", "text", "comment", "content", "feedback", "description"]) || "");
      const ratingRaw = pick(r, ["rating", "stars", "review_rating", "score"], null);
      const rating = Number(ratingRaw);
      const sentiment = String(pick(r, ["sentiment", "sentiment_label", "analysis_sentiment", "label"]) || "").toLowerCase();
      const key = name.toLowerCase();
      if (!grouped.has(key)) grouped.set(key, { name, location, specialties: [], ratings: [], reviewCount: 0, positive: 0, negative: 0, snippets: [] });
      const g = grouped.get(key); g.reviewCount++;
      if (location && !g.location) g.location = location;
      if (specialty && !g.specialties.includes(specialty)) g.specialties.push(specialty);
      if (Number.isFinite(rating) && rating > 0 && rating <= 5) g.ratings.push(rating);
      if (/positive|good|recommend|satisfied/.test(sentiment)) g.positive++;
      if (/negative|bad|poor|complaint|dissatisfied/.test(sentiment)) g.negative++;
      if (text && g.snippets.length < 2) g.snippets.push(text.slice(0, 180));
    });
    return [...grouped.values()].map(g => ({ ...g, averageRating: g.ratings.length ? g.ratings.reduce((a, b) => a + b, 0) / g.ratings.length : null, source: "database" }))
      .filter(g => {
        const hay = [g.name, g.location, ...g.specialties, ...g.snippets].join(" ").toLowerCase();
        const cityMatch = !city.trim() || g.location.toLowerCase().includes(city.toLowerCase());
        const specialtyMatch = !g.specialties.length || g.specialties.some(x => x.toLowerCase().includes(recommendedSpecialty.toLowerCase().split(" ")[0]) || recommendedSpecialty.toLowerCase().includes(x.toLowerCase()));
        return cityMatch && (specialtyMatch || hay.includes(recommendedSpecialty.toLowerCase().split(" ")[0]));
      })
      .sort((a, b) => (b.averageRating ?? 0) - (a.averageRating ?? 0) || b.positive - a.positive || b.reviewCount - a.reviewCount).slice(0, 8);
  };

  const careSearch = async (e) => {
    e?.preventDefault?.();
    setCareError(""); setCareNote(""); setCareResults([]); setSelectedHospital(null); setCareUrgent(false); setCareSources({ database: 0, google: 0 });
    if (!symptom.trim()) { setCareError("Describe what you are experiencing first."); return; }
    setCareBusy(true); setCareSearched(true);

    // Step 1 — understand the symptom. Prefer the LLM triage agent; fall back
    // to the local keyword guesser if that endpoint can't be reached.
    let recommendedSpecialty = "General Physician", triageExplanation = "", urgent = false, usedLocalTriage = false;
    try {
      const res = await apiFetch(`${base}/patient/symptom-triage`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ symptom, city }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || `Symptom triage failed (${res.status}).`);
      recommendedSpecialty = data.specialty || recommendedSpecialty;
      triageExplanation = data.explanation || "";
      urgent = !!data.urgent;
    } catch (_err) {
      usedLocalTriage = true;
      recommendedSpecialty = guessSpecialtyLocally(symptom);
    }
    setCareUrgent(urgent);
    setPrepTopic(prepTopicFor(`${symptom} ${recommendedSpecialty}`));
    recordSearchTopic(symptom, recommendedSpecialty);

    // Step 2 — find hospitals. Prefer the merged database + live Google Maps
    // search; fall back to the local database-only grouping if it's down.
    try {
      let groups = [], dbCount = 0, googleCount = 0, usedLocalHospitals = false, searchWarning = "";
      try {
        const res = await apiFetch(`${base}/patient/hospital-search`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ specialty: recommendedSpecialty, city, max_results: prefs?.patientMaxResults || 8 }) });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.detail || `Hospital search failed (${res.status}).`);
        groups = Array.isArray(data.hospitals) ? data.hospitals : [];
        dbCount = data.database_matches || 0; googleCount = data.google_matches || 0; searchWarning = data.warning || "";
      } catch (_err) {
        usedLocalHospitals = true;
        groups = await searchHospitalsLocally(recommendedSpecialty);
        dbCount = groups.length;
      }
      setCareResults(groups);
      setCareSources({ database: dbCount, google: googleCount });
      const noteParts = [
        triageExplanation || `Based on your description, a ${recommendedSpecialty} may be a useful starting point.`,
        googleCount > 0 ? `${dbCount} shown from AegisCare's own reviews and ${googleCount} added from Google Maps.` : "Shown from AegisCare's own reviews.",
        searchWarning,
        (usedLocalTriage || usedLocalHospitals) ? "(Running in offline/fallback mode — some live lookups were unavailable.)" : "",
      ].filter(Boolean);
      setCareNote(noteParts.join(" "));
      if (!groups.length) setCareError("No matching hospitals were found. Try removing the city filter or check with a local healthcare directory.");
      try { await apiFetch(`${base}/usage/try-it`, { method: "POST" }); await refresh(); } catch (_) { }
    } catch (err) {
      setCareError(err.message || "Could not search for hospitals.");
      setCareNote(`Suggested care type: ${recommendedSpecialty}. This is a general navigation suggestion, not a diagnosis.`);
    } finally { setCareBusy(false); }
  };
  const chooseHospital = (h) => {
    setSelectedHospital(h);
    const prefill = { provider_name: h.name, specialty: (h.specialties && h.specialties[0]) || "", maps_url: h.mapsUrl || "", city: city || "" };
    if (onChooseProvider) onChooseProvider(prefill); else go("patient-appointments");
  };
  const dateLabel = (v) => v ? String(v).slice(0, 10) : "—";
  const tabs = [["find", "Find care"], ["activity", "My activity"]];
  const openTab = (t) => t === "appointments" ? go("patient-appointments") : setActiveTab(t);
  const searchCount = Number(usage.try_it_count || 0);
  const appointmentCount = Number(usage.appointment_requests || appointments.length || 0);
  const latestAppointment = appointments[0] || null;
  const journeyStage = appointmentCount > 0
    ? { eyebrow: "YOUR NEXT STEP", title: "Keep your care plans in one place", body: "Review your saved appointment requests and check the preferred dates you submitted.", cta: "View appointments", tab: "appointments", icon: "✓" }
    : searchCount > 0
      ? { eyebrow: "PICK UP WHERE YOU LEFT OFF", title: "Continue exploring your care options", body: "You’ve started exploring care with AegisCare. Compare the available review data or save a provider by starting an appointment request.", cta: "Find care", tab: "find", icon: "↗" }
      : { eyebrow: "A FRESH START", title: "Your care space, made for you", body: "Start with a care search. AegisCare will look through the provider feedback available in its database and keep your activity together here.", cta: "Start a care search", tab: "find", icon: "✦" };
  return <div className="page">
    <PageHead title="My care" sub="Describe what you need, compare available hospital feedback, and keep your care activity in one place.">
      <button className="btn" onClick={() => go("onboarding")}>Edit profile</button>
    </PageHead>

    <PatientHero name={auth?.name} searchCount={searchCount} appointmentCount={appointmentCount}
      search={{ value: symptom, onChange: setSymptom, busy: careBusy, onSubmit: (e) => { careSearch(e); setActiveTab("find"); setTimeout(() => document.getElementById("care-finder")?.scrollIntoView({ behavior: "smooth", block: "start" }), 250); } }}
      onFind={() => { setActiveTab("find"); window.scrollTo({ top: 0, behavior: "smooth" }); }} onAppointments={() => go("patient-appointments")} onTry={startTryIt} />

      <div className="panel kpis" style={{ marginBottom: 20 }}>
        <div className="kpi"><div className="l">Care searches</div><div className="v"><CountUp value={searchCount} /></div><div className="d">{searchCount === 0 ? "Your first search is one step away" : searchCount === 1 ? "One search started — explore again anytime" : `${searchCount} searches and Try It sessions recorded`}</div></div>
        <div className="kpi"><div className="l">Appointment requests</div><div className="v"><CountUp value={appointmentCount} /></div><div className="d">{appointmentCount === 0 ? "Your requests will appear here" : "Saved to your account"}</div></div>
        <div className="kpi"><div className="l">Your care location</div><div className="v" style={{ fontSize: 20 }}>{auth?.profile?.city || city || "Not set yet"}</div><div className="d">{auth?.profile?.city || city ? "Used to narrow database matches" : "Add a city to make matching more relevant"}</div></div>
      </div>


    <div className="grid2 mycare-pair" style={{ alignItems: "stretch", marginBottom: 20 }}>
      <section className="panel" style={{ margin: 0 }}>
        <span className="n">{journeyStage.eyebrow}</span>
        <h2 className="ph2" style={{ marginTop: 8 }}>{journeyStage.title}</h2>
        <p className="muted" style={{ maxWidth: 650, lineHeight: 1.65, margin: "10px 0 16px" }}>{journeyStage.body}</p>
        <button className="btn pri" onClick={() => openTab(journeyStage.tab)}>{journeyStage.cta} <span aria-hidden="true">↗</span></button>
        {latestAppointment && <div className="rowline" style={{ marginTop: 16 }}><span className="muted">Latest request</span><b>{latestAppointment.provider_name} · {dateLabel(latestAppointment.appointment_date)} · {latestAppointment.status || "requested"}</b></div>}
      </section>
      <div className="mycare-abha"><AbhaCard apiBaseUrl={apiBaseUrl} onAbhaChange={onAbhaChange} /></div>
    </div>

    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 20 }}>
      {tabs.slice(0, 1).map(([key, label]) => <button key={key} className={"btn" + (activeTab === key ? " pri" : "")} onClick={() => setActiveTab(key)}>{label}</button>)}
      <button className="btn" onClick={() => go("patient-appointments")}>Appointments</button>
      {tabs.slice(1).map(([key, label]) => <button key={key} className={"btn" + (activeTab === key ? " pri" : "")} onClick={() => setActiveTab(key)}>{label}</button>)}
      <button className="btn" onClick={startTryIt}>Open full Try It ↗</button>
    </div>

    {activeTab === "find" && <div className="grid2" style={{ alignItems: "start", marginBottom: 20 }}>
      <section className="panel" id="care-finder">
        <p className="n">CARE FINDER</p><h2 className="ph2">What are you experiencing?</h2>
        <p className="muted">Tell us in your own words. AegisCare will suggest a care type and look for matching providers in its available review data.</p>
        <form onSubmit={careSearch} style={{ display: "grid", gap: 12, marginTop: 16 }}>
          <div className="field"><label className="fl">Describe your concern</label><textarea className="f" rows="4" value={symptom} onChange={e => setSymptom(e.target.value)} placeholder="e.g. I am having ear pain for two days..." required /></div>
          <div className="field"><label className="fl">City or area (optional)</label><input className="f" value={city} onChange={e => setCity(e.target.value)} placeholder="e.g. Bengaluru" /></div>
          <button className="btn pri" type="submit" disabled={careBusy}>{careBusy ? "Finding options…" : "Suggest care & find hospitals"}</button>
        </form>
        {careUrgent && <div role="alert" style={{ marginTop: 14, padding: 12, borderRadius: 10, border: "1px solid var(--crit)" }}><b style={{ color: "var(--crit)" }}>This may need urgent attention</b><p className="small" style={{ margin: "6px 0 0" }}>Contact local emergency services or go to the nearest emergency department now rather than waiting for an appointment.</p></div>}
        {careNote && <div style={{ marginTop: 14, padding: 12, borderRadius: 10, background: "var(--surface-2, rgba(120,120,120,.08))" }}><b>Care guidance</b><p className="small" style={{ margin: "6px 0 0" }}>{careNote}</p></div>}
        {careError && <p role="alert" className="small" style={{ color: "var(--crit)", marginTop: 12 }}>{careError}</p>}
        <p className="small muted" style={{ marginTop: 14 }}>This is not a diagnosis or a substitute for medical care. If you have severe or rapidly worsening symptoms, seek urgent medical help. For chest pain, difficulty breathing, severe bleeding, sudden weakness, or other emergency symptoms, contact local emergency services.</p>
      </section>
      <section className="panel">
        <p className="n">HOSPITAL MATCHES</p><h2 className="ph2">Compare patient feedback</h2>
        {careBusy && <SearchProgress />}
        {!careSearched && <EmptyArt kind="search" title="No search yet" text="Your suggested hospitals will appear here after you describe your concern." />}
        {careResults.map((h, i) => <div key={h.name} className="pfx-item" style={{ "--i": i, borderTop: "1px solid var(--line)", padding: "14px 0", display: "grid", gap: 7 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "start" }}><div style={{ display: "flex", gap: 12, alignItems: "center" }}><BuildingArt seed={h.name} /><div><b>{i + 1}. {h.name}</b>{h.location && <div className="small muted">{h.location}</div>}</div></div>
            <div style={{ textAlign: "right", whiteSpace: "nowrap" }}>{h.averageRating !== null ? <><b>★ {h.averageRating.toFixed(1)}/5</b><div className="rate-bar" aria-hidden="true"><i style={{ width: (h.averageRating / 5 * 100) + "%" }} /></div><div className="small muted">{h.ratingCount ?? h.ratings.length} ratings{h.source && h.source !== "database" ? " · Google Maps" : ""}</div></> : <span className="small muted">No rating data</span>}</div>
          </div>
          {h.specialties?.length > 0 && <div className="small muted">{h.specialties.slice(0, 3).join(" · ")}</div>}
          {(h.source === "database" || h.reviewCount > 0) && <div className="small muted">{h.reviewCount} available review{h.reviewCount === 1 ? "" : "s"}{h.positive ? ` · ${h.positive} positive-labelled` : ""}{h.negative ? ` · ${h.negative} negative-labelled` : ""}</div>}
          {h.snippets?.[0] && <p className="small" style={{ margin: 0 }}>“{h.snippets[0]}{h.snippets[0].length >= 180 ? "…" : ""}”</p>}
          <div><button className="btn" onClick={() => chooseHospital(h)}>Choose & request appointment</button></div>
        </div>)}
        {careSearched && careResults.length === 0 && !careBusy && !careError && <p className="muted small">No matching provider records were found.</p>}
      </section>
    </div>}


    {activeTab === "activity" && (() => {
      const bySpec = {};
      appointments.forEach(x => { const k = (x.specialty || "").trim() || "Not specified"; bySpec[k] = (bySpec[k] || 0) + 1; });
      const specData = Object.entries(bySpec).map(([label, value]) => ({ label, value }));
      const stageIdx = searchCount === 0 ? 0 : appointmentCount === 0 ? 3 : 4;
      const suggestions = [
        { t: "Start with how you feel", b: "Describe your symptoms in plain words under Find care. AegisCare suggests the type of doctor to look for — a starting point, not a diagnosis.", cta: "Find care", act: () => setActiveTab("find") },
        { t: "Compare before you choose", b: "Look at the average rating together with how many ratings sit behind it, and at the positive vs negative-labelled counts. A 4.6 from hundreds of ratings tells you more than a 5.0 from three.", cta: "Compare providers", act: () => setActiveTab("find") },
        { t: "Read what other patients say", b: "Open Try It to pull public reviews for a hospital or doctor and look for repeated themes such as waiting time, communication, cleanliness or billing.", cta: "Open Try It", act: startTryIt },
        { t: "Request an appointment with context", b: "Add a short reason for the visit: what you feel, how long it has lasted, medicines you take, and the questions you want answered. It helps you get more from a short consultation.", cta: "Request appointment", act: () => go("patient-appointments") },
        { t: "Keep your care in one place", b: "Check your saved requests before each visit, and after it note what the provider said and whether it matched the reviews you read. Use that to choose your next provider.", cta: "View appointments", act: () => go("patient-appointments") },
        { t: "Know when not to wait", b: "AegisCare is for planning non-urgent care. For chest pain, trouble breathing, severe bleeding, sudden weakness or confusion, contact local emergency services instead of booking online.", cta: null },
      ];
      return <div style={{ display: "grid", gap: 20 }}>
        <PrepFromHistory />
        <div className="grid2" style={{ alignItems: "start" }}>
          <section className="panel"><p className="n">YOUR ACTIVITY</p><h2 className="ph2">How you use AegisCare</h2>
            <div style={{ marginTop: 16 }}><PieChart size={190} emptyText="No activity yet. Run a care search to get started." data={[{ label: "Care searches & Try It", value: searchCount }, { label: "Appointment requests", value: appointmentCount }]} /></div>
            <p className="small muted" style={{ marginTop: 14 }}>{searchCount + appointmentCount === 0 ? "Your chart fills in as you search for care and request appointments." : `${searchCount} search${searchCount === 1 ? "" : "es"} and ${appointmentCount} appointment request${appointmentCount === 1 ? "" : "s"} recorded on your account.`}</p>
          </section>
          <section className="panel"><p className="n">APPOINTMENTS</p><h2 className="ph2">Requests by care type</h2>
            <div style={{ marginTop: 16 }}><PieChart size={190} emptyText="No appointment requests yet." data={specData} /></div>
            <p className="small muted" style={{ marginTop: 14 }}>Based on the specialty entered on each request.</p>
          </section>
        </div>

        <section className="panel"><p className="n">SUGGESTIONS</p><h2 className="ph2">Ways to use AegisCare for your health</h2>
          <div style={{ display: "grid", gap: 0, marginTop: 8 }}>
            {suggestions.map((x, i) => <div key={x.t} className="pfx-item" style={{ "--i": i, borderTop: "1px solid var(--line)", padding: "14px 0", display: "flex", gap: 14, alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap" }}>
              <div style={{ flex: "1 1 320px" }}>
                <b>{i + 1}. {x.t}</b>{i === stageIdx && <span className="chip approved" style={{ marginLeft: 10 }}>Suggested next</span>}
                <p className="small muted" style={{ margin: "6px 0 0", lineHeight: 1.6 }}>{x.b}</p>
              </div>
              {x.cta && <button className="btn" onClick={x.act}>{x.cta}</button>}
            </div>)}
          </div>
          <p className="small muted" style={{ marginTop: 6 }}>AegisCare does not diagnose conditions or replace a doctor's advice.</p>
        </section>

        <section className="panel"><p className="n">SAVED CARE OPTIONS</p><h2 className="ph2">Continue where you left off</h2>
          {careResults.length ? <div style={{ display: "grid", gap: 12, marginTop: 12 }}>{careResults.slice(0, 5).map(h => <div key={h.name} style={{ borderTop: "1px solid var(--line)", paddingTop: 10 }}><b>{h.name}</b><div className="small muted">{h.location || "Location not available"} · {h.averageRating !== null && h.averageRating !== undefined ? `★ ${Number(h.averageRating).toFixed(1)}/5` : "No rating data"}</div><button className="btn" style={{ marginTop: 8 }} onClick={() => chooseHospital(h)}>Request appointment</button></div>)}</div> : <p className="small muted" style={{ marginTop: 12 }}>Run a care search to keep provider options here.</p>}
        </section>
      </div>;
    })()}
  </div>;
}

/* ------------------------- organization / hospital dashboard ------------------------- */
/* ---------- Prep & Perk: profile card and weekly perk cards ---------- */
const WEEKLY_PERKS = [
  { e: "drop", h: "Drink water through the day", b: "Keep a bottle nearby and sip regularly. Pale yellow urine is a simple sign you are drinking enough." },
  { e: "walk", h: "Move in short bursts", b: "Standing up and walking for two to three minutes every hour helps circulation, especially after long periods seated." },
  { e: "moon", h: "Keep a steady sleep time", b: "Going to bed and waking at similar times helps your body keep a regular sleep rhythm." },
  { e: "food", h: "Add one extra vegetable", b: "Vegetables and fruit add fiber and nutrients. Try adding one serving to a meal you already eat." },
  { e: "eye", h: "Rest your eyes from screens", b: "Every 20 minutes, look at something about six metres away for 20 seconds." },
  { e: "shield", h: "Check your vaccines", b: "Ask your doctor or pharmacist whether your routine vaccines are up to date." },
  { e: "steth", h: "Know your key numbers", b: "Knowing your blood pressure, blood sugar and cholesterol values helps you and your doctor spot changes early." },
  { e: "chat", h: "Prepare two questions", b: "Before any visit, write down your two most important questions and ask the doctor to explain anything unclear." },
  { e: "lung", h: "Breathe slowly when stressed", b: "Breathing out for longer than you breathe in can calm the body within a few minutes." },
  { e: "leaf", h: "Swap one packaged snack", b: "Choosing fruit, nuts or plain yoghurt instead of packaged snacks is a practical everyday change." },
  { e: "bone", h: "Build strength twice a week", b: "Light strength exercises two or three times a week help keep muscles and bones strong at any age." },
  { e: "calendar", h: "Book check-ups before you need them", b: "Routine check-ups catch small changes early. Add your next one to your calendar today." },
];

// Monday of the current week as YYYY-MM-DD; the perk set resets when this changes.
const perkWeekKey = (d = new Date()) => dkey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)));

function CareProfileCard({ auth, apiBaseUrl = API.baseUrl, go, onProfileSaved, compact = false }) {
  const base = String(apiBaseUrl || API.baseUrl).trim().replace(/\/+$/, "");
  const [city, setCity] = useState(auth?.profile?.city || "");
  const [usual, setUsual] = useState(auth?.profile?.specialty || "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => { setCity(auth?.profile?.city || ""); setUsual(auth?.profile?.specialty || ""); }, [auth?.profile?.city, auth?.profile?.specialty]);

  const saveProfile = async () => {
    setErr(""); setBusy(true);
    try {
      const res = await apiFetch(`${base}/profile`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ role: "patient", city: city.trim(), specialty: usual }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : `Could not save your profile (${res.status}).`);
      if (onProfileSaved) onProfileSaved(data);
    } catch (e) { setErr(e.message || "Could not save your profile."); }
    finally { setBusy(false); }
  };

  const [saved, setSaved] = useState(false);
  useEffect(() => { if (!busy && !err) return; setSaved(false); }, [busy, err]);
  if (compact) return <section className="panel glow-profile" id="care-profile" aria-label="Your care profile">
    <p className="n">YOUR CARE PROFILE</p>
    <h2 className="ph2" style={{ margin: "4px 0 6px" }}>Where & what you need</h2>
    <p className="muted small" style={{ margin: "0 0 12px" }}>Used to find care near you and pre-fill appointment requests.</p>
    <div className="glow-profile-fields">
      <div className="field" style={{ margin: 0 }}><label className="fl" htmlFor="pg-city">City or area</label>
        <input id="pg-city" className="f" value={city} onChange={e => { setCity(e.target.value); setSaved(false); }} placeholder="e.g. Kochi" /></div>
      <div className="field" style={{ margin: 0 }}><label className="fl" htmlFor="pg-spec">Usual type of care</label>
        <select id="pg-spec" className="f" value={usual} onChange={e => { setUsual(e.target.value); setSaved(false); }}>
          <option value="">No preference</option>{PATIENT_CARE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select></div>
    </div>
    {err && <p role="alert" style={{ color: "var(--crit)", margin: "10px 0 0" }}>{err}</p>}
    {saved && !err && <p role="status" className="small" style={{ color: "var(--ok)", margin: "10px 0 0" }}>Saved.</p>}
    <div className="row" style={{ marginTop: 14 }}><button className="btn pri" onClick={async () => { await saveProfile(); setSaved(true); }} disabled={busy}>{busy ? "Saving…" : "Save"}</button><button className="btn" onClick={() => go && go("onboarding")}>Edit full profile</button></div>
  </section>;
  return <section className="panel" style={{ marginBottom: 20 }} aria-label="Your care profile">
    <p className="n">YOUR CARE PROFILE</p>
    <h2 className="ph2" style={{ margin: "4px 0 6px" }}>Where and what you usually need</h2>
    <p className="muted small" style={{ margin: "0 0 14px" }}>Used to find care near you and to pre-fill appointment requests.</p>
    <div className="field"><label className="fl" htmlFor="pg-city">Care location (city or area)</label>
      <input id="pg-city" className="f" value={city} onChange={e => setCity(e.target.value)} placeholder="e.g. Kochi" />
      <div className="small muted" style={{ marginTop: 4 }}>A city gives more precise results than a state.</div>
    </div>
    <div className="field"><label className="fl" htmlFor="pg-spec">Usual type of care (optional)</label>
      <select id="pg-spec" className="f" value={usual} onChange={e => setUsual(e.target.value)}>
        <option value="">No preference</option>{PATIENT_CARE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
      </select>
    </div>
    {err && <p role="alert" style={{ color: "var(--crit)" }}>{err}</p>}
    <div className="row"><button className="btn pri" onClick={saveProfile} disabled={busy}>{busy ? "Saving…" : "Save profile"}</button><button className="btn" onClick={() => go && go("onboarding")}>Edit profile</button></div>
  </section>;
}

const PERK_TONES = ["#6E2232", "#76352E", "#141110", "#8C2A3F", "#5A3A2E", "#4A1726"];
function WeeklyPerks({ auth }) {
  const uid = (auth && (auth.email || auth.id || auth.sub)) || "guest";
  const week = perkWeekKey();
  const [st, setSt] = useLocalState("aegiscare_perks_" + uid, { week: "", seen: [] });
  const [flipped, setFlipped] = useState({});
  const [leaving, setLeaving] = useState({});
  const seen = st.week === week ? st.seen : [];

  // Rotate the starting point every week so each week opens with a different set.
  const weekNumber = Math.floor(new Date(week + "T00:00:00Z").getTime() / 604800000);
  const offset = weekNumber % WEEKLY_PERKS.length;
  const rotated = [...WEEKLY_PERKS.slice(offset), ...WEEKLY_PERKS.slice(0, offset)].map((p, i) => ({ ...p, id: "p" + ((i + offset) % WEEKLY_PERKS.length), n: ((i + offset) % WEEKLY_PERKS.length) + 1 }));
  const unseen = rotated.filter(p => !seen.includes(p.id));
  const visible = unseen.slice(0, 6);
  const pct = Math.round(seen.length / WEEKLY_PERKS.length * 100);
  const R = 26, C = 2 * Math.PI * R;

  // Let the card animate out before it is removed and the next tip slides in.
  const markSeen = id => {
    setLeaving(l => ({ ...l, [id]: true }));
    setTimeout(() => { setSt({ week, seen: [...seen, id] }); setLeaving(l => { const n = { ...l }; delete n[id]; return n; }); }, 380);
  };
  const resetWeek = () => setSt({ week, seen: [] });

  return <section className="panel pk-wrap" style={{ marginBottom: 20 }} aria-label="Weekly health perks">
    <div className="pk-head">
      <div className="pk-head-text">
        <p className="n" style={{ margin: 0 }}>WEEKLY HEALTH PERKS</p>
        <h2 className="ph2" style={{ margin: "6px 0 4px" }}><span className="pk-spark"><Gl n="sparkle" /></span> This week's health perks</h2>
        <p className="muted small" style={{ margin: 0 }}>Tap a card to flip it and read the tip. Mark it as done to bring in the next one. A fresh set arrives every Monday.</p>
      </div>
      <div className="pk-ring" role="img" aria-label={`${seen.length} of ${WEEKLY_PERKS.length} tips done this week`}>
        <svg width="72" height="72" viewBox="0 0 72 72" aria-hidden="true">
          <circle cx="36" cy="36" r={R} fill="none" stroke="var(--surface-2)" strokeWidth="7" />
          <circle cx="36" cy="36" r={R} fill="none" stroke="var(--brand)" strokeWidth="7" strokeLinecap="round"
            strokeDasharray={C} strokeDashoffset={C * (1 - pct / 100)} transform="rotate(-90 36 36)" className="pk-ring-bar" />
        </svg>
        <span><b>{seen.length}</b><small>/{WEEKLY_PERKS.length}</small></span>
      </div>
    </div>

    {visible.length === 0
      ? <div className="pk-done" role="status">
        <div className="pk-confetti" aria-hidden="true">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ "--i": i, background: PERK_TONES[i % PERK_TONES.length] }} />)}</div>
        <span className="pk-done-icon" aria-hidden="true"><Gl n="check" /></span>
        <h3 style={{ margin: "8px 0 4px" }}>All {WEEKLY_PERKS.length} tips done this week!</h3>
        <p className="muted small" style={{ margin: "0 0 12px" }}>A fresh set starts on Monday.</p>
        <button className="btn" onClick={resetWeek}>Read them again</button>
      </div>
      : <div className="pk-grid">
        {visible.map((t, i) => {
          const tone = PERK_TONES[(t.n - 1) % PERK_TONES.length];
          const isFlipped = !!flipped[t.id];
          return <div key={t.id} className={"pk-cell" + (leaving[t.id] ? " leaving" : "")} style={{ "--tone": tone, "--i": i }}>
            <button type="button" className={"pk-card" + (isFlipped ? " flip" : "")} aria-pressed={isFlipped}
              aria-label={`${t.h}. ${isFlipped ? "Showing the tip. Tap to flip back" : "Tap to read the tip"}`}
              onClick={() => setFlipped(f => ({ ...f, [t.id]: !f[t.id] }))}>
              <span className="pk-inner">
                <span className="pk-face pk-front">
                  <span className="pk-top"><span className="pk-icon" aria-hidden="true"><Gl n={t.e} /></span><span className="pk-num">TIP {String(t.n).padStart(2, "0")}</span></span>
                  <span className="pk-title">{t.h}</span>
                  <span className="pk-hint">Tap to read <span aria-hidden="true">↻</span></span>
                  <span className="pk-shine" aria-hidden="true" />
                </span>
                <span className="pk-face pk-back">
                  <span className="pk-back-title">{t.h}</span>
                  <span className="pk-back-body">{t.b}</span>
                  <span className="pk-hint">Tap to flip back <span aria-hidden="true">↺</span></span>
                </span>
              </span>
            </button>
            <button type="button" className="pk-done-btn" onClick={() => markSeen(t.id)} disabled={!!leaving[t.id]}>
              <Gl n="check" /> Got it
            </button>
          </div>;
        })}
      </div>}
  </section>;
}

function PatientGlow({ auth, apiBaseUrl = API.baseUrl, go, onChooseProvider, onProfileSaved, onAbhaChange }) {
  const base = String(apiBaseUrl || API.baseUrl).trim().replace(/\/+$/, "");
  const city = auth?.profile?.city || "";
  const spec = auth?.profile?.specialty || "";
  const [appts, setAppts] = useState(null);
  useEffect(() => { apiFetch(`${base}/appointments`).then(r => r.ok ? r.json() : { items: [] }).then(d => setAppts(d.items || [])).catch(() => setAppts([])); }, [base]);
  const today = new Date().toISOString().slice(0, 10);
  const next = (appts || []).filter(a => ["pending", "confirmed", "requested"].includes(String(a.status || "").toLowerCase()) && String(a.appointment_date).slice(0, 10) >= today)
    .sort((a, b) => (String(a.appointment_date) + a.appointment_time).localeCompare(String(b.appointment_date) + b.appointment_time))[0];
  const lastDone = (appts || []).find(a => String(a.status || "").toLowerCase() === "completed");
  const chooseHospital = (h) => {
    const prefill = { provider_name: h.name, specialty: (h.specialties && h.specialties[0]) || "", maps_url: h.mapsUrl || "", city };
    if (onChooseProvider) onChooseProvider(prefill); else go("patient-appointments");
  };
  const openPrepare = () => { try { sessionStorage.setItem("aegiscare_act_tab", "prepare"); } catch (_) { } go("patient-activities"); };
  const days = next ? Math.round((new Date(String(next.appointment_date).slice(0, 10) + "T00:00:00") - new Date(today + "T00:00:00")) / 86400000) : null;
  return <div className="page">
    <PageHead title="Prep & Perk" sub="Get ready for your next visit and see care that suits you." />

    <div className="glow-top">
      <section className="panel glow-visit" aria-label="Your next visit">
        <p className="n">YOUR NEXT VISIT</p>
        {appts === null ? <p className="muted small">Loading…</p>
          : next ? <>
            <div className="glow-visit-row">
              <div className="glow-date" aria-hidden="true">
                <b>{new Date(String(next.appointment_date).slice(0, 10) + "T00:00:00").toLocaleDateString([], { day: "2-digit" })}</b>
                <span>{new Date(String(next.appointment_date).slice(0, 10) + "T00:00:00").toLocaleDateString([], { month: "short" })}</span>
              </div>
              <div style={{ minWidth: 0 }}>
                <h2 className="ph2" style={{ margin: "0 0 4px" }}>{next.doctor_name || next.provider_name}</h2>
                <p className="muted small" style={{ margin: 0 }}>{fmtDate(next.appointment_date)} at {next.appointment_time} · {days === 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`}</p>
                {next.reason && <p className="small" style={{ margin: "6px 0 0" }}>{next.reason}</p>}
                <div style={{ marginTop: 8 }}><StatusChip s={next.status} /></div>
              </div>
            </div>
            <div className="row" style={{ marginTop: 16 }}>
              <button className="btn pri" onClick={openPrepare}>Prepare for this visit</button>
              <button className="btn" onClick={() => go("patient-appointments")}>All appointments</button>
            </div>
          </> : <>
            <h2 className="ph2" style={{ margin: "4px 0 6px" }}>No upcoming visit</h2>
            <p className="muted small" style={{ margin: "0 0 14px" }}>{lastDone ? `Your last visit was with ${lastDone.doctor_name || lastDone.provider_name} on ${fmtDate(lastDone.appointment_date)}.` : "When you book an appointment, it shows up here with a checklist to get ready."}</p>
            <div className="row"><button className="btn pri" onClick={() => go("patient-appointments")}>Book an appointment</button><button className="btn" onClick={openPrepare}>Open visit checklist</button></div>
          </>}
      </section>
      <CareProfileCard auth={auth} apiBaseUrl={apiBaseUrl} go={go} onProfileSaved={onProfileSaved} compact />
    </div>

    <section className="panel glow-popular">
      <SpecialtyCare key={spec + "|" + city} spec={spec} city={city} base={base} chooseHospital={chooseHospital} go={go} />
    </section>
  </div>;
}

/* =====================================================================
   ACTIVITIES: three small interactive sections for patients.
   General wellbeing tools only, never a diagnosis. Anything the patient
   types stays in this browser (localStorage) and is never sent anywhere.
   ===================================================================== */
function useLocalState(key, init) {
  const [v, setV] = useState(() => { try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : init; } catch (_) { return init; } });
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(v)); } catch (_) { } }, [key, v]);
  return [v, setV];
}
async function copyText(s) {
  try { await navigator.clipboard.writeText(s); return true; } catch (_) {
    const ta = document.createElement("textarea"); ta.value = s; document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand("copy"); } catch (_e) { }
    ta.remove(); return ok;
  }
}
function printCard(title, lines) {
  const w = window.open("", "_blank"); if (!w) return false;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  w.document.write("<!doctype html><title>" + esc(title) + "</title><style>body{font:16px/1.5 system-ui,sans-serif;margin:32px;color:#111}h1{font-size:22px;margin:0 0 4px}p.s{color:#555;margin:0 0 18px}li{margin:8px 0}</style><h1>" + esc(title) + "</h1><p class=\"s\">Prepared with AegisCare AI on " + esc(new Date().toLocaleDateString()) + ". Share it with your doctor. General information, not a diagnosis.</p><ul>" + lines.map(l => "<li>" + esc(l) + "</li>").join("") + "</ul>");
  w.document.close(); w.focus(); setTimeout(() => w.print(), 250); return true;
}
function ExportBar({ title, lines }) {
  const [msg, setMsg] = useState("");
  const flash = m => { setMsg(m); setTimeout(() => setMsg(""), 2200); };
  const off = !lines.length;
  return <div className="act-row" style={{ marginTop: 14 }}>
    <button type="button" className="btn" disabled={off} onClick={async () => flash((await copyText(title + "\n" + lines.map(l => "- " + l).join("\n"))) ? "Copied" : "Could not copy")}>Copy summary</button>
    <button type="button" className="btn" disabled={off} onClick={() => { if (!printCard(title, lines)) flash("Allow pop-ups to print"); }}>Print card</button>
    <span className="small muted" role="status">{msg}</span>
  </div>;
}
function Seg({ value, onChange, options, label }) {
  return <div className="act-seg" role="tablist" aria-label={label}>
    {options.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={value === k} className={"act-seg-b" + (value === k ? " on" : "")} onClick={() => onChange(k)}>{l}</button>)}
  </div>;
}

/* ---------- 1. Mood and energy ---------- */
const dkey = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const MOOD_ROWS = [
  { k: "mood", title: "How is your mood?", labels: ["Rough", "Low", "Okay", "Good", "Great"] },
  { k: "energy", title: "How is your energy?", labels: ["Drained", "Low", "Steady", "Good", "Buzzing"] },
  { k: "sleep", title: "How did you sleep?", labels: ["Awful", "Poor", "Okay", "Good", "Great"] },
];
function MoodIcon({ k, v }) {
  if (k === "mood") {
    const m = ["M8 17q4-4 8 0", "M8 16.5q4-2.5 8 0", "M8 15h8", "M8 14q4 2.5 8 0", "M8 13.5q4 4 8 0"][v - 1];
    return <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5" /><path d="M9 9.5v.01M15 9.5v.01" strokeWidth="2.2" /><path d={m} /></svg>;
  }
  if (k === "energy") {
    return <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">{[0, 1, 2, 3, 4].map(i => <rect key={i} x={3 + i * 4} y={20 - (i + 1) * 3.4} width="2.6" height={(i + 1) * 3.4} rx="1.2" fill="currentColor" opacity={i < v ? 1 : .22} />)}</svg>;
  }
  return <span style={{ opacity: .3 + v * .14, display: "inline-flex" }}><Gl n="moon" size="28px" /></span>;
}
const PLANT_STAGES = [[0, "Seed"], [1, "Sprout"], [3, "Seedling"], [6, "Growing"], [10, "Leafy"], [15, "In bloom"]];
const plantStage = d => PLANT_STAGES.filter(s => d >= s[0]).pop()[1];
function Plant({ days }) {
  const leaves = Math.min(10, days);
  const h = days === 0 ? 0 : 34 + leaves * 11;
  const top = 158 - h;
  return <svg viewBox="0 0 160 190" width="160" height="190" role="img" aria-label={"Your plant: " + plantStage(days) + ", " + days + " days logged"}>
    <path d="M52 160h56l-6 26H58z" fill="currentColor" fillOpacity=".18" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    <ellipse cx="80" cy="160" rx="30" ry="5" fill="currentColor" fillOpacity=".3" />
    {days === 0 && <ellipse cx="80" cy="155" rx="6" ry="4" fill="#9a7b4f" />}
    {days > 0 && <path d={"M80 160V" + top} stroke="#3f9b6a" strokeWidth="4" strokeLinecap="round" />}
    {Array.from({ length: leaves }).map((_, i) => {
      const side = i % 2 ? 1 : -1;
      const y = 152 - i * ((h - 18) / Math.max(1, leaves));
      return <ellipse key={i} cx={80 + side * 14} cy={y} rx="13" ry="6" fill="#4caf7a" transform={"rotate(" + side * -28 + " " + (80 + side * 14) + " " + y + ")"} />;
    })}
    {days >= 15 && <g>{[0, 72, 144, 216, 288].map(a => <circle key={a} cx={80 + 9 * Math.cos(a * Math.PI / 180)} cy={top - 6 + 9 * Math.sin(a * Math.PI / 180)} r="6" fill="#e58aa8" />)}<circle cx="80" cy={top - 6} r="5" fill="#f3c94b" /></g>}
  </svg>;
}
function MoodCheckin({ uid }) {
  const [data, setData] = useLocalState("aegiscare_mood_" + uid, {});
  const today = dkey(new Date());
  const e = data[today] || {};
  const set = (k, v) => setData({ ...data, [today]: { ...e, [k]: v } });
  const full = Object.values(data).filter(x => x.mood && x.energy && x.sleep);
  const days = full.length;
  const todayDone = e.mood && e.energy && e.sleep;
  const next = PLANT_STAGES.find(s => s[0] > days);
  // last 7 days
  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return { d, v: data[dkey(d)] }; });
  const W = 420, H = 170, P = 26;
  const X = i => P + i * (W - 2 * P) / 6, Y = v => H - P - (v - 1) * (H - 2 * P) / 4;
  const SERIES = [["mood", "Mood", "var(--brand)"], ["energy", "Energy", "#e0a43a"], ["sleep", "Sleep", "#6b8de0"]];
  const segs = k => { const out = []; let cur = []; week.forEach((w, i) => { if (w.v && w.v[k]) cur.push([X(i), Y(w.v[k])]); else { if (cur.length) out.push(cur); cur = []; } }); if (cur.length) out.push(cur); return out; };
  const avg = (a, k) => a.reduce((s, x) => s + x[k], 0) / a.length;
  const wk = week.filter(w => w.v && w.v.mood && w.v.energy && w.v.sleep).map(w => w.v);
  const good = full.filter(x => x.sleep >= 4), poor = full.filter(x => x.sleep <= 3);
  let insight = "Log a few more days to start seeing patterns.";
  if (good.length >= 2 && poor.length >= 2) {
    const g = avg(good, "energy"), p = avg(poor, "energy");
    insight = Math.abs(g - p) >= .5 ? "In your own logs, energy averaged " + g.toFixed(1) + " after good nights (4 or 5) and " + p.toFixed(1) + " after poorer ones." : "So far your energy looks similar after good and poor nights. Keep logging.";
  }
  return <>
    <div className="mood-grid">
      <section className="panel act-card" style={{ marginTop: 0 }}>
        <p className="n">TODAY’S CHECK-IN</p>
        <h2 className="act-h">Three taps, that is all</h2>
        {MOOD_ROWS.map(r => <div className="mood-row" key={r.k} role="group" aria-label={r.title}>
          <h3>{r.title}</h3>
          <div className="mood-opts">
            {r.labels.map((l, i) => <button key={l} type="button" aria-pressed={e[r.k] === i + 1} className={"mood-opt" + (e[r.k] === i + 1 ? " on" : "")} onClick={() => set(r.k, i + 1)}><MoodIcon k={r.k} v={i + 1} /><span>{l}</span></button>)}
          </div>
        </div>)}
        <p className="small muted" style={{ margin: "14px 0 0" }} role="status">{todayDone ? "Checked in for today. You can still change any answer." : "Tap one in each row to log today."}</p>
      </section>
      <section className="panel act-card plant-card" style={{ marginTop: 0 }}>
        <p className="n">YOUR GARDEN</p>
        <Plant days={days} />
        <h2 className="act-h">{plantStage(days)}</h2>
        <p className="small muted" style={{ margin: 0 }}>{days} day{days === 1 ? "" : "s"} logged. {next ? (next[0] - days) + " more day" + (next[0] - days === 1 ? "" : "s") + " to reach " + next[1] + "." : "Fully bloomed. Keep it growing with daily check-ins."}</p>
      </section>
    </div>
    <section className="panel act-card">
      <p className="n">THIS WEEK</p>
      <h2 className="act-h">Your last 7 days</h2>
      <svg viewBox={"0 0 " + W + " " + H} width="100%" style={{ maxWidth: 560, display: "block", marginTop: 10 }} role="img" aria-label={"Weekly chart of mood, energy and sleep. " + wk.length + " complete days logged this week."}>
        {[1, 2, 3, 4, 5].map(v => <g key={v}><line x1={P} x2={W - P} y1={Y(v)} y2={Y(v)} stroke="currentColor" strokeOpacity=".12" /><text x={P - 8} y={Y(v) + 4} textAnchor="end" fontSize="10" fill="currentColor" fillOpacity=".55">{v}</text></g>)}
        {week.map((w, i) => <text key={i} x={X(i)} y={H - 6} textAnchor="middle" fontSize="10" fill="currentColor" fillOpacity={dkey(w.d) === today ? 1 : .55}>{w.d.toLocaleDateString([], { weekday: "short" })}</text>)}
        {SERIES.map(([k, , col]) => <g key={k}>
          {segs(k).map((s, j) => s.length > 1 && <polyline key={j} points={s.map(p => p.join(",")).join(" ")} fill="none" stroke={col} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />)}
          {week.map((w, i) => w.v && w.v[k] ? <circle key={i} cx={X(i)} cy={Y(w.v[k])} r="3.4" fill={col} /> : null)}
        </g>)}
      </svg>
      <div className="chart-legend">{SERIES.map(([k, l, col]) => <span key={k}><i style={{ background: col }} />{l}{wk.length ? " " + avg(wk, k).toFixed(1) : ""}</span>)}</div>
      <p style={{ margin: "12px 0 0" }}>{insight}</p>
      <p className="small muted" style={{ margin: "10px 0 0" }}>Scale: 1 is lowest, 5 is highest. This is a personal log, not a screening or diagnosis. If you feel low for weeks or unsafe, talk to a doctor or a crisis helpline. Saved only in this browser.</p>
    </section>
  </>;
}

/* Guided body scan with a body figure that lights up region by region */
const SCAN = [
  { t: "Settle in", r: "all", p: "Find a comfortable position, seated or lying down. Let your eyes close or rest on one spot. Take a slow breath in through your nose and a longer breath out." },
  { t: "Feet", r: "feet", p: "Bring your attention to your feet. Notice warmth, coolness, pressure or tingling, whatever is there. As you breathe out, let your feet grow heavy." },
  { t: "Legs", r: "legs", p: "Move up through your calves, knees and thighs. If you find tightness, breathe out slowly and let it soften a little. There is nothing to fix." },
  { t: "Hips and lower back", r: "hips", p: "Notice your hips and lower back, and where they meet the seat or floor. Let yourself be fully supported." },
  { t: "Belly and chest", r: "torso", p: "Feel your belly and chest rise and fall. You do not need to change your breathing. Just follow it for a few breaths." },
  { t: "Hands and arms", r: "arms", p: "Notice your fingers, hands and arms. Unclench your hands and let your arms feel loose and heavy." },
  { t: "Shoulders and neck", r: "neck", p: "Let your shoulders drop away from your ears. Let your neck lengthen and your head feel balanced." },
  { t: "Face and jaw", r: "head", p: "Unclench your jaw and let your tongue rest. Soften your forehead, your eyes and the space between your eyebrows." },
  { t: "Whole body", r: "all", p: "Feel your whole body breathing, from head to toe. Rest here. When you are ready, wiggle your fingers and toes and open your eyes." },
];
const BODY = [
  ["head", <circle cx="60" cy="26" r="17" />],
  ["neck", <rect x="30" y="48" width="60" height="16" rx="8" />],
  ["torso", <rect x="38" y="62" width="44" height="52" rx="14" />],
  ["hips", <rect x="38" y="112" width="44" height="26" rx="12" />],
  ["arms", <g><rect x="14" y="58" width="15" height="74" rx="7" /><rect x="91" y="58" width="15" height="74" rx="7" /></g>],
  ["legs", <g><rect x="38" y="136" width="19" height="84" rx="9" /><rect x="63" y="136" width="19" height="84" rx="9" /></g>],
  ["feet", <g><ellipse cx="47" cy="230" rx="13" ry="7" /><ellipse cx="73" cy="230" rx="13" ry="7" /></g>],
];
function BodyScan() {
  const [mins, setMins] = useState(2);
  const [run, setRun] = useState(false);
  const [el, setEl] = useState(0);
  const [done, setDone] = useState(false);
  const t0 = useRef(0);
  const total = mins * 60, per = total / SCAN.length;
  useEffect(() => {
    if (!run) return undefined;
    t0.current = Date.now() - el * 1000;
    const id = setInterval(() => {
      const s = (Date.now() - t0.current) / 1000;
      if (s >= total) { setEl(total); setRun(false); setDone(true); clearInterval(id); } else setEl(s);
    }, 250);
    return () => clearInterval(id);
  }, [run]); // eslint-disable-line
  const idx = Math.min(SCAN.length - 1, Math.floor(el / per));
  const started = el > 0 || run;
  const step = SCAN[idx];
  const reset = () => { setRun(false); setEl(0); setDone(false); };
  const jump = d => { const n = Math.max(0, Math.min(SCAN.length - 1, idx + d)); const target = n * per + .01; t0.current = Date.now() - target * 1000; setEl(target); };
  const on = r => started && !done && (step.r === "all" || step.r === r);
  return <section className="panel act-card">
    <p className="n">BODY SCAN</p>
    <div className="bs-wrap">
      <svg viewBox="0 0 120 244" width="130" role="img" aria-label={started && !done ? "Body figure, highlighting: " + step.t : "Body figure"} className="bs-fig">
        {BODY.map(([r, shape]) => <g key={r} className={"bs-shape" + (on(r) ? " on" : "") + (done ? " fin" : "")}>{shape}</g>)}
      </svg>
      <div className="act-flow" style={{ padding: 0 }} aria-live="polite">
        {!started && <>
          <h2 className="act-h">A guided scan from feet to head</h2>
          <p className="muted" style={{ margin: 0 }}>The figure lights up as you move through each part of your body. Nothing to fix, just notice. If something feels uncomfortable, skip ahead or stop.</p>
          <Seg label="Length" value={String(mins)} onChange={k => setMins(Number(k))} options={[["2", "2 min"], ["5", "5 min"]]} />
          <button type="button" className="btn pri" onClick={() => setRun(true)}>Begin</button>
        </>}
        {started && !done && <>
          <span className="small muted">Step {idx + 1} of {SCAN.length}{run ? "" : " · paused"}</span>
          <h2 className="act-h">{step.t}</h2>
          <p className="act-prompt">{step.p}</p>
          <p className="small muted" style={{ margin: 0 }}>If your mind wanders, that is normal. Gently bring it back.</p>
          <div className="br-bar" style={{ margin: 0, width: "100%", maxWidth: 420 }} aria-hidden="true"><i style={{ width: Math.min(100, el / total * 100) + "%" }} /></div>
          <div className="act-row">
            <button type="button" className="btn" onClick={() => jump(-1)} disabled={idx === 0}>Back</button>
            <button type="button" className="btn pri" onClick={() => setRun(!run)}>{run ? "Pause" : "Resume"}</button>
            <button type="button" className="btn" onClick={() => jump(1)} disabled={idx === SCAN.length - 1}>Skip</button>
            <button type="button" className="btn" onClick={reset}>Stop</button>
          </div>
        </>}
        {done && <>
          <h2 className="act-h">Scan complete</h2>
          <p className="muted" style={{ margin: 0 }}>Take a moment to notice how you feel now compared with when you began. You can log it in the check-in.</p>
          <button type="button" className="btn pri" onClick={reset}>Scan again</button>
        </>}
      </div>
    </div>
  </section>;
}

/* ---------- 2. Learn by playing ---------- */
const MYTHS = [
  { s: "You must drink exactly 8 glasses of water every day.", fact: false, w: "Needs vary with body size, weather, activity and food. Pale urine and thirst are better guides." },
  { s: "Cracking your knuckles causes arthritis.", fact: false, w: "Studies have not found a link between knuckle cracking and arthritis." },
  { s: "Antibiotics work against viruses such as colds and flu.", fact: false, w: "Antibiotics only treat bacterial infections, and using them needlessly fuels resistance." },
  { s: "Regular physical activity can improve your sleep.", fact: true, w: "Moderate activity during the day helps many people fall asleep faster and sleep more deeply." },
  { s: "You lose most of your body heat through your head.", fact: false, w: "Heat loss depends on how much skin is exposed. The head is just a small part of that." },
  { s: "Washing hands with soap for about 20 seconds helps prevent infections.", fact: true, w: "Soap and 20 seconds of scrubbing removes most germs from your hands." },
  { s: "Sitting close to the TV permanently damages your eyes.", fact: false, w: "It may tire your eyes for a while, but it does not cause lasting damage." },
  { s: "Sugar makes children hyperactive.", fact: false, w: "Controlled studies have not supported this. Excitement at parties is the usual cause." },
  { s: "Stress can show up as physical symptoms such as headaches or tight muscles.", fact: true, w: "Mind and body are linked. Stress often causes tension, headaches and stomach upset." },
  { s: "You only need sunscreen on hot, sunny days.", fact: false, w: "UV rays reach you through cloud too, so protect your skin on bright days even when it is cool." },
  { s: "A symptom diary can help your doctor understand your condition.", fact: true, w: "Times, triggers and durations reveal patterns that are hard to remember in the clinic." },
  { s: "Reading in dim light permanently damages your eyes.", fact: false, w: "It can cause tired eyes for a while, but not lasting harm." },
];
const shuffled = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
function MythFact() {
  const ROUND = 8;
  const [deck, setDeck] = useState(() => shuffled(MYTHS).slice(0, ROUND));
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [ans, setAns] = useState(null);
  const [best, setBest] = useLocalState("aegiscare_mythfact_best", 0);
  const x0 = useRef(null);
  const fin = i >= deck.length;
  const answer = (isFact) => {
    if (ans || fin) return;
    const ok = deck[i].fact === isFact;
    setAns({ ok, isFact }); if (ok) setScore(s => s + 1);
  };
  const next = () => {
    if (i === deck.length - 1) { setBest(b => Math.max(b, score)); }
    setAns(null); setI(i + 1);
  };
  const again = () => { setDeck(shuffled(MYTHS).slice(0, ROUND)); setI(0); setScore(0); setAns(null); };
  return <section className="panel act-card">
    <p className="n">MYTH OR FACT</p>
    {!fin && <>
      <div className="act-row" style={{ justifyContent: "space-between" }}><span className="small muted">Card {i + 1} of {deck.length}</span><span className="small"><b>{score}</b> point{score === 1 ? "" : "s"}</span></div>
      <div className={"mf-card" + (ans ? (ans.ok ? " ok" : " bad") : "")} tabIndex={0}
        onKeyDown={e => { if (e.key === "ArrowLeft") answer(false); if (e.key === "ArrowRight") answer(true); }}
        onTouchStart={e => { x0.current = e.touches[0].clientX; }}
        onTouchEnd={e => { if (x0.current == null) return; const dx = e.changedTouches[0].clientX - x0.current; x0.current = null; if (dx > 60) answer(true); else if (dx < -60) answer(false); }}>
        <p className="mf-s">{deck[i].s}</p>
        {ans && <p className="mf-w"><b>{ans.ok ? "Correct. " : "Not quite. "}</b>It is a {deck[i].fact ? "fact" : "myth"}. {deck[i].w}</p>}
      </div>
      {!ans && <div className="act-row" style={{ justifyContent: "center" }}>
        <button type="button" className="btn" onClick={() => answer(false)}>← Myth</button>
        <button type="button" className="btn pri" onClick={() => answer(true)}>Fact →</button>
      </div>}
      {!ans && <p className="small muted" style={{ textAlign: "center", margin: "8px 0 0" }}>Swipe or use the arrow keys too.</p>}
      {ans && <div className="act-row" style={{ justifyContent: "center" }}><button type="button" className="btn pri" onClick={next}>{i === deck.length - 1 ? "See my score" : "Next card"}</button></div>}
    </>}
    {fin && <div className="act-flow">
      <h2 className="act-h">You scored {score} out of {deck.length}</h2>
      <p className="muted">Your best is {Math.max(best, score)}. {score === deck.length ? "A perfect round!" : "Play again with a fresh set of cards."}</p>
      <button type="button" className="btn pri" onClick={again}>Play again</button>
    </div>}
  </section>;
}

const QUIZ_BANK = {
  general: [
    { q: "About how long should you wash your hands with soap?", o: ["5 seconds", "20 seconds", "2 minutes"], a: 1, w: "Around 20 seconds with soap removes most germs." },
    { q: "Which helps most when preparing for a doctor's visit?", o: ["Bringing a list of your medicines", "Skipping meals", "Waiting until symptoms vanish"], a: 0, w: "A medicine list prevents mix-ups and saves time." },
    { q: "How many hours of sleep do most adults need?", o: ["4 to 5", "7 to 9", "10 to 12"], a: 1, w: "Most adults do best on 7 to 9 hours." },
    { q: "Which is a reason to seek urgent help?", o: ["Sudden severe chest pain", "A mild runny nose", "Feeling a bit tired once"], a: 0, w: "Sudden severe chest pain needs emergency care straight away." },
    { q: "Roughly how much moderate activity per week do adults need?", o: ["30 minutes in total", "About 150 minutes", "10 hours"], a: 1, w: "Health guidance suggests at least about 150 minutes of moderate activity a week." },
    { q: "A symptom diary helps your doctor by...", o: ["Showing patterns like timing and triggers", "Replacing the examination", "Making tests unnecessary"], a: 0, w: "Patterns are hard to recall in the clinic, and notes make them clear." },
  ],
  neuro: [
    { q: "What is most useful to note about headaches?", o: ["Time, triggers and how long they last", "Nothing, just rest", "Only the worst one"], a: 0, w: "Timing, triggers and duration help a neurologist spot patterns." },
    { q: "Which is an urgent warning sign?", o: ["Sudden weakness on one side of the face or body", "Feeling sleepy after lunch", "Mild stiffness after sleeping"], a: 0, w: "Sudden one-sided weakness, a drooping face or speech trouble need emergency care at once." },
    { q: "What can help reduce migraines for many people?", o: ["Irregular sleep", "Regular sleep and meal times", "Skipping water"], a: 1, w: "Regular routines are a common way to calm migraine triggers." },
    { q: "Which can trigger headaches in some people?", o: ["Dehydration", "Resting well", "A calm walk"], a: 0, w: "Not drinking enough water is a common headache trigger." },
    { q: "What should you bring to a neurology visit?", o: ["Earlier scans and a diary of episodes", "Nothing", "Only your ID"], a: 0, w: "Scans and a diary give the doctor more to work with." },
  ],
  heart: [
    { q: "Which is a heart-friendly habit?", o: ["Regular brisk walking", "Smoking occasionally", "Adding extra salt"], a: 0, w: "Regular activity strengthens the heart and helps blood pressure." },
    { q: "Chest pain with sweating and breathlessness should be treated as...", o: ["An emergency", "Something to wait out", "Certainly indigestion"], a: 0, w: "It can be a heart attack. Call emergency services." },
    { q: "What helps keep blood pressure healthy?", o: ["Less salt and regular activity", "More processed snacks", "Stopping medicines when you feel fine"], a: 0, w: "Less salt, activity and taking medicines as prescribed all help." },
    { q: "Why bring home blood pressure readings to your visit?", o: ["They show your usual pattern", "They replace tests", "They are never useful"], a: 0, w: "Home readings show how your pressure behaves day to day." },
    { q: "Which is a main risk factor for heart disease?", o: ["Tobacco use", "Drinking water", "Daily walking"], a: 0, w: "Tobacco in any form strongly raises heart risk." },
  ],
  diabetes: [
    { q: "Which meals help steady blood sugar?", o: ["Balanced meals with fibre and protein", "Only sugary drinks", "Skipping meals then overeating"], a: 0, w: "Fibre and protein slow how fast sugar enters the blood." },
    { q: "Why keep a log of your readings?", o: ["It shows how food and activity affect sugar", "It replaces medicine", "It is not useful"], a: 0, w: "Patterns help your doctor adjust the plan." },
    { q: "Which is a good daily habit for people with diabetes?", o: ["Checking your feet for cuts or sores", "Walking barefoot outside", "Ignoring blisters"], a: 0, w: "Small foot injuries can heal slowly, so check daily." },
    { q: "Which drink raises blood sugar fastest?", o: ["A sweetened soft drink", "Water", "Plain unsweetened tea"], a: 0, w: "Sugary drinks are absorbed quickly." },
    { q: "Regular activity can...", o: ["Help your body use insulin better", "Never affect sugar", "Be harmful for everyone"], a: 0, w: "Activity improves how well the body uses insulin." },
  ],
  ortho: [
    { q: "Which helps protect your joints?", o: ["Low-impact activity like walking or swimming", "Never moving", "Always lifting heavy"], a: 0, w: "Movement keeps joints supported without heavy strain." },
    { q: "When lifting something heavy you should...", o: ["Bend your knees and keep it close", "Bend from the waist with straight legs", "Twist while lifting"], a: 0, w: "Using your legs and keeping the load close protects your back." },
    { q: "What often eases everyday back aches?", o: ["Gentle movement and changing position", "Weeks of bed rest", "Ignoring posture"], a: 0, w: "Staying gently active usually helps more than long rest." },
    { q: "After a fall, when should you get it checked promptly?", o: ["Severe pain or you cannot bear weight", "Never", "Only after a month"], a: 0, w: "Severe pain or being unable to bear weight can mean a fracture." },
    { q: "If you sit for long stretches, you should...", o: ["Stand and move every 30 to 60 minutes", "Do nothing differently", "Sit even more still"], a: 0, w: "Short movement breaks keep joints and muscles from stiffening." },
  ],
  lung: [
    { q: "What is best for lung health?", o: ["Avoiding smoke", "Breathing smoke from fires", "Holding your breath"], a: 0, w: "Smoke of any kind harms the lungs." },
    { q: "Struggling to breathe at rest or blue lips is...", o: ["An emergency", "Normal", "Fine to ignore"], a: 0, w: "Seek emergency care immediately." },
    { q: "On poor air-quality days it helps to...", o: ["Limit hard outdoor exercise", "Run outside", "Open every window"], a: 0, w: "Avoiding exertion outdoors lowers how much polluted air you breathe in." },
    { q: "If you use an inhaler, what should you bring to your visit?", o: ["The inhaler and how often you use it", "Nothing", "Only the box"], a: 0, w: "The doctor can check your technique and how often you need it." },
    { q: "Slow deep breathing exercises can...", o: ["Help you relax and use your lungs fully", "Damage your lungs", "Replace medicines"], a: 0, w: "They support relaxation but never replace prescribed treatment." },
  ],
  gastro: [
    { q: "What can help with acidity or heartburn?", o: ["Smaller meals and not lying down right after eating", "Large late-night meals", "Skipping water"], a: 0, w: "Smaller meals and staying upright reduce reflux." },
    { q: "Which fluid is important during diarrhoea?", o: ["Oral rehydration solution", "Alcohol", "Nothing"], a: 0, w: "It replaces water and salts you lose." },
    { q: "What supports digestion?", o: ["Fibre and regular meal times", "Skipping meals", "Eating very fast"], a: 0, w: "Fibre and routine keep the gut working steadily." },
    { q: "Blood in stool or vomit should...", o: ["Be checked urgently", "Be ignored", "Wait for a month"], a: 0, w: "It can signal a serious problem." },
    { q: "What is useful to note about stomach upset?", o: ["Which foods seem to trigger it", "Nothing", "Only the day"], a: 0, w: "Food triggers are a key clue for your doctor." },
  ],
  skin: [
    { q: "What protects skin most on bright days?", o: ["Sunscreen and shade", "Baby oil", "Nothing"], a: 0, w: "Broad-spectrum sunscreen with shade lowers UV damage." },
    { q: "What helps dry, itchy skin?", o: ["Regular moisturising", "Long very hot showers", "Scratching hard"], a: 0, w: "Moisturising protects the skin barrier." },
    { q: "Why photograph a rash over several days?", o: ["It shows changes to your doctor", "It makes it go away", "There is no reason"], a: 0, w: "Rashes often look different by the time of the visit." },
    { q: "A mole that changes shape, colour or size should...", o: ["Be checked by a doctor", "Be picked off at home", "Be ignored"], a: 0, w: "Changing moles deserve a professional look." },
    { q: "What is a good habit with new skin products?", o: ["Patch-test first", "Use many at once", "Skip the label"], a: 0, w: "A patch test shows reactions before you use it widely." },
  ],
  eye: [
    { q: "In the 20-20-20 rule, you look 20 feet away every 20 minutes for...", o: ["20 seconds", "20 minutes", "2 seconds"], a: 0, w: "Short breaks relax the focusing muscles." },
    { q: "Sudden loss of vision is...", o: ["An emergency", "Nothing to worry about", "Fine to leave overnight"], a: 0, w: "Get urgent care straight away." },
    { q: "What eases eye strain at screens?", o: ["Regular breaks and good lighting", "Staring without blinking", "Maximum brightness in the dark"], a: 0, w: "Breaks, blinking and balanced light help." },
    { q: "Rubbing itchy eyes hard can...", o: ["Irritate or injure them", "Cure allergies", "Improve vision"], a: 0, w: "Rubbing makes irritation worse." },
    { q: "Why bring your current glasses to the visit?", o: ["It helps measure changes in your prescription", "It is not useful", "Only for show"], a: 0, w: "The doctor can compare your old and new prescription." },
  ],
  dental: [
    { q: "How often should you brush with fluoride toothpaste?", o: ["Twice a day", "Once a week", "Only when it hurts"], a: 0, w: "Twice daily removes plaque and strengthens enamel." },
    { q: "What cleans between teeth?", o: ["Floss or interdental brushes", "Nothing", "Only mouthwash"], a: 0, w: "Brushes alone miss the spaces between teeth." },
    { q: "Which is hardest on teeth when sipped all day?", o: ["Sugary drinks", "Water", "Plain milk"], a: 0, w: "Constant sugar keeps feeding the bacteria that cause cavities." },
    { q: "Facial swelling with a toothache needs...", o: ["Prompt care", "Waiting a week", "Ignoring it"], a: 0, w: "It can mean a spreading infection." },
    { q: "How often should you replace your toothbrush?", o: ["About every 3 months", "Every 3 years", "Never"], a: 0, w: "Worn bristles clean less well." },
  ],
  mental: [
    { q: "What can help when you feel overwhelmed?", o: ["Slow breathing and talking to someone you trust", "Staying isolated", "Skipping sleep"], a: 0, w: "Calming your body and reaching out both help." },
    { q: "Regular sleep and activity can...", o: ["Support your mood", "Always worsen it", "Have no effect"], a: 0, w: "Routine, movement and rest support mental wellbeing." },
    { q: "If you have thoughts of harming yourself, you should...", o: ["Contact emergency services or a crisis helpline right away", "Keep it to yourself", "Wait it out alone"], a: 0, w: "You deserve support. Reach out to someone now." },
    { q: "Why note your mood each day?", o: ["It reveals patterns and triggers to share", "To judge yourself", "There is no reason"], a: 0, w: "Patterns help your clinician understand what is going on." },
    { q: "Caffeine late in the day can...", o: ["Disturb sleep and add to jitters", "Calm everyone", "Replace sleep"], a: 0, w: "It can keep you awake and on edge." },
  ],
};
function DailyQuiz({ topic, uid }) {
  const bank = QUIZ_BANK[topic] || QUIZ_BANK.general;
  const title = (PREP_GUIDE[topic] || PREP_GUIDE.general).title;
  // The cursor moves on by 3 each time a round is finished, so every new round is a different set.
  const [cursor, setCursor] = useLocalState("aegiscare_quizpos_" + uid + "_" + topic, 0);
  const build = c => [0, 1, 2].map(k => bank[(c + k) % bank.length]).map(q => { const order = shuffled(q.o.map((_, x) => x)); return { q: q.q, o: order.map(x => q.o[x]), a: order.indexOf(q.a), w: q.w }; });
  const [qs, setQs] = useState(() => build(cursor));
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState(0);
  const [fin, setFin] = useState(false);
  const choose = x => { if (picked !== null) return; setPicked(x); if (x === qs[i].a) setScore(s => s + 1); };
  const next = () => {
    if (i === qs.length - 1) { setCursor(c => c + 3); setFin(true); } else { setI(i + 1); setPicked(null); }
  };
  const restart = () => { setQs(build(cursor)); setI(0); setPicked(null); setScore(0); setFin(false); };
  return <section className="panel act-card">
    <p className="n">QUIZ · {title.toUpperCase()}</p>
    {!fin && <>
      <span className="small muted">Question {i + 1} of {qs.length}</span>
      <h2 className="act-h" style={{ margin: "6px 0 12px" }}>{qs[i].q}</h2>
      <div className="act-opts">
        {qs[i].o.map((o, x) => <button key={o} type="button" disabled={picked !== null} className={"act-opt" + (picked !== null && x === qs[i].a ? " ok" : picked === x ? " bad" : "")} onClick={() => choose(x)}>{o}</button>)}
      </div>
      {picked !== null && <p className="mf-w" style={{ marginTop: 12 }}><b>{picked === qs[i].a ? "Correct. " : "Not quite. "}</b>{qs[i].w}</p>}
      {picked !== null && <div className="act-row" style={{ marginTop: 12 }}><button type="button" className="btn pri" onClick={next}>{i === qs.length - 1 ? "See my score" : "Next question"}</button></div>}
    </>}
    {fin && <div className="act-flow"><h2 className="act-h">You scored {score} out of {qs.length}</h2><p className="muted">{score === qs.length ? "Full marks! " : ""}Ready for another? A new set of questions is waiting.</p><button type="button" className="btn pri" onClick={restart}>Play a new set</button></div>}
  </section>;
}

/* ---------- 3. Visit tools ---------- */
const nowLocal = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
const fmtWhen = w => { const d = new Date(w); return isNaN(d) ? w : d.toLocaleString([], { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }); };

function SymptomDiary({ uid }) {
  const [rows, setRows] = useLocalState("aegiscare_diary_" + uid, []);
  const [f, setF] = useState({ symptom: "", when: nowLocal(), trigger: "", dur: "", unit: "minutes" });
  const set = k => e => setF({ ...f, [k]: e.target.value });
  const add = e => {
    e.preventDefault();
    if (!f.symptom.trim()) return;
    setRows([{ id: Date.now(), ...f, symptom: f.symptom.trim(), trigger: f.trigger.trim() }, ...rows].slice(0, 200));
    setF({ symptom: "", when: nowLocal(), trigger: "", dur: "", unit: f.unit });
  };
  const lines = rows.map(r => fmtWhen(r.when) + ": " + r.symptom + (r.trigger ? " | trigger: " + r.trigger : "") + (r.dur ? " | lasted " + r.dur + " " + r.unit : ""));
  return <section className="panel act-card">
    <p className="n">SYMPTOM DIARY</p>
    <h2 className="act-h">Note it now, show your doctor later</h2>
    <form onSubmit={add} className="act-form">
      <label>What did you notice?<input className="act-in" value={f.symptom} onChange={set("symptom")} placeholder="e.g. headache behind the eyes" required /></label>
      <label>When did it start?<input className="act-in" type="datetime-local" value={f.when} onChange={set("when")} /></label>
      <label>Possible trigger (optional)<input className="act-in" value={f.trigger} onChange={set("trigger")} placeholder="e.g. long screen time, skipped lunch" /></label>
      <label>How long did it last?<span className="act-row" style={{ flexWrap: "nowrap" }}>
        <input className="act-in" type="number" min="0" value={f.dur} onChange={set("dur")} placeholder="30" style={{ width: 90 }} />
        <select className="act-in" value={f.unit} onChange={set("unit")}><option>minutes</option><option>hours</option><option>days</option></select></span></label>
      <button type="submit" className="btn pri">Add entry</button>
    </form>
    {rows.length > 0 && <ul className="act-list">
      {rows.slice(0, 8).map(r => <li key={r.id}><span><b>{r.symptom}</b><small>{fmtWhen(r.when)}{r.trigger ? " · trigger: " + r.trigger : ""}{r.dur ? " · lasted " + r.dur + " " + r.unit : ""}</small></span>
        <button type="button" className="act-x" aria-label={"Delete " + r.symptom} onClick={() => setRows(rows.filter(x => x.id !== r.id))}>✕</button></li>)}
    </ul>}
    {rows.length > 8 && <p className="small muted">Showing the latest 8 of {rows.length}. The summary includes all of them.</p>}
    {rows.length === 0 && <p className="small muted" style={{ marginTop: 12 }}>No entries yet. Add one above.</p>}
    <ExportBar title="Symptom diary" lines={lines} />
    <p className="small muted" style={{ marginTop: 10 }}>Saved only in this browser. If symptoms are severe or sudden, seek urgent medical help instead of logging them.</p>
  </section>;
}

function QuestionBuilder({ topic, uid }) {
  const base = ((PREP_GUIDE[topic] || PREP_GUIDE.general).ask || []).slice(0, 8);
  const suggestions = base.length ? base : ["What do you think is causing my symptoms?", "Which tests do I need and when will I get results?", "What are my treatment options and their risks?", "Which warning signs mean I should come back sooner?", "Should I change my diet, activity or sleep?", "How long until I should feel better?"];
  const [st, setSt] = useLocalState("aegiscare_questions_" + uid, { picked: [], custom: [] });
  const [txt, setTxt] = useState("");
  const all = [...suggestions, ...st.custom];
  const toggle = q => setSt({ ...st, picked: st.picked.includes(q) ? st.picked.filter(x => x !== q) : [...st.picked, q] });
  const add = e => { e.preventDefault(); const q = txt.trim(); if (!q || all.includes(q)) { setTxt(""); return; } setSt({ picked: [...st.picked, q], custom: [...st.custom, q] }); setTxt(""); };
  const drop = q => setSt({ picked: st.picked.filter(x => x !== q), custom: st.custom.filter(x => x !== q) });
  const lines = all.filter(q => st.picked.includes(q));
  return <section className="panel act-card">
    <p className="n">QUESTION BUILDER</p>
    <h2 className="act-h">Questions to ask your doctor</h2>
    <p className="muted small" style={{ margin: "4px 0 12px" }}>Tick the ones you want to ask and add your own. Then print a card to take with you.</p>
    <ul className="act-checks">
      {all.map(q => <li key={q}><label><input type="checkbox" checked={st.picked.includes(q)} onChange={() => toggle(q)} /><span>{q}</span></label>
        {st.custom.includes(q) && <button type="button" className="act-x" aria-label="Remove question" onClick={() => drop(q)}>✕</button>}</li>)}
    </ul>
    <form onSubmit={add} className="act-row" style={{ marginTop: 12, flexWrap: "nowrap" }}>
      <input className="act-in" style={{ flex: 1 }} value={txt} onChange={e => setTxt(e.target.value)} placeholder="Add your own question" aria-label="Add your own question" />
      <button type="submit" className="btn">Add</button>
    </form>
    <p className="small muted" style={{ margin: "10px 0 0" }}>{lines.length} question{lines.length === 1 ? "" : "s"} selected.</p>
    <ExportBar title="Questions for my doctor" lines={lines} />
  </section>;
}

const MED_TIMES = ["Morning", "Afternoon", "Evening", "Night", "With meals", "As needed"];
function MedicineList({ uid }) {
  const [rows, setRows] = useLocalState("aegiscare_meds_" + uid, []);
  const [f, setF] = useState({ name: "", dose: "", when: "Morning", note: "" });
  const set = k => e => setF({ ...f, [k]: e.target.value });
  const add = e => { e.preventDefault(); if (!f.name.trim()) return; setRows([...rows, { id: Date.now(), ...f, name: f.name.trim(), dose: f.dose.trim(), note: f.note.trim() }].slice(0, 60)); setF({ name: "", dose: "", when: f.when, note: "" }); };
  const lines = rows.map(r => r.name + (r.dose ? " " + r.dose : "") + " | " + r.when + (r.note ? " | " + r.note : ""));
  return <section className="panel act-card">
    <p className="n">MEDICINE LIST</p>
    <h2 className="act-h">What I take and when</h2>
    <form onSubmit={add} className="act-form">
      <label>Medicine or supplement<input className="act-in" value={f.name} onChange={set("name")} placeholder="e.g. Metformin" required /></label>
      <label>Dose<input className="act-in" value={f.dose} onChange={set("dose")} placeholder="e.g. 500 mg" /></label>
      <label>When<select className="act-in" value={f.when} onChange={set("when")}>{MED_TIMES.map(t => <option key={t}>{t}</option>)}</select></label>
      <label>Note (optional)<input className="act-in" value={f.note} onChange={set("note")} placeholder="e.g. after food" /></label>
      <button type="submit" className="btn pri">Add to list</button>
    </form>
    {rows.length > 0 ? <ul className="act-list">
      {rows.map(r => <li key={r.id}><span><b>{r.name}{r.dose ? " · " + r.dose : ""}</b><small>{r.when}{r.note ? " · " + r.note : ""}</small></span>
        <button type="button" className="act-x" aria-label={"Remove " + r.name} onClick={() => setRows(rows.filter(x => x.id !== r.id))}>✕</button></li>)}
    </ul> : <p className="small muted" style={{ marginTop: 12 }}>Your list is empty. Add what you take.</p>}
    <ExportBar title="My medicines" lines={lines} />
    <p className="small muted" style={{ marginTop: 10 }}>Saved only in this browser. Never change a dose without asking your doctor or pharmacist.</p>
  </section>;
}

// Track (mood & body check-in) was removed from the patient Activities page; Learn and Prepare remain.
const ACT_TABS = [["learn", "Learn", "bulb"], ["prepare", "Prepare", "clipboard"]];
const PREP_STEPS = ["Reason", "Prepare", "Notes", "Summary"];

function CheckList({ items, prefix, checked, onToggle }) {
  return <ul className="act-list">
    {items.map((text, i) => {
      const id = prefix + i;
      return <li key={id} className="act-check">
        <input type="checkbox" id={"vp-" + id} checked={!!checked[id]} onChange={() => onToggle(id)} />
        <label htmlFor={"vp-" + id}>{text}</label>
      </li>;
    })}
  </ul>;
}

function VisitPrep({ uid, initialTopic }) {
  const [st, setSt] = useLocalState("aegiscare_visitprep_" + uid, { topic: "", checked: {}, notes: "", meds: "" });
  const [step, setStep] = useState(0);
  const [copied, setCopied] = useState(false);
  const topic = st.topic || initialTopic || "";
  const g = topic && PREP_GUIDE[topic] ? PREP_GUIDE[topic] : null;
  const topics = [...PREP_ORDER, "general"].filter(k => PREP_GUIDE[k]);

  const pickTopic = k => setSt(s => (s.topic === k ? s : { ...s, topic: k, checked: {} }));
  const toggle = id => setSt(s => ({ ...s, checked: { ...s.checked, [id]: !s.checked[id] } }));
  const setField = (k, v) => setSt(s => ({ ...s, [k]: v }));
  const reset = () => { setSt({ topic: "", checked: {}, notes: "", meds: "" }); setStep(0); setCopied(false); };
  const today = new Date().toLocaleDateString();

  const summaryText = () => {
    if (!g) return "";
    const mark = (prefix, items) => items.map((t, i) => (st.checked[prefix + i] ? "[x] " : "[ ] ") + t);
    return [
      "Visit preparation: " + g.title,
      "Prepared " + today,
      "",
      "Before the visit:", ...mark("todo", g.todo), "",
      "Bring with you:", ...mark("bring", g.bring), "",
      "Questions to ask:", ...mark("ask", g.ask), "",
      "Symptoms and when they started:", st.notes || "Not added", "",
      "Medicines and doses:", st.meds || "Not added", "",
      "Seek urgent care now if you have:", ...g.urgent.map(u => "- " + u),
    ].join("\n");
  };

  const navBar = (canNext) => <div className="act-nav act-noprint">
    {step > 0 && <button type="button" className="act-btn ghost" onClick={() => setStep(step - 1)}>Back</button>}
    {step < PREP_STEPS.length - 1 && <button type="button" className="act-btn" disabled={!canNext} onClick={() => setStep(step + 1)}>Next</button>}
  </div>;

  return <section className="panel act-card" aria-label="Visit preparation">
    <p className="n">VISIT PREPARATION</p>
    <h2 className="ph2" style={{ margin: "4px 0 12px" }}>Get ready for your appointment</h2>
    <ol className="act-steps act-noprint" aria-label="Steps">
      {PREP_STEPS.map((label, i) => <li key={label}>
        <button type="button" className={"act-step" + (step === i ? " on" : "")} aria-current={step === i ? "step" : undefined} onClick={() => setStep(i)}>{i + 1}. {label}</button>
      </li>)}
    </ol>

    {step === 0 && <div className="act-flow">
      <h3 className="act-h3">What is your visit about?</h3>
      <p className="small muted" style={{ margin: 0 }}>Choose the closest match. You can change it at any time.</p>
      <div className="act-topics">
        {topics.map(k => <button key={k} type="button" className={"act-topic" + (topic === k ? " on" : "")} onClick={() => pickTopic(k)}>
          <Gl n={PREP_GUIDE[k].icon} /> <span>{PREP_GUIDE[k].title}</span>
        </button>)}
      </div>
      {navBar(!!g)}
    </div>}

    {step === 1 && <div className="act-flow">
      {!g ? <p className="muted">Choose a reason for your visit first.</p> : <>
        <p style={{ margin: 0 }}>{g.intro}</p>
        <h3 className="act-h3">Before your visit</h3>
        <CheckList items={g.todo} prefix="todo" checked={st.checked} onToggle={toggle} />
        <h3 className="act-h3">Bring with you</h3>
        <CheckList items={g.bring} prefix="bring" checked={st.checked} onToggle={toggle} />
        <h3 className="act-h3">Questions to ask</h3>
        <p className="small muted" style={{ margin: 0 }}>Tick the questions you want to raise.</p>
        <CheckList items={g.ask} prefix="ask" checked={st.checked} onToggle={toggle} />
        <div className="act-warn" role="note">
          <strong>Seek urgent care now if you have:</strong>
          <ul className="act-list">{g.urgent.map((u, i) => <li key={i}>{u}</li>)}</ul>
        </div>
      </>}
      {navBar(!!g)}
    </div>}

    {step === 2 && <div className="act-flow">
      <label className="act-field">Symptoms: what have you noticed, and since when?
        <textarea className="act-area" value={st.notes} onChange={e => setField("notes", e.target.value)} />
      </label>
      <label className="act-field">Medicines: names and doses, if you know them
        <textarea className="act-area" value={st.meds} onChange={e => setField("meds", e.target.value)} />
      </label>
      {navBar(!!g)}
    </div>}

    {step === 3 && <div className="act-flow">
      {!g ? <p className="muted">Choose a reason for your visit first.</p> : <>
        <div className="act-print" aria-label="Visit summary">
          <h2 className="ph2">Visit summary: {g.title}</h2>
          <p className="small">Prepared {today}. General information to bring to your appointment. Not a medical record.</p>
          <h3 className="act-h3">Before the visit</h3>
          <ul className="act-list">{g.todo.map((t, i) => <li key={i}>{st.checked["todo" + i] ? "✔ " : "○ "}{t}</li>)}</ul>
          <h3 className="act-h3">Bring with you</h3>
          <ul className="act-list">{g.bring.map((t, i) => <li key={i}>{st.checked["bring" + i] ? "✔ " : "○ "}{t}</li>)}</ul>
          <h3 className="act-h3">Questions to ask</h3>
          <ul className="act-list">{g.ask.map((t, i) => <li key={i}>{st.checked["ask" + i] ? "✔ " : "○ "}{t}</li>)}</ul>
          <h3 className="act-h3">Symptoms</h3><p style={{ whiteSpace: "pre-wrap" }}>{st.notes || "Not added"}</p>
          <h3 className="act-h3">Medicines and doses</h3><p style={{ whiteSpace: "pre-wrap" }}>{st.meds || "Not added"}</p>
          <h3 className="act-h3">Seek urgent care now if you have</h3>
          <ul className="act-list">{g.urgent.map((u, i) => <li key={i}>{u}</li>)}</ul>
        </div>
        <div className="act-nav act-noprint">
          <button type="button" className="act-btn" onClick={() => window.print()}>Print summary</button>
          <button type="button" className="act-btn ghost" onClick={async () => { if (await copyText(summaryText())) setCopied(true); }}>{copied ? "Copied" : "Copy as text"}</button>
          <button type="button" className="act-btn ghost" onClick={reset}>Start over</button>
        </div>
        <p className="small muted act-noprint" style={{ margin: 0 }}>Your entries stay on this device only.</p>
      </>}
      {step > 0 && navBar(false)}
    </div>}
  </section>;
}

function PatientActivities({ auth, go, apiBaseUrl }) {
  const uid = (auth && (auth.email || auth.id || auth.sub)) || "guest";
  const stored = (() => { try { return JSON.parse(sessionStorage.getItem("aegiscare_care_search") || "null") || {}; } catch (_) { return {}; } })();
  const startTopic = stored.prepTopic && PREP_GUIDE[stored.prepTopic] ? stored.prepTopic : "";
  const [tab, setTab] = useState(() => {
    try { const t = sessionStorage.getItem("aegiscare_act_tab"); sessionStorage.removeItem("aegiscare_act_tab"); if (t === "learn" || t === "prepare") return t; } catch (_) { }
    return "learn";
  });
  const [trackView, setTrackView] = useState("checkin");
  const [learnView, setLearnView] = useState("quiz");

  return <div className="page">
    <PageHead title="Wellbeing & visit prep" sub="Track how you're feeling, learn the basics, and get ready for your appointments." />
    <div className="act-tabs" role="tablist" aria-label="Wellbeing sections">
      {ACT_TABS.map(([k, l, ic]) => <button key={k} type="button" role="tab" id={"act-tab-" + k} aria-controls="act-panel" aria-selected={tab === k} className={"act-tab" + (tab === k ? " on" : "")} onClick={() => setTab(k)}>
        <Gl n={ic} /> {l}
      </button>)}
    </div>
    <p className="act-note">Your entries stay on this device. This section offers general wellbeing information, not medical advice. In an emergency, call 112 or your local emergency number.</p>

    <div id="act-panel" role="tabpanel" aria-labelledby={"act-tab-" + tab}>
      {tab === "track" && <>
        <Seg label="Tracking" value={trackView} onChange={setTrackView} options={[["checkin", "Mood & energy"], ["scan", "Body check-in"]]} />
        {trackView === "checkin" ? <MoodCheckin uid={uid} /> : <BodyScan />}
      </>}
      {tab === "learn" && <>
        <Seg label="Learning" value={learnView} onChange={setLearnView} options={[["quiz", "Knowledge check"], ["myth", "Fact or myth"]]} />
        {learnView === "quiz" ? <DailyQuiz topic={startTopic || "general"} uid={uid} /> : <MythFact />}
      </>}
      {tab === "prepare" && <>
        <PrepareForVisit apiBaseUrl={apiBaseUrl} go={go} />
        <VisitPrep uid={uid} initialTopic={startTopic} />
      </>}
    </div>
  </div>;
}

function scopeReviewsToOrg(orgName, reviews) {
  const name = String(orgName || "").trim().toLowerCase();
  if (!name) return { scoped: reviews, matched: false };
  const words = name.split(/\s+/).filter(w => w.length > 2 && !["the", "and", "of", "hospital", "clinic", "hospitals", "clinics", "group", "care", "centre", "center"].includes(w));
  const matches = reviews.filter(r => {
    const clinic = String(r.clinic || "").trim().toLowerCase();
    if (!clinic) return false;
    if (clinic.includes(name) || name.includes(clinic)) return true;
    return words.length > 0 && words.some(w => clinic.includes(w));
  });
  return matches.length ? { scoped: matches, matched: true } : { scoped: reviews, matched: false };
}

function OrgDashboard({ auth, reviews, go }) {
  const profile = auth?.profile || {};
  const orgName = profile.org_name || auth?.name || "Your organization";
  const [tab, setTab] = useState("overview");

  const { scoped, matched } = useMemo(() => scopeReviewsToOrg(profile.org_name, reviews), [profile.org_name, reviews]);
  const neg = scoped.filter(r => r.sentiment === "Negative");
  const pending = scoped.filter(r => r.status === "pending");
  const avgSeverity = neg.length ? (neg.reduce((a, r) => a + r.severity, 0) / neg.length).toFixed(1) : "—";
  const totalActionPlans = scoped.reduce((a, r) => a + (r.actionPlans?.length || 0), 0);

  const categories = useMemo(() => {
    const m = {}; neg.forEach(r => m[r.category] = (m[r.category] || 0) + 1);
    return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ k, v, pct: Math.round(v / (neg.length || 1) * 100) }));
  }, [scoped]);

  const branches = useMemo(() => {
    const m = {}; scoped.forEach(r => { const c = r.clinic || "Unlisted location"; (m[c] ||= []).push(r); });
    return Object.entries(m).map(([k, rows]) => ({ name: k, count: rows.length, negative: rows.filter(r => r.sentiment === "Negative").length })).sort((a, b) => b.count - a.count);
  }, [scoped]);

  const doctors = useMemo(() => {
    const m = {}; scoped.forEach(r => { (m[r.doctor] ||= []).push(r); });
    return Object.entries(m).map(([name, rows]) => ({
      name, count: rows.length,
      negative: rows.filter(r => r.sentiment === "Negative").length,
      avgSeverity: (rows.reduce((a, r) => a + r.severity, 0) / rows.length).toFixed(1),
    })).sort((a, b) => b.negative - a.negative || b.count - a.count).slice(0, 12);
  }, [scoped]);

  const tabs = [["overview", "Overview"], ["team", "Team & branches"]];
  const quickLinks = [["reviews", "Reviews", "reviews"], ["investigation", "Investigation", "invest"], ["action", "Action center", "action"], ["reports", "Reports", "reports"], ["approval", "Approvals", "approval"]];

  return <div className="page">
    <div className="page-head">
      <div>
        <p className="n">YOUR ORGANIZATION</p>
        <h1 className="h1">Welcome{orgName ? `, ${orgName}` : ""}</h1>
        <p className="muted">{profile.org_type ? `${profile.org_type} · ` : ""}{profile.city || "Location not set"} — what your patients are saying, organized for your team.</p>
      </div>
      <button className="btn" onClick={() => go("onboarding")}>Edit profile</button>
    </div>

    {!matched && profile.org_name && <div className="panel" role="status" style={{ marginBottom: 20, borderColor: "var(--warn)" }}>
      <b>Showing all reviews</b>
      <p className="small muted" style={{ margin: "6px 0 0" }}>No reviews currently list a clinic/hospital name matching "{profile.org_name}", so this view shows the full dataset. Review clinic names will narrow this automatically once they match.</p>
    </div>}

    <div className="grid3" style={{ marginBottom: 20 }}>
      <div className="panel"><p className="small muted">Reviews monitored</p><div className="h1">{scoped.length}</div><p className="small muted">{matched ? "Matched to your organization" : "Across all monitored locations"}</p></div>
      <div className="panel"><p className="small muted">Awaiting approval</p><div className="h1">{pending.length}</div><p className="small muted">{pending.length ? "Needs a decision" : "Nothing waiting on you"}</p></div>
      <div className="panel"><p className="small muted">Action plans</p><div className="h1">{totalActionPlans}</div><p className="small muted">Avg severity {avgSeverity} / 5</p></div>
    </div>

    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 18 }}>
      {tabs.map(([key, label]) => <button key={key} className={"btn" + (tab === key ? " pri" : "")} onClick={() => setTab(key)}>{label}</button>)}
    </div>

    {tab === "overview" && <>
      <div className="cols" style={{ marginBottom: 20 }}>
        <section className="panel" style={{ marginTop: 0 }}>
          <h2 className="ph2">Why patients are unhappy <small>Complaint categories</small></h2>
          {categories.length ? <div className="row" style={{ gap: 22, alignItems: "center", flexWrap: "wrap" }}>
            <DonutChart data={categories} />
            <div style={{ flex: "1 1 160px", minWidth: 160 }}>
              {categories.map(c => <div className="rowline" key={c.k}><CatDot c={c.k} /><b>{c.v} · {c.pct}%</b></div>)}
            </div>
          </div> : <p className="muted" style={{ margin: 0 }}>No negative reviews in this view yet.</p>}
        </section>
        <section className="panel" style={{ marginTop: 0 }}>
          <h2 className="ph2">Top locations <small>By review volume</small></h2>
          {branches.length ? branches.slice(0, 6).map((b, i) => <BarRow key={b.name} label={b.name} value={b.count} max={branches[0].count} suffix={b.negative ? ` (${b.negative} negative)` : ""} dim={i !== 0} />) : <p className="muted" style={{ margin: 0 }}>No location data yet.</p>}
        </section>
      </div>
      <section className="panel">
        <h2 className="ph2">Jump into the workflow</h2>
        <p className="small muted" style={{ marginBottom: 14 }}>These pages work the same as before — they just weren't the first thing you saw.</p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {quickLinks.map(([k, l, ic]) => <button key={k} className="btn" onClick={() => go(k)} style={{ display: "inline-flex", alignItems: "center", gap: 8 }}><Icon n={ic} />{l}</button>)}
        </div>
      </section>
    </>}

    {tab === "team" && <div className="grid2" style={{ alignItems: "start" }}>
      <section className="panel">
        <p className="n">BRANCHES</p><h2 className="ph2">Locations in your data</h2>
        <p className="small muted" style={{ marginBottom: 12 }}>Derived from the clinic/hospital name on each review. Dedicated branch management (adding locations by hand) isn't connected to a backend table yet.</p>
        {branches.length ? <div style={{ display: "grid", gap: 10 }}>{branches.map(b => <div key={b.name} className="rowline"><span>{b.name}</span><b>{b.count} review{b.count === 1 ? "" : "s"}{b.negative ? ` · ${b.negative} negative` : ""}</b></div>)}</div> : <p className="muted">No locations yet.</p>}
      </section>
      <section className="panel">
        <p className="n">DOCTORS</p><h2 className="ph2">Team in your data</h2>
        <p className="small muted" style={{ marginBottom: 12 }}>Derived from reviews, ranked by negative feedback. Roles and invitations aren't wired up yet — this is a read-only view for now.</p>
        {doctors.length ? <div style={{ display: "grid", gap: 10 }}>{doctors.map(d => <div key={d.name} className="rowline"><span>{d.name}</span><b>{d.count} review{d.count === 1 ? "" : "s"} · avg sev {d.avgSeverity}</b></div>)}</div> : <p className="muted">No doctors yet.</p>}
      </section>
    </div>}
  </div>;
}

/* ======================= Doctor portal: own reviews, complaints & queries, public profile ======================= */
const SENT_CHIP = { positive: "approved", negative: "rejected", neutral: "pending" };
const SentChip = ({ s }) => <span className={"chip " + (SENT_CHIP[s] || "pending")}>{s || "neutral"}</span>;
const StarRow = ({ v }) => { const n = Math.round(Number(v) || 0); return <span className="dp-stars" aria-label={`${n} out of 5 stars`}>{[1, 2, 3, 4, 5].map(i => <span key={i} className={i <= n ? "on" : ""}>★</span>)}</span>; };
const DemoBadge = () => <span className="chip" title="Sample data so you can try every feature. Switch it off in My reviews.">Demo</span>;
function useDoctorApi(apiBaseUrl, path) {
  const base = apiBase(apiBaseUrl);
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const load = useCallback(async () => {
    try { setData(await readJsonOrThrow(await apiFetch(`${base}${path}`), "Could not load")); setErr(""); }
    catch (e) { setErr(e.message); }
  }, [base, path]);
  useEffect(() => { load(); }, [load]);
  return { base, data, setData, err, setErr, load };
}
const sendJson = async (url, method, body, fallback) => readJsonOrThrow(await apiFetch(url, { method, headers: { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) }), fallback);

function DemoNotice({ on, base, onChange }) {
  const [busy, setBusy] = useState(false);
  if (!on) return null;
  const off = async () => { setBusy(true); try { await sendJson(`${base}/doctor/me/identity`, "PUT", { show_demo: false }, "Could not update"); onChange && onChange(); } finally { setBusy(false); } };
  return <div className="panel dp-demo" role="note" style={{ display: "flex", gap: 12, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", marginBottom: 16 }}>
    <span className="small"><b>Demo data is on.</b> Sample reviews, complaints and queries are mixed in (marked <i>Demo</i>) so you can try every feature. Your real reviews appear alongside them.</span>
    <button className="btn" onClick={off} disabled={busy}>{busy ? "Removing…" : "Remove demo data"}</button>
  </div>;
}

function TrendBars({ trend = [] }) {
  const max = Math.max(1, ...trend.map(t => t.positive + t.negative + t.neutral));
  return <div className="dp-trend" role="img" aria-label="Reviews per month, positive, neutral and negative">
    {trend.map(t => { const total = t.positive + t.neutral + t.negative; return <div key={t.month} className="dp-col">
      <div className="dp-stack" style={{ height: `${(total / max) * 100}%` }} title={`${t.positive} positive · ${t.neutral} neutral · ${t.negative} negative`}>
        {t.negative > 0 && <i className="neg" style={{ flex: t.negative }} />}{t.neutral > 0 && <i className="neu" style={{ flex: t.neutral }} />}{t.positive > 0 && <i className="pos" style={{ flex: t.positive }} />}
      </div>
      <span className="small muted">{new Date(t.month + "-01T00:00:00").toLocaleDateString([], { month: "short" })}</span>
    </div>; })}
  </div>;
}

function ReviewCard({ r, base, onChanged, compact = false }) {
  const [reply, setReply] = useState(r.reply || r.suggested_reply || "");
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const saveReply = async () => { setBusy(true); setMsg(""); try { await sendJson(`${base}/doctor/me/reviews/${encodeURIComponent(r.key)}/reply`, "PUT", { reply }, "Could not save"); setMsg("Reply saved."); setOpen(false); onChanged && onChanged(); } catch (e) { setMsg(e.message); } finally { setBusy(false); } };
  const notMe = async () => { setBusy(true); try { await sendJson(`${base}/doctor/me/reviews/${encodeURIComponent(r.key)}/hide`, "POST", undefined, "Could not hide"); onChanged && onChanged(); } catch (e) { setMsg(e.message); setBusy(false); } };
  return <article className="dp-review">
    <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", alignItems: "flex-start" }}>
      <div><StarRow v={r.rating} /> <b style={{ marginLeft: 6 }}>{r.reviewer || "Patient"}</b> <span className="small muted">· {fmtDate(r.date)}{r.clinic ? ` · ${r.clinic}` : ""}</span></div>
      <div className="row" style={{ gap: 6 }}>{r.demo && <DemoBadge />}<SentChip s={r.sentiment} />{r.category && r.category !== "Uncategorised" && <span className="chip">{r.category}</span>}</div>
    </div>
    <p style={{ margin: "8px 0", lineHeight: 1.55 }}>{r.text}</p>
    {!compact && <>
      {r.analysed && r.summary && <p className="small muted" style={{ margin: "0 0 8px" }}><b>AI analysis:</b> {r.summary}{r.severity ? ` · severity ${r.severity}/5` : ""}</p>}
      {r.reply && !open && <div className="dp-reply"><span className="small muted">Your reply</span><p style={{ margin: "4px 0 0" }}>{r.reply}</p></div>}
      {open && <div className="field" style={{ margin: "8px 0 0" }}><label className="fl" htmlFor={`rp-${r.key}`}>Public reply {!r.reply && <span className="muted small">(suggested draft, edit before saving)</span>}</label>
        <textarea id={`rp-${r.key}`} className="f" rows="3" value={reply} onChange={e => setReply(e.target.value)} /></div>}
      <div className="row" style={{ gap: 8, marginTop: 8, flexWrap: "wrap" }}>
        {open ? <><button className="btn pri" onClick={saveReply} disabled={busy}>Save reply</button><button className="btn" onClick={() => setOpen(false)} disabled={busy}>Cancel</button></>
          : <button className="btn" onClick={() => setOpen(true)}>{r.reply ? "Edit reply" : "Reply"}</button>}
        <button className="btn" onClick={notMe} disabled={busy} title="This review is not about you. It will be hidden from your portal.">Not me</button>
        {msg && <span role="status" className="small" style={{ color: msg.endsWith(".") ? "var(--ok)" : "var(--crit)" }}>{msg}</span>}
      </div>
    </>}
  </article>;
}

function DoctorHome({ apiBaseUrl, auth, go, onHprChange }) {
  const { base, data: s, err, load } = useDoctorApi(apiBaseUrl, "/doctor/me/summary");
  if (err) return <section className="panel"><p role="alert" style={{ color: "var(--crit)" }}>{err}</p><button className="btn" onClick={load}>Try again</button></section>;
  if (!s) return <section className="panel"><p className="muted">Loading your dashboard…</p></section>;
  const p = s.profile || {};
  const total = s.counts.positive + s.counts.neutral + s.counts.negative;
  const pct = k => total ? Math.round((s.counts[k] / total) * 100) : 0;
  return <>
    <PageHead title="My dashboard" sub={`Welcome, ${p.display_name || auth?.name || "Doctor"}. Your reviews, patients' messages and appointments in one place.`}>
      <button className="btn" onClick={() => go("doctor-profile")}>Manage my profile</button>
    </PageHead>
    <DemoNotice on={s.show_demo} base={base} onChange={load} />
    {s.identity && s.identity.claim_status !== "approved" && <div style={{ marginBottom: 16 }}><ClaimStatus identity={s.identity} compact /></div>}
    <div className="panel kpis">
      <div className="kpi"><div className="l">Average rating</div><div className="v">{s.rating ?? "—"}<span className="small muted"> / 5</span></div><div className="d"><StarRow v={s.rating} /></div></div>
      <div className="kpi"><div className="l">Reviews about you</div><div className="v"><KpiVal v={s.review_count} /></div><div className="d">{pct("positive")}% positive · {pct("negative")}% negative</div></div>
      <div className="kpi"><div className="l">Open complaints</div><div className="v"><KpiVal v={s.open_complaints} /></div><div className="d">{s.negative_reviews} negative review{s.negative_reviews === 1 ? "" : "s"}</div></div>
      <div className="kpi"><div className="l">Open queries</div><div className="v"><KpiVal v={s.open_queries} /></div><div className="d">{s.pending_appointments} pending appointment{s.pending_appointments === 1 ? "" : "s"}</div></div>
    </div>
    <div className="grid2" style={{ gap: 16, marginTop: 16 }}>
      <section className="panel" style={{ margin: 0 }}><p className="n" style={{ margin: 0 }}>REVIEW TREND · LAST 6 MONTHS</p>
        <TrendBars trend={s.trend} />
        <div className="row small" style={{ gap: 14 }}><span><i className="dp-key pos" />Positive {s.counts.positive}</span><span><i className="dp-key neu" />Neutral {s.counts.neutral}</span><span><i className="dp-key neg" />Negative {s.counts.negative}</span></div></section>
      <section className="panel" style={{ margin: 0 }}><p className="n" style={{ margin: 0 }}>WHAT PATIENTS RAISE MOST</p>
        {s.top_concerns.length ? <div style={{ display: "grid", gap: 10, marginTop: 12 }}>{s.top_concerns.map(c => <div key={c.category}>
          <div className="row" style={{ justifyContent: "space-between" }}><span>{c.category}</span><b>{c.count}</b></div>
          <div className="dp-bar"><i style={{ width: `${(c.count / s.top_concerns[0].count) * 100}%` }} /></div></div>)}</div>
          : <p className="small muted">No negative themes yet.</p>}
        <div className="row" style={{ gap: 8, marginTop: 14, flexWrap: "wrap" }}><button className="btn pri" onClick={() => go("doctor-inbox")}>Complaints & queries</button><button className="btn" onClick={() => go("doctor-reviews")}>All my reviews</button></div></section>
    </div>
    <WeekdayPanel w={s.weekdays} />
    <ReasonsPanel r={s.reasons} />
    <DoctorQueueCard apiBaseUrl={apiBaseUrl} go={go} />
    <section className="panel" style={{ marginTop: 0 }}>
      <div className="row" style={{ justifyContent: "space-between" }}><p className="n" style={{ margin: 0 }}>LATEST REVIEWS ABOUT YOU</p><button className="btn" onClick={() => go("doctor-reviews")}>View all</button></div>
      {s.latest.length ? <div style={{ display: "grid", gap: 10, marginTop: 10 }}>{s.latest.map(r => <ReviewCard key={r.key} r={r} base={base} compact />)}</div>
        : <p className="small muted">No reviews matched yet. Check the names in <b>My reviews → Matched on</b>.</p>}
    </section>
    <DoctorHprCard apiBaseUrl={apiBaseUrl} onHprChange={onHprChange} />
  </>;
}

const CLAIM_TEXT = {
  pending: ["pending", "Waiting for approval", "Your organisation must approve these names and clinics before your real reviews appear. Demo data stays visible meanwhile."],
  approved: ["approved", "Approved", "Your organisation approved these names and clinics. Matching reviews appear in My reviews."],
  rejected: ["rejected", "Not approved", "Your organisation did not approve the latest change. Edit and save to send it again."],
};
function ClaimStatus({ identity, compact = false }) {
  const [tone, label, text] = CLAIM_TEXT[identity?.claim_status] || CLAIM_TEXT.pending;
  const approved = identity?.approved_names || [];
  return <div className={"dp-claim " + tone} role="status">
    <span className={"chip " + tone}>{label}</span>
    <span className="small">{text}{identity?.claim_note ? <> <b>Note:</b> {identity.claim_note}</> : null}</span>
    {!compact && approved.length > 0 && identity.claim_status !== "approved" && <span className="small muted">Currently matching: {approved.join(", ")}{(identity.approved_clinics || []).length ? ` · ${identity.approved_clinics.join(", ")}` : ""}</span>}
    {!compact && (identity?.pending_added || []).length > 0 && <span className="small muted">{identity.pending_added.length} added review{identity.pending_added.length === 1 ? "" : "s"} waiting for approval.</span>}
  </div>;
}

function WeekdayPanel({ w }) {
  const days = w?.days || [];
  const [sel, setSel] = useState(null);
  const max = Math.max(1, ...days.map(d => d.total));
  const busiest = [...days].sort((a, b) => b.total - a.total)[0];
  const worst = [...days].filter(d => d.negative).sort((a, b) => b.negative - a.negative)[0];
  const pick = sel != null ? days[sel] : (worst || busiest);
  if (!days.length) return null;
  return <section className="panel" style={{ marginTop: 16 }}>
    <div className="row" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
      <p className="n" style={{ margin: 0 }}>WHICH DAY PATIENTS LEAVE REVIEWS</p>
      <span className="small muted">{busiest?.total ? `Most reviews on ${busiest.day}` : ""}{worst ? ` · most negative on ${worst.day}` : ""}</span>
    </div>
    <div className="dp-week">
      {days.map((d, i) => <button key={d.day} type="button" className={"dp-wday" + (pick === d ? " on" : "")} onClick={() => setSel(i)} aria-pressed={pick === d} title={`${d.day}: ${d.positive} positive, ${d.neutral} neutral, ${d.negative} negative`}>
        <div className="dp-wbar"><div className="dp-stack" style={{ height: `${(d.total / max) * 100}%` }}>
          {d.negative > 0 && <i className="neg" style={{ flex: d.negative }} />}{d.neutral > 0 && <i className="neu" style={{ flex: d.neutral }} />}{d.positive > 0 && <i className="pos" style={{ flex: d.positive }} />}
        </div></div>
        <b className="small">{d.total}</b><span className="small muted">{d.day.slice(0, 3)}</span>
      </button>)}
    </div>
    {pick && <div className="dp-dayreasons">
      <p className="small" style={{ margin: "0 0 8px" }}><b>{pick.day}</b> · {pick.total} review{pick.total === 1 ? "" : "s"} ({pick.positive} positive, {pick.neutral} neutral, {pick.negative} negative). Reasons:</p>
      {pick.reasons.length ? <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>{pick.reasons.map(r => <span key={r.category} className="chip" title={`${r.positive} positive · ${r.neutral} neutral · ${r.negative} negative`}>{r.category}: {r.positive ? `${r.positive}↑ ` : ""}{r.negative ? `${r.negative}↓` : ""}{!r.positive && !r.negative ? r.neutral : ""}</span>)}</div> : <span className="small muted">No reviews on this day.</span>}
    </div>}
    <p className="small muted" style={{ margin: "10px 0 0" }}>Tap a day to see its reasons. ↑ positive, ↓ negative.{w.undated ? ` ${w.undated} review${w.undated === 1 ? " has" : "s have"} no exact date and ${w.undated === 1 ? "is" : "are"} not counted.` : ""}</p>
  </section>;
}

function ReasonsPanel({ r }) {
  if (!r) return null;
  const col = (title, list, tone) => <div>
    <p className="n" style={{ margin: 0 }}>{title}</p>
    {list.length ? <div style={{ display: "grid", gap: 10, marginTop: 12 }}>{list.map(c => <div key={c.category}>
      <div className="row" style={{ justifyContent: "space-between" }}><span>{c.category}</span><b>{c.count}</b></div>
      <div className={"dp-bar " + tone}><i style={{ width: `${(c.count / list[0].count) * 100}%` }} /></div></div>)}</div> : <p className="small muted">None yet.</p>}
  </div>;
  return <section className="panel grid2" style={{ gap: 20, marginTop: 16 }}>
    {col("WHY PATIENTS PRAISE YOU", r.positive, "pos")}
    {col("WHY PATIENTS COMPLAIN", r.negative, "neg")}
  </section>;
}

function MatchSettings({ base, identity, onSaved }) {
  const [names, setNames] = useState((identity.name_variants || []).join("\n"));
  const [clinics, setClinics] = useState((identity.clinics || []).join("\n"));
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const save = async () => { setBusy(true); setMsg(""); try { await sendJson(`${base}/doctor/me/identity`, "PUT", { name_variants: splitLines(names), clinics: splitLines(clinics) }, "Could not save"); setMsg("Saved. Sent to your organisation for approval."); onSaved && onSaved(); } catch (e) { setMsg(e.message); } finally { setBusy(false); } };
  return <div style={{ display: "grid", gap: 12 }}>
    <ClaimStatus identity={identity} />
    <p className="small muted" style={{ margin: 0 }}>Reviews whose doctor name matches one of these names are yours. Reviews of these clinics that mention your name also count. Changes are approved by your organisation. Use <b>Not me</b> on any wrong match.</p>
    <div className="grid2" style={{ gap: 12 }}>
      <div className="field" style={{ margin: 0 }}><label className="fl" htmlFor="mt-names">Names you are reviewed under (one per line)</label><textarea id="mt-names" className="f" rows="3" value={names} onChange={e => setNames(e.target.value)} placeholder={"Dr. Meera Rao\nMeera Rao"} /></div>
      <div className="field" style={{ margin: 0 }}><label className="fl" htmlFor="mt-clinics">Clinics / hospitals (one per line)</label><textarea id="mt-clinics" className="f" rows="3" value={clinics} onChange={e => setClinics(e.target.value)} placeholder="City Hospital" /></div>
    </div>
    <div className="row" style={{ gap: 8 }}><button className="btn pri" onClick={save} disabled={busy}>{busy ? "Saving…" : "Save & send for approval"}</button>{msg && <span role="status" className="small" style={{ color: msg.startsWith("Saved") ? "var(--ok)" : "var(--crit)" }}>{msg}</span>}</div>
  </div>;
}

function AddMissedReview({ base, onAdded }) {
  const [q, setQ] = useState("");
  const [items, setItems] = useState(null);
  const [err, setErr] = useState("");
  const search = async (e) => { e.preventDefault(); setErr(""); try { setItems((await readJsonOrThrow(await apiFetch(`${base}/doctor/me/review-search?q=${encodeURIComponent(q)}`), "Search failed")).items); } catch (x) { setErr(x.message); } };
  const [note, setNote] = useState("");
  const add = async (k) => { try { await sendJson(`${base}/doctor/me/reviews/${encodeURIComponent(k)}/add`, "POST", undefined, "Could not add"); setItems(it => it.filter(i => i.key !== k)); setNote("Added. It appears in My reviews once your organisation approves it."); onAdded && onAdded(); } catch (x) { setErr(x.message); } };
  return <div>
    <form onSubmit={search} className="row" style={{ gap: 8 }}><input className="f" style={{ flex: 1, minWidth: 180 }} aria-label="Search all reviews" placeholder="Search by name, clinic or words in the review" value={q} onChange={e => setQ(e.target.value)} /><button className="btn" type="submit">Search</button></form>
    {err && <p role="alert" className="small" style={{ color: "var(--crit)" }}>{err}</p>}
    {note && <p role="status" className="small" style={{ color: "var(--ok)" }}>{note}</p>}
    {items && (items.length ? <div style={{ display: "grid", gap: 8, marginTop: 10 }}>{items.map(i => <div key={i.key} className="dp-review" style={{ display: "flex", gap: 10, justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}>
      <div style={{ flex: 1, minWidth: 200 }}><b>{i.doctor_name}</b> <span className="small muted">· {i.clinic} · {fmtDate(i.date)}</span><div className="small">{i.text}</div></div>
      <button className="btn" onClick={() => add(i.key)}>Add to my reviews</button></div>)}</div> : <p className="small muted">No reviews found.</p>)}
  </div>;
}

function DoctorReviews({ apiBaseUrl }) {
  const { base, data, err, load } = useDoctorApi(apiBaseUrl, "/doctor/me/reviews");
  const [sent, setSent] = useState("all");
  const [cat, setCat] = useState("");
  const [range, setRange] = useState("all");
  const [panel, setPanel] = useState("");
  if (err) return <section className="panel"><p role="alert" style={{ color: "var(--crit)" }}>{err}</p></section>;
  if (!data) return <section className="panel"><p className="muted">Loading your reviews…</p></section>;
  const items = data.items;
  const days = { "1m": 31, "3m": 92, "6m": 183, "1y": 366 }[range];
  const since = days ? Date.now() - days * 864e5 : 0;
  const cats = [...new Set(items.map(i => i.category).filter(c => c && c !== "Uncategorised"))].sort();
  const shown = items.filter(i => (sent === "all" || i.sentiment === sent) && (!cat || i.category === cat) && (!since || (new Date(String(i.date).slice(0, 10) + "T00:00:00").getTime() || 0) >= since));
  const count = k => items.filter(i => i.sentiment === k).length;
  const toggleDemo = async () => { await sendJson(`${base}/doctor/me/identity`, "PUT", { show_demo: !data.show_demo }, "Could not update"); load(); };
  const restore = async () => { await sendJson(`${base}/doctor/me/identity`, "PUT", { restore_hidden: true }, "Could not update"); load(); };
  return <>
    <PageHead title="My reviews" sub="Only reviews about you, from Google Maps and the imported dataset, with the AI analysis and your replies.">
      <button className="btn" onClick={() => setPanel(p => p === "match" ? "" : "match")}>Matched on</button>
      <button className="btn" onClick={() => setPanel(p => p === "add" ? "" : "add")}>Add a missed review</button>
    </PageHead>
    <DemoNotice on={data.show_demo} base={base} onChange={load} />
    {data.identity.claim_status !== "approved" && panel !== "match" && <div style={{ marginBottom: 16 }}><ClaimStatus identity={data.identity} compact /></div>}
    {panel === "match" && <section className="panel" style={{ marginBottom: 16 }}><p className="n" style={{ marginTop: 0 }}>MATCHED ON</p><MatchSettings base={base} identity={data.identity} onSaved={load} />
      <div className="row small" style={{ gap: 10, marginTop: 12, flexWrap: "wrap" }}>
        {data.identity.hidden_count > 0 && <button className="btn" onClick={restore}>Show {data.identity.hidden_count} hidden review{data.identity.hidden_count === 1 ? "" : "s"} again</button>}
        <button className="btn" onClick={toggleDemo}>{data.show_demo ? "Remove demo data" : "Show demo data"}</button></div></section>}
    {panel === "add" && <section className="panel" style={{ marginBottom: 16 }}><p className="n" style={{ marginTop: 0 }}>ADD A REVIEW THAT WAS MISSED</p><AddMissedReview base={base} onAdded={load} /></section>}
    <section className="panel">
      <Tabs label="Sentiment" value={sent} onChange={setSent} tabs={[["all", "All", items.length], ["positive", "Positive", count("positive")], ["neutral", "Neutral", count("neutral")], ["negative", "Negative", count("negative")]]} />
      <div className="row" style={{ gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
        <select className="f" aria-label="Category" value={cat} onChange={e => setCat(e.target.value)} style={{ maxWidth: 240 }}><option value="">All categories</option>{cats.map(c => <option key={c} value={c}>{c}</option>)}</select>
        <select className="f" aria-label="Date range" value={range} onChange={e => setRange(e.target.value)} style={{ maxWidth: 200 }}>{Object.entries(TIME_RANGE_OPTIONS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <span className="small muted" style={{ alignSelf: "center" }}>{shown.length} of {items.length}</span>
      </div>
      {shown.length ? <div style={{ display: "grid", gap: 12 }}>{shown.map(r => <ReviewCard key={r.key} r={r} base={base} onChanged={load} />)}</div>
        : <EmptyArt kind="search" title="No reviews here" text={items.length ? "Try another filter." : "No reviews matched your names yet. Open “Matched on” to add the names patients use."} />}
    </section>
  </>;
}

function FeedbackItem({ f, base, onChanged }) {
  const [reply, setReply] = useState(f.reply || "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const send = async (body) => {
    setBusy(true); setMsg("");
    try { const r = await sendJson(`${base}/doctor/me/feedback/${f.id}`, "PATCH", body, "Could not update"); const text = body.reply ? (r.email?.sent ? `Reply sent to ${f.patient_name || "the patient"}. Patient emailed (${r.email.to}).` : f.is_demo ? "Reply saved (demo item, no email)." : `Reply saved. Email not sent${r.email?.error ? `: ${String(r.email.error).replace(/\.$/, "")}` : ""}.`) : `Marked ${body.status}.`; setMsg(text); onChanged && onChanged(text); }
    catch (e) { setMsg(e.message); } finally { setBusy(false); }
  };
  const tone = f.status === "open" ? "pending" : f.status === "resolved" ? "approved" : "";
  return <article className="dp-review">
    <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
      <div><b>{f.subject || (f.kind === "query" ? "Question" : "Concern")}</b><div className="small muted">{f.patient_name || "Patient"} · {fmtDate(f.created_at)}{f.appointment_date ? ` · appointment ${fmtDate(f.appointment_date)}` : ""}</div></div>
      <div className="row" style={{ gap: 6 }}>{f.is_demo && <DemoBadge />}<span className={"chip " + tone}>{f.status}</span></div>
    </div>
    <p style={{ margin: "8px 0", whiteSpace: "pre-wrap" }}>{f.message}</p>
    {f.reply && <div className="dp-reply"><span className="small muted">Your reply{f.replied_at ? ` · ${fmtDate(f.replied_at)}` : ""}</span><p style={{ margin: "4px 0 0", whiteSpace: "pre-wrap" }}>{f.reply}</p></div>}
    {f.status !== "resolved" && <div className="field" style={{ margin: "10px 0 0" }}><label className="fl" htmlFor={`fb-${f.id}`}>{f.reply ? "Send another reply" : "Reply to the patient"}</label>
      <textarea id={`fb-${f.id}`} className="f" rows="3" value={reply === f.reply ? "" : reply} onChange={e => setReply(e.target.value)} placeholder="The patient sees this in the app and gets it by email." /></div>}
    <div className="row" style={{ gap: 8, marginTop: 8, flexWrap: "wrap" }}>
      {f.status !== "resolved" && <button className="btn pri" disabled={busy || !reply.trim() || reply === f.reply} onClick={() => send({ reply })}>Send reply</button>}
      {f.status !== "resolved" ? <button className="btn" disabled={busy} onClick={() => send({ status: "resolved" })}>Mark resolved</button> : <button className="btn" disabled={busy} onClick={() => send({ status: "open" })}>Reopen</button>}
      {msg && <span role="status" className="small" style={{ color: /Could not|not sent/.test(msg) ? "var(--crit)" : "var(--ok)" }}>{msg}</span>}
    </div>
  </article>;
}

function DoctorInbox({ apiBaseUrl, go }) {
  const { base, data, err, load } = useDoctorApi(apiBaseUrl, "/doctor/me/feedback");
  const [tab, setTab] = useState("complaint");
  const [status, setStatus] = useState("open");
  const [notice, setNotice] = useState("");
  const changed = (text) => { if (text) setNotice(text); load(); };
  if (err) return <section className="panel"><p role="alert" style={{ color: "var(--crit)" }}>{err}</p></section>;
  if (!data) return <section className="panel"><p className="muted">Loading messages…</p></section>;
  const list = data.items.filter(i => i.kind === tab && (status === "all" || i.status === status));
  const openN = k => data.counts[k]?.open ?? 0;
  return <>
    <PageHead title="Complaints & queries" sub="Questions and concerns patients sent you, and negative reviews flagged by the AI." />
    <section className="panel">
      <Tabs label="Inbox" value={tab} onChange={setTab} tabs={[["complaint", "Complaints", openN("complaint")], ["query", "Queries", openN("query")], ["reviews", "From reviews", data.review_complaints.length]]} />
      {notice && <p role="status" style={{ color: /not sent/.test(notice) ? "var(--crit)" : "var(--ok)", marginTop: 0 }}>{notice}</p>}
      {tab !== "reviews" ? <>
        <div className="seg" role="group" aria-label="Status" style={{ marginBottom: 12 }}>{[["open", "Open"], ["answered", "Answered"], ["resolved", "Resolved"], ["all", "All"]].map(([k, l]) => <button key={k} className={status === k ? "on" : ""} onClick={() => setStatus(k)}>{l} {k !== "all" && <span className="muted small">{data.counts[tab]?.[k] ?? 0}</span>}</button>)}</div>
        {list.length ? <div style={{ display: "grid", gap: 12 }}>{list.map(f => <FeedbackItem key={f.id} f={f} base={base} onChanged={changed} />)}</div>
          : <EmptyArt kind="search" title={`No ${status === "all" ? "" : status + " "}${tab === "query" ? "queries" : "complaints"}`} text="Patients can send these from their Appointments page." />}
      </> : <>
        <p className="small muted" style={{ marginTop: 0 }}>Negative reviews about you. Reply publicly or mark wrong matches as <b>Not me</b>.</p>
        {data.review_complaints.length ? <div style={{ display: "grid", gap: 12 }}>{data.review_complaints.map(r => <ReviewCard key={r.key} r={r} base={base} onChanged={load} />)}</div>
          : <EmptyArt kind="search" title="No negative reviews" text="Nice. Nothing to act on here." />}
      </>}
    </section>
  </>;
}

function DoctorPublicCard({ p, hpr }) {
  if (!p) return null;
  return <div className="dp-card">
    <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
      {p.photo_url ? <img src={p.photo_url} alt="" referrerPolicy="no-referrer" className="dp-photo" /> : <div className="dp-photo dp-initials" aria-hidden="true">{String(p.display_name || "Dr").replace(/^dr\.?\s*/i, "").split(/\s+/).map(w => w[0]).join("").slice(0, 2).toUpperCase()}</div>}
      <div><h3 style={{ margin: 0 }}>{p.display_name}</h3><div className="small muted">{[p.specialty, p.qualifications].filter(Boolean).join(" · ")}</div>
        {(hpr || p.has_hpr) && <span className="chip" style={{ marginTop: 6 }}>HPR added (self-declared)</span>}</div>
    </div>
    {p.about && <p style={{ margin: "12px 0 6px", lineHeight: 1.5 }}>{p.about}</p>}
    <InfoRow label="Clinics">{p.clinics || null}</InfoRow>
    <InfoRow label="Consultation">{[p.consult_days, p.consult_hours].filter(Boolean).join(", ") || null}</InfoRow>
    <InfoRow label="Fee">{p.fee || null}</InfoRow>
    <InfoRow label="Languages">{p.languages || null}</InfoRow>
    {p.registration_no && <InfoRow label="Registration">{p.registration_no}</InfoRow>}
  </div>;
}

const PROFILE_FIELDS = [["display_name", "Name shown to patients"], ["specialty", "Specialty"], ["qualifications", "Qualifications"], ["registration_no", "Medical registration no."], ["clinics", "Clinics / hospitals"], ["consult_days", "Consultation days"], ["consult_hours", "Consultation hours"], ["fee", "Consultation fee"], ["languages", "Languages"], ["photo_url", "Photo link (https://…)"]];
function DoctorProfilePage({ apiBaseUrl, onHprChange }) {
  const { base, data, err, load } = useDoctorApi(apiBaseUrl, "/doctor/me/profile");
  const [f, setF] = useState(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (data) setF({ ...data.profile }); }, [data]);
  if (err) return <section className="panel"><p role="alert" style={{ color: "var(--crit)" }}>{err}</p></section>;
  if (!data || !f) return <section className="panel"><p className="muted">Loading your profile…</p></section>;
  const save = async () => { setBusy(true); setMsg(""); try { const body = {}; [...PROFILE_FIELDS.map(([k]) => k), "about", "visible"].forEach(k => { body[k] = f[k]; }); await sendJson(`${base}/doctor/me/profile`, "PUT", body, "Could not save"); setMsg("Profile saved."); load(); } catch (e) { setMsg(e.message); } finally { setBusy(false); } };
  return <>
    <PageHead title="My profile" sub="Your public profile. Patients see it when they find or book you." />
    <div className="grid2 dp-profile" style={{ gap: 16 }}>
      <section className="panel" style={{ margin: 0, display: "grid", gap: 12 }}>
        <label className="row" style={{ gap: 10, alignItems: "center" }}><input type="checkbox" checked={!!f.visible} onChange={e => setF(x => ({ ...x, visible: e.target.checked }))} /><span><b>Visible to patients</b><span className="small muted"> · when off, patients don't see this profile</span></span></label>
        {PROFILE_FIELDS.map(([k, l]) => <div className="field" style={{ margin: 0 }} key={k}><label className="fl" htmlFor={`pf-${k}`}>{l}</label><input id={`pf-${k}`} className="f" value={f[k] || ""} onChange={e => setF(x => ({ ...x, [k]: e.target.value }))} /></div>)}
        <div className="field" style={{ margin: 0 }}><label className="fl" htmlFor="pf-about">About</label><textarea id="pf-about" className="f" rows="4" value={f.about || ""} onChange={e => setF(x => ({ ...x, about: e.target.value }))} /></div>
        <div className="row" style={{ gap: 8 }}><button className="btn pri" onClick={save} disabled={busy}>{busy ? "Saving…" : "Save profile"}</button>{msg && <span role="status" className="small" style={{ color: msg === "Profile saved." ? "var(--ok)" : "var(--crit)" }}>{msg}</span>}</div>
      </section>
      <div style={{ display: "grid", gap: 16, alignContent: "start" }}>
        <section className="panel" style={{ margin: 0 }}><p className="n" style={{ marginTop: 0 }}>PREVIEW · WHAT PATIENTS SEE</p>{f.visible ? <DoctorPublicCard p={f} hpr={data.hpr} /> : <p className="small muted">Hidden from patients.</p>}</section>
        <DoctorHprCard apiBaseUrl={apiBaseUrl} onHprChange={onHprChange} />
      </div>
    </div>
  </>;
}

/* Dashboard tabs: Reviews, Investigation and Action center live inside the dashboard. */
const ORG_DASH_TABS = [["dashboard", "Overview"], ["reviews", "Reviews"], ["investigation", "Investigation"], ["action", "Action center"]];
const DOC_DASH_TABS = [["dashboard", "Overview"], ["doctor-reviews", "My reviews"], ["doctor-investigation", "Investigation"], ["doctor-actions", "Action plans"]];
function DashTabs({ tabs, page, go }) {
  return <div className="act-tabs dash-tabs" role="tablist" aria-label="Dashboard sections">
    {tabs.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={page === k} className={"act-tab" + (page === k ? " on" : "")} onClick={() => go(k)}>{l}</button>)}
  </div>;
}

const PLAN_PARTS = [["immediate_actions", "Immediate actions"], ["corrective_actions", "Corrective actions"], ["preventive_actions", "Preventive actions"]];
const PLAN_FACTS = [["owner_role", "Owner"], ["timeline", "Timeline"], ["success_metrics", "Success metrics"]];
const hasVal = v => !!String(v ?? "").trim() && String(v).trim() !== "—";
function PlanBlock({ p, i }) {
  const parts = PLAN_PARTS.filter(([k]) => hasVal(p[k]));
  const facts = PLAN_FACTS.filter(([k]) => hasVal(p[k]));
  return <div className="dp-plan">
    <div className="row" style={{ justifyContent: "space-between", gap: 8 }}><b>{p.objective || `Action plan ${i + 1}`}</b>{hasVal(p.priority) && <span className={"chip " + (String(p.priority).toLowerCase() === "high" ? "rejected" : "pending")}>{String(p.priority).toUpperCase()}</span>}</div>
    {parts.length > 0 && <div className={parts.length > 1 ? "grid2" : ""} style={{ gap: 12, marginTop: 8 }}>{parts.map(([k, l]) => <div key={k}><span className="small muted">{l}</span><ul style={{ margin: "4px 0 0", paddingLeft: 18 }}>{splitLines(p[k]).map((x, j) => <li key={j}>{x}</li>)}</ul></div>)}</div>}
    {facts.length > 0 && <div className="row small" style={{ gap: 16, marginTop: 8, flexWrap: "wrap" }}>{facts.map(([k, l]) => <span key={k}><span className="muted">{l}: </span>{p[k]}</span>)}</div>}
  </div>;
}

function DoctorInvestigation({ apiBaseUrl, go }) {
  const { base, data, err, load } = useDoctorApi(apiBaseUrl, "/doctor/me/reviews");
  if (err) return <section className="panel"><p role="alert" style={{ color: "var(--crit)" }}>{err}</p></section>;
  if (!data) return <section className="panel"><p className="muted">Loading…</p></section>;
  const list = data.items.filter(i => i.sentiment === "negative").sort((a, b) => (Number(b.severity) || 0) - (Number(a.severity) || 0));
  const inv = [["root_cause", "Root cause"], ["evidence", "Evidence"], ["department", "Department"], ["lead", "Responsible lead"]];
  return <>
    <PageHead title="Investigation" sub="Negative reviews about you, most severe first, with the AI's root-cause analysis where it is available." />
    <DemoNotice on={data.show_demo} base={base} onChange={load} />
    <section className="panel">
      {list.length ? <div style={{ display: "grid", gap: 12 }}>{list.map(r => { const x = r.investigation || {}; const rows = inv.filter(([k]) => hasVal(x[k])); return <article key={r.key} className="dp-review">
        <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
          <div><StarRow v={r.rating} /> <b style={{ marginLeft: 6 }}>{r.reviewer || "Patient"}</b> <span className="small muted">· {fmtDate(r.date)}</span></div>
          <div className="row" style={{ gap: 6 }}>{r.demo && <DemoBadge />}{r.severity ? <Sev v={Number(r.severity) || 1} /> : null}{r.category && <span className="chip">{r.category}</span>}</div>
        </div>
        <p style={{ margin: "8px 0" }}>{r.text}</p>
        {rows.length ? <div className="grid2" style={{ gap: 10 }}>{rows.map(([k, l]) => <div key={k}><span className="small muted">{l}</span><div>{x[k]}</div></div>)}{hasVal(x.confidence) && <div><span className="small muted">Confidence</span><div>{Math.round(Number(x.confidence) * 100)}%</div></div>}</div>
          : <p className="small muted" style={{ margin: 0 }}>{r.summary ? <><b>AI summary:</b> {r.summary}</> : "Not investigated yet."}</p>}
        {r.plans?.length > 0 && <button className="btn" style={{ marginTop: 10 }} onClick={() => go("doctor-actions")}>See action plan</button>}
      </article>; })}</div> : <EmptyArt kind="search" title="No negative reviews" text="Nothing to investigate." />}
    </section>
  </>;
}

function DoctorActions({ apiBaseUrl }) {
  const { base, data, err, load } = useDoctorApi(apiBaseUrl, "/doctor/me/reviews");
  if (err) return <section className="panel"><p role="alert" style={{ color: "var(--crit)" }}>{err}</p></section>;
  if (!data) return <section className="panel"><p className="muted">Loading…</p></section>;
  const list = data.items.filter(i => (i.plans || []).some(p => PLAN_PARTS.concat(PLAN_FACTS).some(([k]) => hasVal(p[k]))));
  return <>
    <PageHead title="Action plans" sub="Suggested actions for the reviews about you. Only available details are shown." />
    <DemoNotice on={data.show_demo} base={base} onChange={load} />
    <div className="panel kpis" style={{ marginBottom: 16 }}>
      <div className="kpi"><div className="l">Reviews with a plan</div><div className="v"><KpiVal v={list.length} /></div></div>
      <div className="kpi"><div className="l">Action plans</div><div className="v"><KpiVal v={list.reduce((n, r) => n + r.plans.length, 0)} /></div></div>
      <div className="kpi"><div className="l">High priority</div><div className="v"><KpiVal v={list.reduce((n, r) => n + r.plans.filter(p => String(p.priority).toLowerCase() === "high").length, 0)} /></div></div>
    </div>
    {list.length ? <div style={{ display: "grid", gap: 14 }}>{list.map(r => <section key={r.key} className="panel" style={{ margin: 0 }}>
      <div className="row" style={{ justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}><span className="small muted">{r.reviewer || "Patient"} · {fmtDate(r.date)}{r.category ? ` · ${r.category}` : ""}</span>{r.demo && <DemoBadge />}</div>
      <p style={{ margin: "6px 0 12px" }}>“{r.text}”</p>
      <div style={{ display: "grid", gap: 10 }}>{r.plans.map((p, i) => <PlanBlock key={i} p={p} i={i} />)}</div>
    </section>)}</div> : <section className="panel"><EmptyArt kind="search" title="No action plans yet" text="Plans appear here once your reviews have been analysed." /></section>}
  </>;
}

/* My clinic: for doctors who run a small clinic (owner + up to 4 colleagues), or work in one. */
const CLINIC_FIELDS = [["name", "Clinic name"], ["address", "Address"], ["city", "City"], ["phone", "Phone"], ["timings", "Timings"], ["services", "Services"]];
function ClinicProfileForm({ base, clinic, onSaved, creating }) {
  const [f, setF] = useState(() => ({ visible: true, ...(clinic || {}) }));
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const save = async () => { setBusy(true); setMsg(""); try { const body = {}; [...CLINIC_FIELDS.map(([k]) => k), "about", "visible"].forEach(k => { if (f[k] !== undefined) body[k] = f[k]; }); await sendJson(`${base}/doctor/me/clinic`, "PUT", body, "Could not save"); setMsg(creating ? "Clinic created. Its name was sent to AegisCare for approval." : "Clinic saved."); onSaved && onSaved(); } catch (e) { setMsg(e.message); } finally { setBusy(false); } };
  return <div style={{ display: "grid", gap: 12 }}>
    <div className="grid2" style={{ gap: 12 }}>{CLINIC_FIELDS.map(([k, l]) => <div className="field" style={{ margin: 0 }} key={k}><label className="fl" htmlFor={`cl-${k}`}>{l}</label><input id={`cl-${k}`} className="f" value={f[k] || ""} onChange={e => setF(x => ({ ...x, [k]: e.target.value }))} /></div>)}</div>
    <div className="field" style={{ margin: 0 }}><label className="fl" htmlFor="cl-about">About the clinic</label><textarea id="cl-about" className="f" rows="3" value={f.about || ""} onChange={e => setF(x => ({ ...x, about: e.target.value }))} /></div>
    <label className="row" style={{ gap: 8 }}><input type="checkbox" checked={!!f.visible} onChange={e => setF(x => ({ ...x, visible: e.target.checked }))} /><span>Visible to patients</span></label>
    <div className="row" style={{ gap: 8 }}><button className="btn pri" onClick={save} disabled={busy || String(f.name || "").trim().length < 3}>{busy ? "Saving…" : creating ? "Create my clinic" : "Save clinic"}</button>{msg && <span role="status" className="small" style={{ color: /Could not|Enter|Leave/.test(msg) ? "var(--crit)" : "var(--ok)" }}>{msg}</span>}</div>
  </div>;
}

function ClinicReviews({ base }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => { apiFetch(`${base}/doctor/me/clinic/reviews`).then(r => readJsonOrThrow(r, "Could not load clinic reviews")).then(setD).catch(e => setErr(e.message)); }, [base]);
  if (err) return <p role="alert" style={{ color: "var(--crit)" }}>{err}</p>;
  if (!d) return <p className="muted">Loading clinic reviews…</p>;
  const total = d.counts.positive + d.counts.neutral + d.counts.negative;
  return <>
    {!d.approved && <div className="dp-claim pending" style={{ marginBottom: 12 }}><span className="chip pending">Waiting for approval</span><span className="small">AegisCare checks the clinic name before its real reviews are linked. Demo reviews are shown meanwhile.</span></div>}
    <div className="panel kpis" style={{ margin: "0 0 16px" }}>
      <div className="kpi"><div className="l">Clinic rating</div><div className="v">{d.rating ?? "—"}<span className="small muted"> / 5</span></div><div className="d"><StarRow v={d.rating} /></div></div>
      <div className="kpi"><div className="l">Clinic reviews</div><div className="v"><KpiVal v={total} /></div><div className="d">{d.counts.positive} positive · {d.counts.negative} negative</div></div>
    </div>
    <ReasonsPanel r={d.reasons} />
    <div style={{ display: "grid", gap: 10, marginTop: 16 }}>{d.items.map(r => <ReviewCard key={r.key} r={r} base={base} compact />)}</div>
  </>;
}

function ClinicTeam({ base, data, reload }) {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [claims, setClaims] = useState(null);
  const [notes, setNotes] = useState({});
  const loadClaims = () => apiFetch(`${base}/doctor/me/clinic/claims`).then(r => r.ok ? r.json() : { items: [] }).then(d => setClaims(d.items)).catch(() => setClaims([]));
  useEffect(() => { loadClaims(); }, [base, data]);
  const invite = async (e) => { e.preventDefault(); setMsg(""); try { const r = await sendJson(`${base}/doctor/me/clinic/invite`, "POST", { email }, "Could not invite"); setEmail(""); setMsg(`Invited.${r.invite_emailed ? " We emailed them." : " Ask them to sign in with that Google account and open My clinic."}`); reload(); } catch (x) { setMsg(x.message); } };
  const remove = async (id) => { await sendJson(`${base}/doctor/me/clinic/members/${id}`, "DELETE", undefined, "Could not remove"); reload(); };
  const decide = async (c, action) => { try { await sendJson(`${base}/doctor/me/clinic/claims/${encodeURIComponent(c.doctor_sub)}`, "POST", { action, note: notes[c.doctor_sub] || "" }, "Could not save"); setMsg(`${c.doctor_name}: ${action === "approve" ? "approved" : "not approved"}.`); loadClaims(); reload(); } catch (x) { setMsg(x.message); } };
  const used = data.members.filter(m => m.status !== "removed").length + 1;
  return <div style={{ display: "grid", gap: 16 }}>
    <div><p className="n" style={{ marginTop: 0 }}>TEAM · {used} OF {data.team_limit} DOCTORS</p>
      <div className="dp-review" style={{ display: "flex", justifyContent: "space-between", gap: 8 }}><span><b>You</b> <span className="small muted">· owner</span></span><span className="chip approved">Owner</span></div>
      {data.members.map(m => <div key={m.id} className="dp-review" style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", marginTop: 8, alignItems: "center" }}>
        <span><b>{m.display_name || m.invited_email}</b> <span className="small muted">· {m.invited_email}</span></span>
        <span className="row" style={{ gap: 6 }}><span className={"chip " + (m.status === "active" ? "approved" : "pending")}>{m.status === "active" ? "Member" : "Invited"}</span>{m.status === "active" && m.claim_status && <span className={"chip " + (CLAIM_TEXT[m.claim_status] || CLAIM_TEXT.pending)[0]}>Claim: {(CLAIM_TEXT[m.claim_status] || CLAIM_TEXT.pending)[1]}</span>}<button className="btn" style={{ padding: "2px 10px" }} onClick={() => remove(m.id)}>Remove</button></span>
      </div>)}
      {used < data.team_limit ? <form onSubmit={invite} className="row" style={{ gap: 8, marginTop: 10 }}><input className="f" style={{ flex: 1, minWidth: 200 }} type="email" aria-label="Doctor's Google email" placeholder="Colleague's Google email" value={email} onChange={e => setEmail(e.target.value)} /><button className="btn pri" type="submit">Invite doctor</button></form>
        : <p className="small muted">Team is full. Larger teams should use an Organisation account.</p>}
      {msg && <p role="status" className="small" style={{ color: /Could not|Enter|up to|already/.test(msg) ? "var(--crit)" : "var(--ok)" }}>{msg}</p>}
    </div>
    <div><p className="n">YOUR TEAM'S NAME CLAIMS</p><p className="small muted" style={{ marginTop: 0 }}>Approve the names your colleagues are reviewed under, so their reviews link to their accounts.</p>
      {!claims ? <p className="muted small">Loading…</p> : !claims.length ? <p className="small muted">No team members yet.</p> : claims.map(c => <div key={c.doctor_sub} className="dp-review" style={{ marginTop: 8 }}>
        <div className="row" style={{ justifyContent: "space-between", gap: 8 }}><b>{c.doctor_name}</b><span className={"chip " + (CLAIM_TEXT[c.claim_status] || CLAIM_TEXT.pending)[0]}>{(CLAIM_TEXT[c.claim_status] || CLAIM_TEXT.pending)[1]}</span></div>
        <div className="small" style={{ marginTop: 6 }}><span className="muted">Names: </span>{c.name_variants.join(", ") || "—"} <span className="muted"> · Clinics: </span>{c.clinics.join(", ") || "—"}</div>
        {c.claim_status === "pending" && <div className="row" style={{ gap: 8, marginTop: 8, flexWrap: "wrap" }}>
          <input className="f" style={{ flex: 1, minWidth: 180 }} aria-label="Note" placeholder="Note (needed when not approving)" value={notes[c.doctor_sub] || ""} onChange={e => setNotes(n => ({ ...n, [c.doctor_sub]: e.target.value }))} />
          <button className="btn pri" onClick={() => decide(c, "approve")}>Approve</button><button className="btn" onClick={() => decide(c, "reject")}>Don't approve</button></div>}
      </div>)}
    </div>
  </div>;
}

function DoctorClinic({ apiBaseUrl }) {
  const { base, data, err, load } = useDoctorApi(apiBaseUrl, "/doctor/me/clinic");
  const [tab, setTab] = useState("reviews");
  const [msg, setMsg] = useState("");
  if (err) return <section className="panel"><p role="alert" style={{ color: "var(--crit)" }}>{err}</p></section>;
  if (!data) return <section className="panel"><p className="muted">Loading…</p></section>;
  const answer = async (id, action) => { setMsg(""); try { await sendJson(`${base}/doctor/me/clinic/memberships/${id}`, "POST", { action }, "Could not update"); load(); } catch (e) { setMsg(e.message); } };
  const active = data.memberships.find(m => m.status === "active");
  const invites = data.memberships.filter(m => m.status === "invited");
  return <>
    <PageHead title="My clinic" sub="For doctors who run a small clinic, or work in one. Hospitals use an Organisation account instead." />
    {invites.map(m => <section key={m.id} className="panel dp-demo" style={{ marginBottom: 16, display: "flex", gap: 12, justifyContent: "space-between", flexWrap: "wrap", alignItems: "center" }}>
      <span><b>{m.owner_name || "A doctor"}</b> invited you to join <b>{m.clinic_name}</b>{m.city ? `, ${m.city}` : ""}. The clinic owner will approve the names you are reviewed under.</span>
      <span className="row" style={{ gap: 8 }}><button className="btn pri" onClick={() => answer(m.id, "accept")}>Accept</button><button className="btn" onClick={() => answer(m.id, "decline")}>Decline</button></span>
    </section>)}
    {msg && <p role="alert" style={{ color: "var(--crit)" }}>{msg}</p>}
    {data.clinic ? <section className="panel">
      <div className="row" style={{ justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}><div><h2 className="ph2" style={{ margin: 0 }}>{data.clinic.name}</h2><p className="small muted" style={{ margin: "4px 0 0" }}>{[data.clinic.address, data.clinic.city, data.clinic.timings].filter(Boolean).join(" · ")}</p></div><span className="chip approved">You run this clinic</span></div>
      <div style={{ marginTop: 14 }}><Tabs label="Clinic sections" value={tab} onChange={setTab} tabs={[["reviews", "Clinic reviews"], ["team", "Team", data.members.length + 1], ["profile", "Clinic profile"]]} /></div>
      {tab === "reviews" && <ClinicReviews base={base} />}
      {tab === "team" && <ClinicTeam base={base} data={data} reload={load} />}
      {tab === "profile" && <ClinicProfileForm base={base} clinic={data.clinic} onSaved={load} />}
    </section> : active ? <section className="panel">
      <div className="row" style={{ justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}><div><h2 className="ph2" style={{ margin: 0 }}>{active.clinic_name}</h2><p className="small muted" style={{ margin: "4px 0 0" }}>Run by {active.owner_name || "the clinic owner"}. They approve the names you are reviewed under.</p></div><button className="btn" onClick={() => answer(active.id, "leave")}>Leave clinic</button></div>
      <div style={{ marginTop: 16 }}><ClinicReviews base={base} /></div>
    </section> : <section className="panel">
      <p className="n" style={{ marginTop: 0 }}>DO YOU RUN YOUR OWN CLINIC?</p>
      <p className="small muted">Create your clinic to see the clinic's own reviews (reception, waiting, billing), publish its profile and invite up to {data.team_limit - 1} colleagues. AegisCare approves the clinic name; you approve your colleagues. If you work in a hospital, you don't need this: your hospital's Organisation account approves your names.</p>
      <ClinicProfileForm base={base} clinic={null} onSaved={load} creating />
    </section>}
  </>;
}

/* Organisation: approve the names and clinics doctors claim, before real reviews are linked to them. */
function OrgDoctorClaims({ apiBaseUrl }) {
  const [status, setStatus] = useState("pending");
  const { base, data, err, load } = useDoctorApi(apiBaseUrl, `/org/doctor-claims?status=${status}`);
  // New claims can arrive while this page is open: refresh every 30 seconds and when the tab regains focus.
  useEffect(() => { const t = setInterval(load, 30000); window.addEventListener("focus", load); return () => { clearInterval(t); window.removeEventListener("focus", load); }; }, [load]);
  const [notes, setNotes] = useState({});
  const [msg, setMsg] = useState({});
  const [busy, setBusy] = useState("");
  const [done, setDone] = useState("");
  const decide = async (c, action) => {
    setBusy(c.doctor_sub); setMsg(m => ({ ...m, [c.doctor_sub]: "" }));
    try { const r = await sendJson(`${base}/org/doctor-claims/${encodeURIComponent(c.doctor_sub)}`, "POST", { action, note: notes[c.doctor_sub] || "" }, "Could not save");
      setDone(`${c.doctor_name || "Doctor"}: ${action === "approve" ? "approved. Their reviews are now linked." : "not approved."}${r.email?.sent ? " Doctor emailed." : ""}`); load(); }
    catch (e) { setMsg(m => ({ ...m, [c.doctor_sub]: e.message })); } finally { setBusy(""); }
  };
  return <>
    <PageHead title="Doctor claims" sub={data?.platform_admin ? "AegisCare admin: you approve solo doctors and clinic owners, and can act on any claim. Hospitals approve their own doctors; clinic owners approve their teams." : "Doctors claim the names and clinics their reviews are listed under. Approve a claim before those reviews are linked to the doctor's account."} />
    <section className="panel">
      <Tabs label="Claim status" value={status} onChange={setStatus} tabs={[["pending", "Waiting", data?.counts?.pending], ["approved", "Approved", data?.counts?.approved], ["rejected", "Not approved", data?.counts?.rejected]]} />
      {err && <p role="alert" style={{ color: "var(--crit)" }}>{err}</p>}
      {done && <p role="status" style={{ color: "var(--ok)", marginTop: 0 }}>{done}</p>}
      {!data ? <p className="muted">Loading…</p> : !data.items.length ? <EmptyArt kind="search" title="Nothing here" text={status === "pending" ? "No doctor claims are waiting." : "No claims in this list."} /> :
        <div style={{ display: "grid", gap: 12 }}>{data.items.map(c => <article key={c.doctor_sub} className="dp-review">
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
            <div><b>{c.doctor_name || "Doctor"}</b> <span className="small muted">· {c.email}{c.specialty ? ` · ${c.specialty}` : ""}{c.account_org ? ` · ${c.account_org}` : ""}</span>
              {data.platform_admin && c.route && <div className="small" style={{ marginTop: 4 }}><span className="muted">Approved by: </span>{c.route}</div>}
              <div className="small" style={{ marginTop: 4 }}>HPR: {c.hpr ? <><b>{c.hpr}</b> ({c.hpr_verified ? "verified" : "self-declared"})</> : <span className="muted">not added</span>}</div></div>
            <span className={"chip " + (CLAIM_TEXT[c.claim_status] || CLAIM_TEXT.pending)[0]} style={{ alignSelf: "flex-start" }}>{(CLAIM_TEXT[c.claim_status] || CLAIM_TEXT.pending)[1]}</span>
          </div>
          <div className="grid2" style={{ gap: 12, marginTop: 10 }}>
            <div><span className="small muted">Names claimed</span><div>{c.name_variants.join(", ") || "—"}</div>
              {c.claim_status !== "approved" && c.approved_names.length > 0 && <div className="small muted">Approved before: {c.approved_names.join(", ")}</div>}</div>
            <div><span className="small muted">Clinics claimed</span><div>{c.clinics.join(", ") || "—"}</div></div>
          </div>
          {c.pending_added_reviews.length > 0 && <div style={{ marginTop: 10 }}><span className="small muted">Reviews the doctor added by hand</span>
            <ul style={{ margin: "4px 0 0", paddingLeft: 18 }}>{c.pending_added_reviews.map(r => <li key={r.key} className="small"><b>{r.doctor_name}</b> · {r.clinic}: {r.text}</li>)}</ul></div>}
          {c.claim_note && <p className="small" style={{ margin: "8px 0 0" }}><b>Note:</b> {c.claim_note}</p>}
          {c.claim_status === "pending" && <div style={{ display: "grid", gap: 8, marginTop: 10 }}>
            <input className="f" aria-label={`Note for ${c.doctor_name}`} placeholder="Note to the doctor (needed when not approving)" value={notes[c.doctor_sub] || ""} onChange={e => setNotes(n => ({ ...n, [c.doctor_sub]: e.target.value }))} />
            <div className="row" style={{ gap: 8 }}><button className="btn pri" disabled={busy === c.doctor_sub} onClick={() => decide(c, "approve")}>Approve</button><button className="btn" disabled={busy === c.doctor_sub} onClick={() => decide(c, "reject")}>Don't approve</button></div>
          </div>}
          {c.claim_status !== "pending" && <div className="row" style={{ gap: 8, marginTop: 10 }}><button className="btn" disabled={busy === c.doctor_sub} onClick={() => decide(c, c.claim_status === "approved" ? "reject" : "approve")}>{c.claim_status === "approved" ? "Revoke approval" : "Approve now"}</button>
            {c.claim_status === "approved" && <input className="f" style={{ flex: 1, minWidth: 180 }} aria-label="Reason" placeholder="Reason (needed to revoke)" value={notes[c.doctor_sub] || ""} onChange={e => setNotes(n => ({ ...n, [c.doctor_sub]: e.target.value }))} />}</div>}
          {msg[c.doctor_sub] && <p role="status" className="small" style={{ margin: "6px 0 0", color: /Could not|reason|Add a/i.test(msg[c.doctor_sub]) ? "var(--crit)" : "var(--ok)" }}>{msg[c.doctor_sub]}</p>}
        </article>)}</div>}
    </section>
  </>;
}

/* Patient side: ask the appointment's doctor a question or raise a concern; see replies. */
function AppointmentMessages({ base, a, items, onSent }) {
  const [mode, setMode] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const mine = items.filter(i => i.appointment_id === a.id);
  const send = async () => { setBusy(true); setErr(""); try { await sendJson(`${base}/patient/feedback`, "POST", { appointment_id: a.id, kind: mode, subject, message }, "Could not send"); setMode(""); setSubject(""); setMessage(""); onSent && onSent(); } catch (e) { setErr(e.message); } finally { setBusy(false); } };
  if (!a.doctor_sub) return null;
  return <div style={{ marginTop: 8 }}>
    {mine.map(m => <div key={m.id} className="dp-reply" style={{ marginTop: 6 }}>
      <span className="small muted">{m.kind === "query" ? "Your question" : "Your concern"} · {fmtDate(m.created_at)} · {m.status}</span>
      <p style={{ margin: "2px 0 0" }}>{m.subject ? <b>{m.subject}: </b> : null}{m.message}</p>
      {m.reply ? <p style={{ margin: "6px 0 0" }}><span className="small muted">Doctor's reply: </span>{m.reply}</p> : <p className="small muted" style={{ margin: "4px 0 0" }}>Waiting for the doctor's reply.</p>}
    </div>)}
    {!mode ? <div className="row" style={{ gap: 6, marginTop: 6, flexWrap: "wrap" }}>
      <button type="button" className="btn" style={{ padding: "2px 10px" }} onClick={() => setMode("query")}>Ask a question</button>
      <button type="button" className="btn" style={{ padding: "2px 10px" }} onClick={() => setMode("complaint")}>Raise a concern</button>
    </div> : <div style={{ display: "grid", gap: 6, marginTop: 8 }}>
      <input className="f" aria-label="Subject" placeholder={mode === "query" ? "Subject, e.g. Fasting before tests" : "Subject, e.g. Waiting time"} value={subject} onChange={e => setSubject(e.target.value)} />
      <textarea className="f" rows="3" aria-label="Message" placeholder={mode === "query" ? "Your question for the doctor" : "Tell the doctor what went wrong"} value={message} onChange={e => setMessage(e.target.value)} />
      {err && <p role="alert" className="small" style={{ color: "var(--crit)", margin: 0 }}>{err}</p>}
      <div className="row" style={{ gap: 6 }}><button type="button" className="btn pri" disabled={busy || message.trim().length < 5} onClick={send}>{busy ? "Sending…" : "Send to doctor"}</button><button type="button" className="btn" onClick={() => setMode("")}>Cancel</button></div>
    </div>}
  </div>;
}

function LinkedDoctorProfile({ base, doctorSub }) {
  const [p, setP] = useState(undefined);
  const [open, setOpen] = useState(false);
  useEffect(() => { if (open && p === undefined) apiFetch(`${base}/doctors/${encodeURIComponent(doctorSub)}/profile`).then(r => r.ok ? r.json() : { profile: null }).then(d => setP(d.profile)).catch(() => setP(null)); }, [open, p, base, doctorSub]);
  return <div style={{ marginTop: 6 }}>
    <button type="button" className="btn" style={{ padding: "2px 10px" }} onClick={() => setOpen(o => !o)}>{open ? "Hide doctor profile" : "View doctor profile"}</button>
    {open && (p === undefined ? <p className="small muted">Loading…</p> : p ? <div style={{ marginTop: 8 }}><DoctorPublicCard p={p} /></div> : <p className="small muted">This doctor has not published a profile yet.</p>)}
  </div>;
}

/* -------------------------------- app -------------------------------- */
const NAV = [
  ["Overview", [["home", "Home", "home"], ["dashboard", "Dashboard", "dash"], ["try", "Try It", "flask"]]],
  ["Analysis", [["reviews", "Reviews", "reviews"], ["investigation", "Investigation", "invest"], ["action", "Action center", "action"], ["reports", "Reports", "reports"]]],
  ["Workflow", [["approval", "Approvals", "approval"], ["doctor-claims", "Doctor claims", "check"]]],
  ["Account", [["settings", "Settings", "settings"]]],
];
const DEFAULTS = {
  org: "Your Hospital Group", email: "", theme: "light", threshold: 3, autoDraft: true, notifyHigh: true, weekly: false,
  patientMaxResults: 8, patientTimePref: "", patientAutoCheck: true,
  api: API.baseUrl, sources: { Practo: true, "Google Maps": true, Lybrate: false, Facebook: false }
};

/* ---- Settings page shown to patients (replaces the organisation settings for that role) ---- */
const PATIENT_CARE_TYPES = ["General Physician", "ENT", "Dentist", "Ophthalmology", "Dermatology", "Cardiology", "Gastroenterology", "Orthopedics", "Neurology", "Pulmonology", "Gynecology", "Pediatrics", "Urology", "Endocrinology", "Mental Health"];
const TIME_PREF = { morning: "09:00", afternoon: "14:00", evening: "17:00" };

function PatientSettings({ auth, apiBaseUrl = API.baseUrl, settings, setSettings, toast, onProfileSaved, onLogout, go }) {
  const base = String(apiBaseUrl || API.baseUrl).trim().replace(/\/+$/, "");
  const [draft, setDraft] = useState(settings);
  const set = (k, v) => setDraft(d => ({ ...d, [k]: v }));
  const [city, setCity] = useState(auth?.profile?.city || "");
  const [usual, setUsual] = useState(auth?.profile?.specialty || "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [stats, setStats] = useState(null);

  useEffect(() => {
    applyTheme(draft.theme);
    if (draft.theme !== "system" || !window.matchMedia) return;
    const media = window.matchMedia("(prefers-color-scheme: light)");
    const onChange = () => applyTheme("system");
    media.addEventListener?.("change", onChange);
    return () => media.removeEventListener?.("change", onChange);
  }, [draft.theme]);

  useEffect(() => {
    (async () => {
      try {
        const [a, u] = await Promise.all([apiFetch(`${base}/appointments`), apiFetch(`${base}/usage`)]);
        const ad = a.ok ? await a.json() : {};
        const ud = u.ok ? await u.json() : {};
        setStats({ appointments: ud.appointment_requests ?? (ad.items || []).length, searches: ud.try_it_count || 0 });
      } catch (e) { setStats(null); }
    })();
  }, [base]);

  const saveProfile = async () => {
    setErr(""); setBusy(true);
    try {
      const res = await apiFetch(`${base}/profile`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ role: "patient", city: city.trim(), specialty: usual }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : `Could not save your profile (${res.status}).`);
      onProfileSaved(data);
    } catch (e) { setErr(e.message || "Could not save your profile."); }
    finally { setBusy(false); }
  };
  const clearSearches = () => {
    try { sessionStorage.removeItem("aegiscare_care_search"); } catch (e) { }
    toast("Saved search results cleared on this device");
  };
  const segBtn = (key, val, label) => <button key={String(val)} className={draft[key] === val ? "on" : ""} onClick={() => set(key, val)}>{label}</button>;

  return <>
    <PageHead title="Settings" sub="Your profile, care preferences and privacy." />
    <div className="panel">
      <div className="setrow"><div><h3>My profile</h3><p>Used to find care near you and to pre-fill appointment requests.</p></div>
        <div>
          <div className="field"><div className="fl">Signed in as</div><div><b>{auth?.name || "Your account"}</b><div className="small muted">{auth?.email}</div></div></div>
          <div className="field"><label className="fl" htmlFor="ps-city">Care location (city or area)</label><input id="ps-city" className="f" value={city} onChange={e => setCity(e.target.value)} placeholder="e.g. Kochi" /><div className="small muted" style={{ marginTop: 4 }}>A city gives more precise results than a state.</div></div>
          <div className="field"><label className="fl" htmlFor="ps-spec">Usual type of care (optional)</label>
            <select id="ps-spec" className="f" value={usual} onChange={e => setUsual(e.target.value)}><option value="">No preference</option>{PATIENT_CARE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
          {err && <p role="alert" style={{ color: "var(--crit)" }}>{err}</p>}
          <div className="row"><button className="btn pri" onClick={saveProfile} disabled={busy}>{busy ? "Saving…" : "Save profile"}</button><button className="btn" onClick={() => go("onboarding")}>Edit profile</button></div>
        </div></div>

      <div className="setrow"><div><h3>Care preferences</h3><p>How Find care and appointment requests behave for you.</p></div>
        <div>
          <div className="field"><div className="fl">Hospitals shown per search</div><div className="seg">{[5, 8, 12].map(n => segBtn("patientMaxResults", n, String(n)))}</div></div>
          <div className="field"><div className="fl">Preferred appointment time</div><div className="seg">{[["", "No preference"], ["morning", "Morning"], ["afternoon", "Afternoon"], ["evening", "Evening"]].map(([v, l]) => segBtn("patientTimePref", v, l))}</div></div>
          <div className="tog"><span>Check hospital availability automatically<small>Looks up the hospital's website, phone and hours when you choose it. Takes up to 30 seconds.</small></span><Switch on={draft.patientAutoCheck !== false} onChange={v => set("patientAutoCheck", v)} label="Check hospital availability automatically" /></div>
        </div></div>


      <div className="setrow"><div><h3>Privacy and my data</h3><p>What AegisCare keeps for your account.</p></div>
        <div>
          <p style={{ marginTop: 0 }}>{stats ? `${stats.searches} search${stats.searches === 1 ? "" : "es"} and Try It session${stats.searches === 1 ? "" : "s"} · ${stats.appointments} appointment request${stats.appointments === 1 ? "" : "s"} saved to your account.` : "Your usage totals will appear here."}</p>
          <div className="row"><button className="btn" onClick={clearSearches}>Clear saved search results</button></div>
          <p className="small muted" style={{ lineHeight: 1.6 }}>This clears the results remembered on this device. Your account totals and appointment requests are kept.</p>
          <p className="small muted" style={{ lineHeight: 1.6 }}>AegisCare suggests types of care and shows public hospital information. It does not diagnose conditions or replace a doctor, and it is not for emergencies. In an emergency, contact local emergency services.</p>
          <div className="row"><button className="btn" onClick={onLogout}>Sign out</button></div>
        </div></div>
    </div>
    <div className="row" style={{ marginTop: 20 }}>
      <button className="btn pri" onClick={() => { setSettings(draft); toast("Preferences saved"); }}>Save preferences</button>
      <button className="btn" onClick={() => setDraft(settings)}>Discard changes</button>
    </div>
  </>;
}

/* =====================================================================
   PATIENT EXPERIENCE FX: animation layer for the patient-facing pages.
   Pure CSS + tiny hooks (no extra dependencies). Respects reduced-motion.
   ===================================================================== */
const PX_CSS = `
/* ---------- fixes (all roles) ---------- */
.app input:-webkit-autofill,.app input:-webkit-autofill:hover,.app input:-webkit-autofill:focus,
.app textarea:-webkit-autofill,.app select:-webkit-autofill{
  -webkit-text-fill-color:var(--text) !important;caret-color:var(--text);
  -webkit-box-shadow:0 0 0 1000px var(--surface) inset !important;box-shadow:0 0 0 1000px var(--surface) inset !important;
  transition:background-color 9999s ease-in-out 0s}
.app select option{background:var(--surface);color:var(--text)}
/* flip cards: spans must be blocks or the card faces collapse */
.sc-card3d{display:block;width:100%}
.sc-inner{display:block}
.sc-face{box-sizing:border-box}

/* ---------- calm ambient background ---------- */
.app.pfx{position:relative;isolation:isolate}
html:has(.app.pfx){scroll-behavior:smooth;scrollbar-width:thin;scrollbar-color:color-mix(in srgb,var(--brand) 45%,transparent) transparent}
.pfx ::selection{background:color-mix(in srgb,var(--brand) 35%,transparent)}
.pfx :focus-visible{outline:2px solid var(--brand);outline-offset:2px}
.pfx-aurora{position:fixed;inset:0;z-index:-1;pointer-events:none;overflow:hidden}
.pfx-aurora i{position:absolute;border-radius:50%;filter:blur(120px)}
.pfx-aurora i:nth-child(1){width:44vmax;height:44vmax;left:-14vmax;top:-16vmax;background:var(--brand);opacity:.12;animation:pfxDrift1 40s ease-in-out infinite alternate}
.pfx-aurora i:nth-child(2){width:36vmax;height:36vmax;right:-14vmax;top:22vh;background:#76352e;opacity:.08;animation:pfxDrift2 46s ease-in-out infinite alternate}
.pfx-aurora i:nth-child(3){width:32vmax;height:32vmax;left:26vw;bottom:-22vmax;background:#35111b;opacity:.06;animation:pfxDrift3 44s ease-in-out infinite alternate}
:root[data-theme="light"] .pfx-aurora i{opacity:.06!important}
.pfx-scroll{position:fixed;left:0;top:0;height:2px;width:100%;transform-origin:left;transform:scaleX(var(--p,0));z-index:100001;pointer-events:none;background:var(--brand)}

/* ---------- page + nav ---------- */
.pfx main.main{animation:pfxPage .5s cubic-bezier(.2,.8,.2,1) backwards}
.pfx .top-nav .nav{position:relative;transition:transform .25s,color .25s,background .25s;animation:pfxDrop .5s cubic-bezier(.2,.8,.2,1) backwards;animation-delay:calc(var(--n,0)*50ms)}
.pfx .top-nav .nav:nth-child(1){--n:1}.pfx .top-nav .nav:nth-child(2){--n:2}.pfx .top-nav .nav:nth-child(3){--n:3}.pfx .top-nav .nav:nth-child(4){--n:4}
.pfx .top-nav .nav:nth-child(5){--n:5}.pfx .top-nav .nav:nth-child(6){--n:6}.pfx .top-nav .nav:nth-child(7){--n:7}.pfx .top-nav .nav:nth-child(8){--n:8}
.pfx .top-nav .nav:nth-child(9){--n:9}.pfx .top-nav .nav:nth-child(10){--n:10}
.pfx .top-nav .nav:hover{transform:translateY(-1px)}
.pfx .top-nav .nav svg{transition:transform .3s cubic-bezier(.3,1.5,.5,1)}
.pfx .top-nav .nav:hover svg{transform:scale(1.15)}
.pfx .top-nav .nav.on::after{content:"";position:absolute;left:16%;right:16%;bottom:-3px;height:2px;border-radius:2px;background:var(--brand);opacity:.85}
.pfx .toast{animation:pfxToast .45s cubic-bezier(.2,1.2,.4,1) backwards}

/* ---------- reveal on scroll ---------- */
.pfx .pfx-rv{opacity:0;transform:translateY(18px)}
.pfx .pfx-rv.pfx-in{opacity:1;transform:none;
  transition:opacity .6s cubic-bezier(.2,.8,.2,1) var(--pfx-d,0ms),transform .6s cubic-bezier(.2,.8,.2,1) var(--pfx-d,0ms)}

/* ---------- cards ---------- */
.pfx .panel,.pfx .kpi{position:relative;transition:transform .3s cubic-bezier(.2,.8,.2,1),border-color .3s}
.pfx .panel::before,.pfx .kpi::before{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:0;transition:opacity .3s;
  background:radial-gradient(380px circle at var(--mx,50%) var(--my,50%),color-mix(in srgb,var(--brand) 7%,transparent),transparent 60%)}
.pfx .panel:hover::before,.pfx .kpi:hover::before{opacity:1}
.pfx .panel:hover{border-color:color-mix(in srgb,var(--brand) 35%,var(--line)) !important}
.pfx .kpi:hover{transform:translateY(-2px)}
.pfx .kpi .v{font-variant-numeric:tabular-nums}
.pfx .pfx-item{animation:pfxSlide .5s cubic-bezier(.2,.8,.2,1) backwards;animation-delay:calc(var(--i,0)*70ms);transition:background .25s}
.pfx .pfx-item:hover{background:color-mix(in srgb,var(--brand) 5%,transparent)}
.pfx .rowline{transition:background .25s}
.pfx .rowline:hover{background:color-mix(in srgb,var(--brand) 5%,transparent)}
.pfx tbody tr{animation:pfxSlide .45s cubic-bezier(.2,.8,.2,1) backwards;transition:background .2s}
.pfx tbody tr:hover{background:color-mix(in srgb,var(--brand) 5%,transparent)}
.pfx tbody tr:nth-child(2){animation-delay:.04s}.pfx tbody tr:nth-child(3){animation-delay:.08s}.pfx tbody tr:nth-child(4){animation-delay:.12s}
.pfx tbody tr:nth-child(5){animation-delay:.16s}.pfx tbody tr:nth-child(6){animation-delay:.2s}.pfx tbody tr:nth-child(7){animation-delay:.24s}
.pfx tbody tr:nth-child(8){animation-delay:.28s}.pfx tbody tr:nth-child(9){animation-delay:.32s}.pfx tbody tr:nth-child(n+10){animation-delay:.36s}
.pfx .track>div{transform-origin:left;animation:pfxGrow .9s cubic-bezier(.2,.8,.2,1) .1s backwards}

/* ---------- buttons & inputs (matte) ---------- */
.pfx .btn{position:relative;overflow:hidden;transition:transform .2s,filter .25s,background .25s,border-color .25s}
.pfx .btn:hover{transform:translateY(-1px)}
.pfx .btn.pri:hover{filter:brightness(1.07)}
.pfx .btn:active{transform:scale(.98)}
.pfx .btn::before{content:"";position:absolute;left:var(--rx,50%);top:var(--ry,50%);width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;
  background:rgba(255,255,255,.3);opacity:0;pointer-events:none}
.pfx .btn.pfx-rip::before{animation:pfxRipple .6s ease-out}
.pfx .seg button{transition:transform .2s,background .25s}
.pfx .seg button.on{animation:pfxPop .3s both}
.pfx .chip.approved{animation:pfxPop .4s both}
.pfx .f,.pfx select,.pfx textarea,.pfx input{transition:box-shadow .25s,border-color .25s}
.pfx .f:focus,.pfx select:focus,.pfx textarea:focus,.pfx input:focus{outline:none;border-color:var(--brand) !important;box-shadow:0 0 0 3px color-mix(in srgb,var(--brand) 18%,transparent)}
.pfx .pfx-spark{display:inline-block;color:var(--brand);animation:pfxSpark 6s ease-in-out infinite}
.pfx .pfx-role{transition:transform .25s,border-color .25s}
.pfx .pfx-role:hover{transform:translateY(-2px)}
.pfx .pfx-role[aria-checked="true"]{animation:pfxPop .3s both}
.pfx .pfx-pie{animation:pfxSpin .8s cubic-bezier(.2,.8,.2,1) backwards}
.pfx .pfx-slice{transition:transform .25s;cursor:pointer}
.pfx .pfx-slice:hover{transform:scale(1.04)}

/* ---------- welcome hero ---------- */
.pfx-hero{position:relative;overflow:hidden;display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr);gap:32px;align-items:center;border-radius:20px;
  padding:clamp(22px,3.5vw,40px);margin-bottom:22px;border:1px solid var(--line);background:var(--surface)}
.pfx-hero-copy{position:relative;z-index:1;max-width:620px}
.pfx-hero h2{font-size:clamp(26px,3.6vw,38px);line-height:1.15;margin:8px 0 10px;letter-spacing:-.01em}
.pfx-grad-text{color:var(--brand)}
.pfx-lead{font-size:clamp(15px,1.6vw,17px);line-height:1.65;margin:0;max-width:52ch}
.pfx-hero-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:20px}
.pfx-hero-stats{display:flex;gap:10px;flex-wrap:wrap;margin-top:18px}
.pfx-stat{padding:6px 14px;border-radius:999px;font-size:13px;border:1px solid var(--line);background:var(--surface-2)}
.pfx-stat b{font-size:15px}
.pfx-hero-art{min-width:0}
@media (max-width:900px){.pfx-hero{grid-template-columns:1fr}.pfx-hero-art{display:none}}

/* ---------- illustrations / photos ---------- */
.art-stage{position:relative;aspect-ratio:520/420;width:100%;max-width:520px;margin-inline:auto}
.art-scene,.art-photo{position:absolute;inset:0;width:100%;height:100%;border-radius:22px;display:block}
.art-photo{object-fit:cover}
.art-card{position:absolute;display:flex;gap:10px;align-items:center;padding:10px 14px;border-radius:14px;background:var(--surface);border:1px solid var(--line);
  box-shadow:0 8px 22px -14px rgba(0,0,0,.4);font-size:13px;line-height:1.35;color:var(--text);animation:artFloat 9s ease-in-out infinite alternate}
.art-card.a{left:-3%;top:12%}
.art-card.b{right:-3%;bottom:10%;animation-delay:-4s}
.art-card small{display:block;color:var(--muted);font-size:12px}
.art-card .ic{width:32px;height:32px;border-radius:10px;display:grid;place-items:center;flex:none;color:var(--brand);background:color-mix(in srgb,var(--brand) 14%,transparent)}
.art-bars{display:grid;gap:4px;width:92px;margin-top:5px}
.art-bars i{display:block;height:5px;border-radius:3px;background:var(--brand);opacity:.8}
.art-tile{display:grid;place-items:center;flex:none;border-radius:12px;color:hsl(var(--h) 55% 62%);background:hsl(var(--h) 55% 55% / .15);border:1px solid hsl(var(--h) 55% 55% / .3)}
.art-empty{display:grid;justify-items:center;gap:6px;text-align:center;padding:22px 10px}
.art-empty b{color:var(--text)}

/* ---------- sign-in ---------- */
.auth-shell{display:grid;grid-template-columns:1.05fr 1fr;max-width:1000px;margin:40px auto;border:1px solid var(--line);border-radius:22px;overflow:hidden;background:var(--surface)}
.auth-art{padding:34px;background:var(--surface-2);border-right:1px solid var(--line);display:flex;flex-direction:column;gap:18px}
.auth-brand{display:flex;align-items:center;gap:10px;font-weight:700;font-size:18px;color:var(--text)}
.auth-art h2{font-size:clamp(21px,2.4vw,28px);line-height:1.25;margin:0;letter-spacing:-.01em}
.auth-points{list-style:none;margin:0;padding:0;display:grid;gap:10px}
.auth-points li{display:flex;gap:10px;align-items:flex-start;font-size:14px;color:var(--muted);line-height:1.5}
.auth-points svg{flex:none;color:var(--brand);margin-top:2px}
.auth-form{padding:clamp(26px,4vw,46px);display:flex;flex-direction:column;justify-content:center;text-align:center}
@media (max-width:820px){.auth-shell{grid-template-columns:1fr}.auth-art{display:none}}

/* ---------- landing sections ---------- */
.lp{max-width:1120px;margin:0 auto;padding:80px 24px 40px;color:var(--text);text-align:left}
.lp section{margin-bottom:96px}
.lp-eyebrow{font-size:12px;letter-spacing:.14em;font-weight:700;color:var(--brand);margin:0;text-align:inherit}
.lp h2{font-size:clamp(26px,3.2vw,36px);line-height:1.2;margin:10px 0 12px;letter-spacing:-.01em;text-align:center}
.lp section>.lp-eyebrow{text-align:center}
.lp-sub{color:var(--muted);line-height:1.7;max-width:620px;margin:0 auto 34px;text-align:center}
.lp-steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(250px,100%),1fr));gap:20px}
.lp-card{border:1px solid var(--line);background:var(--surface);border-radius:16px;padding:26px;transition:transform .25s,border-color .25s}
.lp-card:hover{transform:translateY(-3px);border-color:color-mix(in srgb,var(--brand) 40%,var(--line))}
.lp-card h3{margin:6px 0 8px;font-size:18px}
.lp-card p{margin:0;color:var(--muted);line-height:1.65;font-size:15px}
.lp-ico{display:grid;place-items:center;width:46px;height:46px;border-radius:12px;margin-bottom:14px;color:var(--brand);background:color-mix(in srgb,var(--brand) 14%,transparent)}
.lp-num{font-size:11px;letter-spacing:.14em;font-weight:700;color:var(--muted)}
.lp-split{display:grid;grid-template-columns:1fr 1fr;gap:56px;align-items:center}
.lp-split.rev>*:first-child{order:2}
.lp-list{list-style:none;margin:0;padding:0;display:grid;gap:12px}
.lp-list li{display:flex;gap:10px;align-items:flex-start;line-height:1.55}
.lp-list svg{flex:none;color:var(--ok);margin-top:2px}
.lp-foot{text-align:center;font-size:13px;color:var(--muted);max-width:640px;margin:0 auto;line-height:1.6}
@media (max-width:860px){.lp-split{grid-template-columns:1fr;gap:32px}.lp-split.rev>*:first-child{order:0}}

.pfx-hero-art{position:relative;z-index:1}

/* doctor / org top nav carries 9 items: tighter spacing, icon-only for inactive items on narrower screens */
.top-nav.dense{gap:2px;min-width:0}
.top-nav.dense .nav{padding-left:10px!important;padding-right:10px!important;gap:6px!important;font-size:14px!important}
@media (max-width:1560px){.top-nav.dense .nav:not(.on) span:not(.count){display:none}}

/* ---------- data-driven dashboard motion ---------- */
.pfx .tc-line{stroke-dasharray:1;stroke-dashoffset:1;animation:pfxDraw 1.6s cubic-bezier(.4,.1,.2,1) .15s forwards}
.pfx .tc-area{opacity:0;animation:pfxFade .9s ease 1.1s forwards}
.pfx .tc-dot{transform-box:fill-box;transform-origin:center;animation:pfxDot .45s cubic-bezier(.3,1.6,.5,1) backwards;animation-delay:calc(.5s + var(--i,0)*70ms)}
.pfx .tc-live{transform-box:fill-box;transform-origin:center;animation:pfxPing 2.2s ease-out infinite}
.pfx .dn-seg{animation:pfxArc 1.1s cubic-bezier(.3,.1,.2,1) backwards;animation-delay:calc(var(--i,0)*.18s)}
.pfx .top-nav .count{animation:pfxBadge 2.6s ease-in-out infinite}
.pfx-live{position:relative;overflow:hidden;display:flex;align-items:center;gap:14px;padding:12px 18px;margin-bottom:22px;border:1px solid var(--line);border-radius:14px;background:var(--surface)}
.live-tag{display:inline-flex;align-items:center;gap:8px;flex:none;font-size:11px;font-weight:700;letter-spacing:.12em;color:var(--muted)}
.live-tag i{width:8px;height:8px;border-radius:50%;background:var(--ok);animation:pfxLive 1.8s infinite}
.live-body{display:flex;align-items:center;gap:10px;min-width:0;flex:1;animation:pfxFeedIn .5s cubic-bezier(.2,.8,.2,1)}
.live-body .chip{flex:none}
.live-who{flex:none;font-size:13px}
.live-text{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--text)}
.live-count{flex:none;font-size:12px;color:var(--muted)}
.live-bar{position:absolute;left:0;bottom:0;height:2px;width:100%;background:var(--brand);transform-origin:left;animation:pfxTick 5s linear forwards}
@media (max-width:720px){.live-who{display:none}}
.rate-bar{height:5px;min-width:96px;margin:6px 0 4px;border-radius:3px;background:var(--line);overflow:hidden}
.rate-bar i{display:block;height:100%;border-radius:3px;background:linear-gradient(90deg,var(--brand),var(--ok));transform-origin:left;animation:pfxGrow 1s cubic-bezier(.2,.8,.2,1) .25s backwards}
.trk{display:flex;align-items:flex-start;margin:12px 0 2px}
.trk-s{position:relative;flex:1;display:flex;flex-direction:column;align-items:flex-start;gap:6px;font-size:12px;color:var(--muted)}
.trk-s:last-child{flex:0 0 auto}
.trk-s:not(:last-child)::before,.trk-s:not(:last-child)::after{content:"";position:absolute;left:16px;right:4px;top:5px;height:2px;border-radius:2px;background:var(--line)}
.trk-s.fill:not(:last-child)::after{background:var(--brand);transform-origin:left;animation:pfxGrow .9s cubic-bezier(.2,.8,.2,1) .4s backwards}
.trk-s:not(.fill)::after{display:none}
.trk-dot{position:relative;z-index:2;width:12px;height:12px;border-radius:50%;background:var(--surface);border:2px solid var(--line)}
.trk-s.on .trk-dot{background:var(--brand);border-color:var(--brand)}
.trk-s.cur .trk-dot{animation:pfxCur 2s ease-out infinite}
.trk-s.on{color:var(--text)}
.pfx-journey{margin-top:22px;max-width:540px}
.sp{display:grid;gap:14px;padding:6px 0 4px}
.sp-steps{list-style:none;margin:0;padding:0;display:grid;gap:9px}
.sp-steps li{display:flex;align-items:center;gap:10px;font-size:14px;color:var(--muted);transition:color .3s}
.sp-steps li.now{color:var(--text);font-weight:600}
.sp-steps li.done{color:var(--text)}
.sp-dot{width:18px;height:18px;border-radius:50%;display:grid;place-items:center;font-size:11px;border:2px solid var(--line);color:#fff;transition:background .3s,border-color .3s}
.sp-steps li.now .sp-dot{border-color:var(--brand);border-top-color:transparent;animation:pfxSpinDot .8s linear infinite}
.sp-steps li.done .sp-dot{background:var(--ok);border-color:var(--ok)}
.sp-dots{display:inline-flex;gap:3px;margin-left:2px}
.sp-dots i{width:4px;height:4px;border-radius:50%;background:var(--brand);animation:pfxBlink 1.2s infinite}
.sp-dots i:nth-child(2){animation-delay:.2s}.sp-dots i:nth-child(3){animation-delay:.4s}
.sp-skel{display:flex;gap:12px;align-items:center;padding:12px 0;border-top:1px solid var(--line)}
.sk-tile{width:44px;height:44px;border-radius:12px;flex:none}
.sk-lines{display:grid;gap:8px;flex:1}
.sk-lines i{display:block;height:9px;border-radius:5px}
.sk-lines i+i{width:60%}
.sk-tile,.sk-lines i{background:linear-gradient(90deg,var(--surface-2) 25%,color-mix(in srgb,var(--text) 10%,var(--surface-2)) 50%,var(--surface-2) 75%);background-size:200% 100%;animation:pfxShimmer 1.4s linear infinite}
@keyframes pfxDraw{to{stroke-dashoffset:0}}
@keyframes pfxFade{to{opacity:1}}
@keyframes pfxDot{from{opacity:0;transform:scale(0)}}
@keyframes pfxPing{0%{opacity:.7;transform:scale(1)}100%{opacity:0;transform:scale(3.2)}}
@keyframes pfxArc{from{stroke-dasharray:0 1000}}
@keyframes pfxBadge{0%,100%{scale:1}50%{scale:1.12}}
@keyframes pfxLive{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--ok) 55%,transparent)}70%,100%{box-shadow:0 0 0 8px transparent}}
@keyframes pfxCur{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--brand) 55%,transparent)}70%,100%{box-shadow:0 0 0 8px transparent}}
@keyframes pfxFeedIn{from{opacity:0;translate:0 10px}}
@keyframes pfxTick{from{transform:scaleX(1)}to{transform:scaleX(0)}}
@keyframes pfxSpinDot{to{transform:rotate(360deg)}}
@keyframes pfxBlink{0%,80%,100%{opacity:.25}40%{opacity:1}}
@keyframes pfxShimmer{to{background-position:-200% 0}}
@media (prefers-reduced-motion:reduce){.pfx .tc-line{stroke-dashoffset:0!important}.pfx .tc-area{opacity:1!important}.sk-tile,.sk-lines i,.live-bar,.rate-bar i,.trk-s *{animation:none!important}}

/* ---------- health prep tips ---------- */
.prep{margin-top:20px}
.prep-head{display:flex;gap:14px;align-items:center}
.prep-head>div:nth-child(2){flex:1;min-width:0}
.prep-ico{width:48px;height:48px;border-radius:14px;display:grid;place-items:center;font-size:24px;flex:none;background:color-mix(in srgb,var(--brand) 14%,transparent);border:1px solid color-mix(in srgb,var(--brand) 30%,transparent)}
.prep-ring{position:relative;width:56px;height:56px;flex:none}
.prep-ring svg{transform:rotate(-90deg)}
.prep-ring b{position:absolute;inset:0;display:grid;place-items:center;font-size:12px}
.prep-ring .arc{transition:stroke-dashoffset .6s cubic-bezier(.2,.8,.2,1)}
.prep-bar{height:4px;border-radius:2px;background:var(--line);margin:14px 0 20px;overflow:hidden}
.prep-bar i{display:block;height:100%;background:linear-gradient(90deg,var(--brand),var(--ok));transition:width .5s cubic-bezier(.2,.8,.2,1)}
.prep-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr));gap:28px}
.prep h3{font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);margin:0 0 12px}
.prep-list,.prep-ask{list-style:none;margin:0;padding:0;display:grid;gap:11px}
.prep-list li{animation:pfxSlide .45s cubic-bezier(.2,.8,.2,1) backwards;animation-delay:calc(var(--i,0)*60ms)}
.prep-list label{display:flex;gap:10px;align-items:flex-start;cursor:pointer;line-height:1.55;font-size:14.5px}
.prep-list input{accent-color:var(--brand);margin-top:4px;flex:none;width:16px;height:16px}
.prep-list label:has(input:checked) span{opacity:.55;text-decoration:line-through}
.prep-ask li{position:relative;padding-left:20px;line-height:1.55;font-size:14.5px}
.prep-ask li::before{content:"?";position:absolute;left:0;color:var(--brand);font-weight:700}
.prep-urgent{margin-top:24px;padding:14px 16px;border-radius:12px;border:1px solid color-mix(in srgb,var(--crit) 55%,transparent);background:color-mix(in srgb,var(--crit) 8%,transparent)}
.prep-urgent b{color:var(--crit)}
.prep-urgent ul{margin:8px 0 0;padding-left:20px;display:grid;gap:4px;font-size:14px;line-height:1.5}
.prep-chips{display:flex;gap:10px;flex-wrap:wrap;margin-top:12px}
.prep-chips .btn{display:inline-flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left}
.prep-chips small{opacity:.75;font-weight:400;max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
@media (prefers-reduced-motion:reduce){.prep-list li,.prep-ring .arc,.prep-bar i{animation:none!important;transition:none!important}}

@keyframes artFloat{to{translate:0 -8px}}
@media (prefers-reduced-motion:reduce){.art-card{animation:none!important}.lp-card{transition:none}}

@keyframes pfxDrift1{to{transform:translate(10vw,8vh) scale(1.1)}}
@keyframes pfxDrift2{to{transform:translate(-12vw,-6vh) scale(1.12)}}
@keyframes pfxDrift3{to{transform:translate(8vw,-10vh) scale(.92)}}
@keyframes pfxPage{from{opacity:0;translate:0 12px}}
@keyframes pfxDrop{from{opacity:0;translate:0 -10px}}
@keyframes pfxRipple{from{opacity:.7;transform:scale(1)}to{opacity:0;transform:scale(26)}}
@keyframes pfxToast{from{opacity:0;scale:.9;translate:0 16px}}
@keyframes pfxPop{0%{transform:scale(.85)}70%{transform:scale(1.05)}100%{transform:scale(1)}}
@keyframes pfxSpin{from{opacity:0;transform:rotate(-90deg) scale(.8)}}
@keyframes pfxSlide{from{opacity:0;translate:-14px 0}}
@keyframes pfxGrow{from{transform:scaleX(0)}}
@keyframes pfxSpark{0%,100%{transform:rotate(0) scale(1)}50%{transform:rotate(90deg) scale(1.12)}}
@keyframes pfxOrb{to{transform:translate(-30px,24px) scale(1.12)}}
@keyframes pfxPlus{0%{opacity:0;transform:translateY(0) rotate(0)}12%{opacity:.25}85%{opacity:.15}100%{opacity:0;transform:translateY(-240px) rotate(180deg)}}
@keyframes pfxWave{0%,60%,100%{transform:rotate(0)}10%,30%{transform:rotate(14deg)}20%,40%{transform:rotate(-8deg)}50%{transform:rotate(6deg)}}
@keyframes pfxCaret{50%{border-color:transparent}}
@keyframes pfxEcg{to{stroke-dashoffset:-1100}}
@media (max-width:720px){.pfx .top-nav .nav.on::after{display:none}}
@media (prefers-reduced-motion:reduce){
  .pfx *,.pfx *::before,.pfx *::after,.pfx-hero *,.pfx-aurora *{animation:none!important;transition:none!important}
  .pfx .pfx-rv{opacity:1!important;transform:none!important}
}

/* ---- design pass: line icons, search-first hero, provider sidebar, needs-attention ---- */
.gl{display:inline-block;vertical-align:-.14em;flex:none}
.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.pfx-searchbar{display:flex;gap:10px;margin-top:18px;max-width:580px}
.pfx-search-input{flex:1;min-width:0;height:54px;padding:0 18px;font:inherit;font-size:16px;border-radius:14px;border:1px solid var(--line);background:var(--surface);color:var(--text)}
.pfx-search-input:focus-visible{outline:2px solid var(--brand);outline-offset:2px}
.pfx-searchbar .btn{min-height:54px;padding:0 24px;border-radius:14px;white-space:nowrap}
.pfx-below{display:flex;flex-wrap:wrap;align-items:center;gap:14px 20px;margin:4px 0 22px}
.pfx-below .pfx-hero-stats{margin:0}
.pfx-below .pfx-journey{flex:1 1 100%;margin:0}
@media (max-width:560px){.pfx-searchbar{flex-direction:column}.pfx-searchbar .btn{width:100%}}
.shell.has-side{display:grid;grid-template-columns:232px minmax(0,1fr);gap:24px;align-items:start;flex:1;width:100%;max-width:1520px;margin:0 auto;padding:0 20px;box-sizing:border-box}
.shell.has-side>main.main{min-width:0}
.topbar.has-side{justify-content:space-between}
.sidenav{position:sticky;top:84px;display:flex;flex-direction:column;gap:18px;padding:18px 0 24px}
.sn-h{margin:0 0 6px;padding:0 12px;font-size:11px;letter-spacing:.09em;text-transform:uppercase;color:var(--muted)}
.sn-item{display:flex;align-items:center;gap:10px;width:100%;padding:9px 12px;border:0;border-radius:10px;background:transparent;color:var(--text);font:inherit;font-size:14.5px;text-align:left;cursor:pointer;transition:background .2s}
.sn-item:hover{background:var(--surface-2,rgba(120,120,120,.1))}
.sn-item.on{background:var(--surface-2,rgba(120,120,120,.14));box-shadow:inset 3px 0 0 var(--brand);font-weight:600}
.sn-item .count{margin-left:auto}
@media (max-width:900px){.shell.has-side{grid-template-columns:minmax(0,1fr);gap:0;padding:0 12px}.sidenav{position:static;flex-direction:row;overflow-x:auto;gap:4px;padding:10px 0}.sn-group{display:flex;gap:4px}.sn-h{display:none}.sn-item{width:auto;white-space:nowrap}}
.att{margin-bottom:22px}
.att-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap}
.att-head h2{margin:0;font-size:22px}
.att-grid{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:16px;margin-top:14px}
@media (max-width:900px){.att-grid{grid-template-columns:1fr}}
.att-row{display:flex;align-items:center;gap:12px;width:100%;padding:11px 4px;border:0;border-top:1px solid var(--line);background:transparent;color:var(--text);font:inherit;text-align:left;cursor:pointer}
.att-row:first-of-type{border-top:0}
.att-row:hover{background:var(--surface-2,rgba(120,120,120,.08))}
.att-main{flex:1;min-width:0;display:flex;flex-direction:column}
.att-main span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--muted);font-size:13px}
.att-big{font-size:40px;line-height:1;font-weight:700;margin:6px 0 4px}
/* ---- activities ---- */
.act-card{margin-top:14px}
.act-h{margin:4px 0 0;font-size:20px}
.act-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.act-tabs{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px}
.act-tab{display:inline-flex;align-items:center;gap:8px;padding:10px 16px;border-radius:999px;border:1px solid var(--line);background:transparent;color:var(--text);font:inherit;cursor:pointer}
.act-tab.on{background:var(--surface-2,rgba(120,120,120,.16));border-color:var(--brand);font-weight:600}
.act-seg{display:inline-flex;gap:4px;padding:4px;border:1px solid var(--line);border-radius:12px;flex-wrap:wrap}
.act-seg-b{padding:7px 14px;border:0;border-radius:9px;background:transparent;color:var(--text);font:inherit;font-size:14px;cursor:pointer}
.act-seg-b.on{background:var(--surface-2,rgba(120,120,120,.18));font-weight:600}
.act-flow{padding:18px 4px 4px;display:flex;flex-direction:column;gap:12px;align-items:flex-start}
.act-prompt{font-size:19px;line-height:1.5;margin:0;max-width:560px}
.act-dots{display:flex;gap:6px}.act-dots i{width:8px;height:8px;border-radius:50%;background:var(--line)}.act-dots i.on{background:var(--brand)}
.mf-card{margin:12px 0;padding:26px 22px;min-height:150px;border:1px solid var(--line);border-radius:18px;display:flex;flex-direction:column;gap:12px;justify-content:center;transition:border-color .2s}
.mf-card:focus-visible{outline:2px solid var(--brand);outline-offset:2px}
.mf-card.ok{border-color:#3fa66b}.mf-card.bad{border-color:#d4645c}
.mf-s{margin:0;font-size:21px;line-height:1.4}
.mf-w{margin:0;color:var(--muted);line-height:1.5}
.act-opts{display:grid;gap:8px}
.act-opt{padding:12px 14px;text-align:left;border:1px solid var(--line);border-radius:12px;background:transparent;color:var(--text);font:inherit;cursor:pointer}
.act-opt:not(:disabled):hover{background:var(--surface-2,rgba(120,120,120,.12))}
.act-opt.ok{border-color:#3fa66b;background:rgba(63,166,107,.14)}.act-opt.bad{border-color:#d4645c;background:rgba(212,100,92,.14)}
.act-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr));gap:12px;align-items:end;margin-top:12px}
.act-form label{display:flex;flex-direction:column;gap:6px;font-size:13px;color:var(--muted)}
.act-note{font-size:13px;color:var(--muted);margin:0 0 16px;line-height:1.5;max-width:720px}
.act-tab{min-height:44px}
.act-steps{display:flex;gap:8px;flex-wrap:wrap;list-style:none;padding:0;margin:0 0 18px}
.act-step{padding:8px 14px;border-radius:999px;border:1px solid var(--line);background:transparent;color:var(--muted);font:inherit;font-size:14px;cursor:pointer}
.act-step.on{color:var(--text);border-color:var(--brand);font-weight:600}
.act-topics{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(170px,100%),1fr));gap:10px;margin-top:8px}
.act-topic{display:flex;align-items:center;gap:10px;padding:12px 14px;text-align:left;border:1px solid var(--line);border-radius:12px;background:transparent;color:var(--text);font:inherit;cursor:pointer;min-height:44px}
.act-topic.on{border-color:var(--brand);background:var(--surface-2,rgba(120,120,120,.16));font-weight:600}
.act-list{list-style:none;padding:0;margin:0;display:grid;gap:6px}
.act-check{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-bottom:1px solid var(--line)}
.act-check input{margin-top:4px;width:18px;height:18px;flex:0 0 auto}
.act-check label{cursor:pointer;line-height:1.5}
.act-warn{border:1px solid #d4645c;background:rgba(212,100,92,.1);border-radius:12px;padding:12px 14px;margin-top:8px}
.act-warn .act-list{margin-top:6px;list-style:disc;padding-left:20px}
.act-field{display:flex;flex-direction:column;gap:8px;font-size:14px;color:var(--text)}
.act-area{width:100%;min-height:96px;border-radius:12px;border:1px solid var(--line);background:transparent;color:var(--text);font:inherit;padding:10px;box-sizing:border-box;resize:vertical}
.act-nav{display:flex;gap:10px;flex-wrap:wrap;margin-top:16px}
.act-btn{padding:11px 18px;border-radius:999px;border:1px solid var(--brand);background:var(--brand);color:var(--on-brand,#2b1a08);font:inherit;font-weight:600;cursor:pointer;min-height:44px}
.act-btn:disabled{opacity:.45;cursor:not-allowed}
.act-btn.ghost{background:transparent;color:var(--text);border-color:var(--line);font-weight:500}
.act-h3{margin:14px 0 6px;font-size:16px;font-weight:600}
.wk-cell{display:flex;flex-direction:column;gap:8px}
.wk-cell .btn{align-self:flex-start}
.act-print{display:block}
@media print{
  body *{visibility:hidden}
  .act-print,.act-print *{visibility:visible}
  .act-print{position:absolute;left:0;top:0;width:100%;padding:24px;background:#fff;color:#000}
  .act-noprint{display:none!important}
}
@media (max-width:640px){
  .act-tabs{flex-wrap:nowrap;overflow-x:auto}
  .act-tab{flex:0 0 auto}
}
.act-in{padding:10px 12px;font:inherit;font-size:15px;border-radius:10px;border:1px solid var(--line);background:var(--surface);color:var(--text);min-width:0}
.act-in:focus-visible{outline:2px solid var(--brand);outline-offset:1px}
.act-list,.act-checks{list-style:none;margin:14px 0 0;padding:0}
.act-list li,.act-checks li{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 2px;border-top:1px solid var(--line)}
.act-list li span{display:flex;flex-direction:column;gap:2px;min-width:0}
.act-list small{color:var(--muted);font-size:13px}
.act-checks label{display:flex;gap:10px;align-items:flex-start;cursor:pointer;flex:1;line-height:1.4}
.act-checks input{margin-top:4px;width:18px;height:18px;accent-color:var(--brand)}
.act-x{border:0;background:transparent;color:var(--muted);cursor:pointer;font-size:14px;padding:6px 8px;border-radius:8px}
.act-x:hover{background:var(--surface-2,rgba(120,120,120,.14));color:var(--text)}
.mood-grid{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,1fr);gap:16px;margin-top:14px}
@media (max-width:820px){.mood-grid{grid-template-columns:1fr}}
.mood-row{margin-top:14px}
.mood-row h3{margin:0 0 8px;font-size:15px}
.mood-opts{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}
.mood-opt{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:10px 2px;min-height:68px;border:1px solid var(--line);border-radius:12px;background:transparent;color:var(--muted);font:inherit;font-size:12px;cursor:pointer;transition:background .2s,border-color .2s}
.mood-opt:hover{background:var(--surface-2,rgba(120,120,120,.12))}
.mood-opt.on{border-color:var(--brand);color:var(--text);background:var(--surface-2,rgba(120,120,120,.16))}
.plant-card{display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px;color:var(--text)}
.chart-legend{display:flex;gap:16px;flex-wrap:wrap;font-size:13px;color:var(--muted);margin-top:8px}
.chart-legend i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px}
.bs-wrap{display:grid;grid-template-columns:130px minmax(0,1fr);gap:28px;align-items:center;margin-top:10px}
@media (max-width:640px){.bs-wrap{grid-template-columns:1fr;justify-items:center}}
.bs-shape{fill:rgba(120,120,120,.10);stroke:var(--line);stroke-width:1.2;transition:fill .6s,opacity .6s,stroke .6s}
.bs-shape.on{fill:var(--brand);stroke:var(--brand);opacity:.75;animation:bsPulse 4s ease-in-out infinite}
.bs-shape.fin{fill:var(--brand);opacity:.35}
@keyframes bsPulse{50%{opacity:.4}}
@media (prefers-reduced-motion:reduce){.bs-shape.on{animation:none}}
.br-bar{height:4px;border-radius:4px;background:var(--line);overflow:hidden}
.br-bar i{display:block;height:100%;background:var(--brand);transition:width .25s linear}
`;

function useFx(enabled, page) {
  React.useLayoutEffect(() => {
    if (!enabled || typeof window === "undefined") return undefined;
    const reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const undo = [];
    window.scrollTo(0, 0);

    // scroll progress bar
    const bar = document.querySelector(".pfx-scroll");
    let ticking = false;
    const onScroll = () => {
      if (ticking) return; ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        const h = document.documentElement.scrollHeight - window.innerHeight;
        if (bar) bar.style.setProperty("--p", String(h > 0 ? Math.min(1, window.scrollY / h) : 0));
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
    undo.push(() => window.removeEventListener("scroll", onScroll));

    if (!reduce) {
      // cursor spotlight on cards
      const onMove = (e) => {
        const el = e.target.closest && e.target.closest(".panel, .kpi");
        if (!el) return;
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", (e.clientX - r.left) + "px");
        el.style.setProperty("--my", (e.clientY - r.top) + "px");
      };
      document.addEventListener("pointermove", onMove, { passive: true });
      undo.push(() => document.removeEventListener("pointermove", onMove));

      // click ripple on buttons
      const onClick = (e) => {
        const b = e.target.closest && e.target.closest(".btn");
        if (!b || b.disabled) return;
        const r = b.getBoundingClientRect();
        b.style.setProperty("--rx", (e.clientX - r.left) + "px");
        b.style.setProperty("--ry", (e.clientY - r.top) + "px");
        b.classList.remove("pfx-rip"); void b.offsetWidth; b.classList.add("pfx-rip");
        setTimeout(() => b.classList.remove("pfx-rip"), 700);
      };
      document.addEventListener("click", onClick);
      undo.push(() => document.removeEventListener("click", onClick));

      // staggered reveal as sections scroll into view
      const main = document.querySelector("main.main");
      if (main && "IntersectionObserver" in window) {
        const SEL = ".panel, .kpi, .phead, .page-head, .sc-hero, .sc-spot, .sc-habit, .setrow, .decision, .pfx-hero";
        const timers = [];
        const io = new IntersectionObserver((entries) => {
          let n = 0;
          entries.forEach((en) => {
            if (!en.isIntersecting) return;
            const el = en.target; io.unobserve(el);
            const d = Math.min(n++, 8) * 70;
            el.style.setProperty("--pfx-d", d + "ms");
            requestAnimationFrame(() => el.classList.add("pfx-in"));
            timers.push(setTimeout(() => { el.classList.remove("pfx-rv", "pfx-in"); el.style.removeProperty("--pfx-d"); }, 1100 + d));
          });
        }, { threshold: 0.06, rootMargin: "0px 0px -30px 0px" });
        const prep = (root) => {
          const list = [];
          if (root.matches && root.matches(SEL)) list.push(root);
          if (root.querySelectorAll) root.querySelectorAll(SEL).forEach((x) => list.push(x));
          list.forEach((el) => { if (el.dataset.pfx) return; el.dataset.pfx = "1"; el.classList.add("pfx-rv"); io.observe(el); });
        };
        prep(main);
        const mo = new MutationObserver((muts) => muts.forEach((m) => m.addedNodes.forEach((nd) => { if (nd.nodeType === 1) prep(nd); })));
        mo.observe(main, { childList: true, subtree: true });
        undo.push(() => { io.disconnect(); mo.disconnect(); timers.forEach(clearTimeout); });
      }
    }
    return () => undo.forEach((fn) => fn());
  }, [enabled, page]);
}

function CountUp({ value, duration = 900, decimals = 0 }) {
  const target = Number(value) || 0;
  const [n, setN] = useState(0);
  useEffect(() => {
    const reduce = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || target === 0) { setN(target); return undefined; }
    let raf, start = null;
    const step = (ts) => {
      if (start === null) start = ts;
      const p = Math.min(1, (ts - start) / duration);
      setN(+(target * (1 - Math.pow(1 - p, 3))).toFixed(decimals));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, decimals]);
  return <>{decimals ? Number(n).toFixed(decimals) : n}</>;
}

/* =====================================================================
   VISUALS: illustrations + optional real photos.
   To use real photos, put licensed images in /public/images and set the
   paths below, e.g. patient: "/images/patient-hero.jpg". Empty = illustration shown.
   ===================================================================== */
const PHOTOS = { patient: "", provider: "" };   // patient hero / doctor + organization hero

function Photo({ slot, alt = "", fallback = null }) {
  const [bad, setBad] = useState(false);
  const src = PHOTOS[slot];
  if (!src || bad) return fallback;
  return <img className="art-photo" src={src} alt={alt} loading="lazy" onError={() => setBad(true)} />;
}

const LP_ICONS = {
  search: <path d="M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-4.3-4.3" />,
  compare: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M8 3v4M16 3v4M3 10h18M9 15l2 2 4-4" /></>,
  shield: <path d="M12 3l8 3v6c0 4.5-3.2 7.8-8 9-4.8-1.2-8-4.5-8-9V6zM9 12l2 2 4-4" />,
  lock: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 018 0v3" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 8h.01M11 12h1v4h1" /></>,
  star: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />,
  check: <><circle cx="12" cy="12" r="9" /><path d="M8 12l3 3 5-6" /></>,
  bars: <path d="M5 20V12M12 20V5M19 20v-6" />,
};
const LpIcon = ({ n, size = 22 }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{LP_ICONS[n]}</svg>;

function PatientScene() {
  const stars = (x, y, n) => Array.from({ length: 5 }, (_, i) => <use key={i} href="#artStar" x={x + i * 13} y={y} fill={i < n ? "#f2b84b" : "var(--line)"} />);
  return <svg className="art-scene" viewBox="0 0 520 420" role="img" aria-label="Illustration of a patient comparing hospitals on a phone">
    <defs>
      <linearGradient id="artBgP" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="var(--brand)" stopOpacity=".20" /><stop offset="1" stopColor="#7fd1a8" stopOpacity=".16" /></linearGradient>
      <clipPath id="artClipP"><rect width="520" height="420" rx="22" /></clipPath>
      <path id="artStar" d="M6 0l1.9 4 4.1.6-3 2.9.7 4.2L6 9.7 2.3 11.7l.7-4.2-3-2.9 4.1-.6z" />
    </defs>
    <g clipPath="url(#artClipP)">
      <rect width="520" height="420" fill="url(#artBgP)" />
      <circle cx="120" cy="92" r="64" fill="var(--brand)" opacity=".09" />
      <rect x="0" y="362" width="520" height="58" fill="var(--surface-2)" opacity=".9" />
      <rect x="276" y="48" width="188" height="318" rx="30" fill="var(--surface)" stroke="var(--line)" strokeWidth="3" />
      <rect x="350" y="58" width="40" height="7" rx="3.5" fill="var(--line)" />
      <rect x="294" y="84" width="152" height="30" rx="15" fill="var(--surface-2)" stroke="var(--line)" />
      <circle cx="312" cy="99" r="6" fill="none" stroke="var(--muted)" strokeWidth="2" /><path d="M317 104l5 5" stroke="var(--muted)" strokeWidth="2" strokeLinecap="round" />
      <rect x="330" y="96" width="70" height="6" rx="3" fill="var(--line)" />
      {[0, 1, 2].map(i => <g key={i}>
        <rect x="294" y={128 + i * 74} width="152" height="64" rx="14" fill="var(--surface-2)" stroke="var(--line)" />
        <rect x="304" y={140 + i * 74} width="38" height="38" rx="10" fill="var(--brand)" opacity={0.35 + i * 0.15} />
        <path d={`M323 ${150 + i * 74}v18M314 ${159 + i * 74}h18`} stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
        <rect x="352" y={144 + i * 74} width="84" height="7" rx="3.5" fill="var(--line)" />
        <rect x="352" y={157 + i * 74} width="56" height="6" rx="3" fill="var(--line)" opacity=".7" />
        {stars(352, 168 + i * 74, [5, 4, 4][i])}
      </g>)}
      <ellipse cx="150" cy="366" rx="94" ry="9" fill="#000" opacity=".14" />
      <path d="M62 366C62 292 104 252 150 252s88 40 88 114z" fill="var(--brand)" />
      <path d="M212 288q36 6 62 14" stroke="#c98a63" strokeWidth="20" strokeLinecap="round" fill="none" />
      <rect x="138" y="222" width="24" height="34" rx="10" fill="#b9774f" />
      <circle cx="150" cy="190" r="38" fill="#c98a63" />
      <path d="M110 190c-6-44 36-62 64-52 24 8 34 30 28 52-6-18-22-30-46-30-20 0-38 8-46 30z" fill="#241a22" />
      <circle cx="116" cy="172" r="14" fill="#241a22" /><circle cx="184" cy="168" r="15" fill="#241a22" /><circle cx="150" cy="148" r="18" fill="#241a22" />
      <circle cx="138" cy="194" r="3" fill="#241a22" /><circle cx="162" cy="194" r="3" fill="#241a22" />
      <path d="M139 207q11 8 22 0" stroke="#7a3f2c" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path transform="translate(70 70)" d="M16 27C6 20 2 15 2 10a7 7 0 0114-3 7 7 0 0114 3c0 5-4 10-14 17z" fill="#e56b7f" />
      <g transform="translate(222 40)"><path d="M14 36C4 24 0 18 0 12a14 14 0 0128 0c0 6-4 12-14 24z" fill="var(--brand)" /><circle cx="14" cy="12" r="5" fill="#fff" /></g>
    </g>
  </svg>;
}

function ProviderScene() {
  return <svg className="art-scene" viewBox="0 0 520 420" role="img" aria-label="Illustration of a dashboard turning negative reviews into positive ones">
    <defs>
      <linearGradient id="artBgD" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#6fa8e8" stopOpacity=".20" /><stop offset="1" stopColor="var(--brand)" stopOpacity=".14" /></linearGradient>
      <linearGradient id="artTrend" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="var(--crit)" /><stop offset=".5" stopColor="var(--brand)" /><stop offset="1" stopColor="var(--ok)" /></linearGradient>
      <clipPath id="artClipD"><rect width="520" height="420" rx="22" /></clipPath>
    </defs>
    <g clipPath="url(#artClipD)">
      <rect width="520" height="420" fill="url(#artBgD)" />
      <rect x="0" y="362" width="520" height="58" fill="var(--surface-2)" opacity=".9" />
      <rect x="236" y="320" width="48" height="22" fill="var(--line)" />
      <rect x="190" y="338" width="140" height="10" rx="5" fill="var(--line)" />
      <rect x="50" y="58" width="420" height="262" rx="16" fill="var(--surface)" stroke="var(--line)" strokeWidth="3" />
      <path d="M50 88V74a16 16 0 0116-16h388a16 16 0 0116 16v14z" fill="var(--surface-2)" />
      <circle cx="72" cy="73" r="4" fill="var(--crit)" /><circle cx="88" cy="73" r="4" fill="#f2b84b" /><circle cx="104" cy="73" r="4" fill="var(--ok)" />
      <rect x="68" y="102" width="236" height="150" rx="12" fill="var(--surface-2)" stroke="var(--line)" />
      <rect x="84" y="114" width="72" height="6" rx="3" fill="var(--line)" />
      <path d="M84 148H288M84 184H288M84 220H288" stroke="var(--line)" opacity=".6" />
      <path d="M84 228C130 224 150 200 184 188S250 142 288 126V240H84z" fill="url(#artTrend)" opacity=".16" />
      <path d="M84 228C130 224 150 200 184 188S250 142 288 126" fill="none" stroke="url(#artTrend)" strokeWidth="4" strokeLinecap="round" />
      <circle cx="84" cy="228" r="11" fill="var(--crit)" /><rect x="78" y="226.5" width="12" height="3" rx="1.5" fill="#fff" />
      <circle cx="288" cy="126" r="11" fill="var(--ok)" /><rect x="282" y="124.5" width="12" height="3" rx="1.5" fill="#fff" /><rect x="286.5" y="120" width="3" height="12" rx="1.5" fill="#fff" />
      <rect x="318" y="102" width="136" height="100" rx="12" fill="var(--surface-2)" stroke="var(--line)" />
      <g transform="rotate(-90 358 152)" fill="none" strokeWidth="12">
        <circle cx="358" cy="152" r="28" stroke="var(--line)" />
        <circle cx="358" cy="152" r="28" stroke="var(--ok)" strokeDasharray="95 81" />
        <circle cx="358" cy="152" r="28" stroke="var(--brand)" strokeDasharray="50 126" strokeDashoffset="-95" />
        <circle cx="358" cy="152" r="28" stroke="var(--crit)" strokeDasharray="31 145" strokeDashoffset="-145" />
      </g>
      <rect x="398" y="132" width="42" height="6" rx="3" fill="var(--line)" /><rect x="398" y="152" width="34" height="6" rx="3" fill="var(--line)" /><rect x="398" y="172" width="26" height="6" rx="3" fill="var(--line)" />
      <rect x="318" y="212" width="136" height="94" rx="12" fill="var(--surface-2)" stroke="var(--line)" />
      {[80, 62, 46, 30].map((w, i) => <g key={i}><rect x="334" y={226 + i * 18} width="104" height="8" rx="4" fill="var(--line)" /><rect x="334" y={226 + i * 18} width={w} height="8" rx="4" fill="var(--brand)" opacity={0.9 - i * 0.14} /></g>)}
      {[68, 154, 240].map((x, i) => <g key={x}><rect x={x} y="262" width="70" height="44" rx="10" fill="var(--surface-2)" stroke="var(--line)" /><circle cx={x + 16} cy="278" r="5" fill={["var(--ok)", "var(--brand)", "var(--crit)"][i]} /><rect x={x + 28} y="275" width="30" height="6" rx="3" fill="var(--line)" /><rect x={x + 12} y="292" width="44" height="5" rx="2.5" fill="var(--line)" opacity=".7" /></g>)}
      <g transform="translate(436 26)"><circle cx="22" cy="22" r="22" fill="var(--brand)" /><path d="M22 11l9 3.5v6.5c0 5.5-3.8 9.6-9 11-5.2-1.4-9-5.5-9-11v-6.5z" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinejoin="round" /><path d="M18 22l3 3 6-6" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></g>
    </g>
  </svg>;
}

function HeroArt({ variant = "patient" }) {
  const provider = variant === "provider";
  return <div className="art-stage">
    <Photo slot={provider ? "provider" : "patient"} fallback={provider ? <ProviderScene /> : <PatientScene />} />
    <div className="art-card a">
      <span className="ic"><LpIcon n={provider ? "bars" : "star"} size={18} /></span>
      {provider
        ? <span><b>Feedback themes</b><span className="art-bars"><i style={{ width: "100%" }} /><i style={{ width: "70%" }} /><i style={{ width: "45%" }} /></span></span>
        : <span><b>Compare providers</b><small>Ratings from real patients</small></span>}
    </div>
    <div className="art-card b">
      <span className="ic"><LpIcon n="check" size={18} /></span>
      <span><b>{provider ? "Action plan ready" : "Request sent"}</b><small>{provider ? "Review and approve" : "Track its status here"}</small></span>
    </div>
  </div>;
}

function BuildingArt({ seed = "", size = 44 }) {
  let h = 0; for (const ch of String(seed)) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return <span className="art-tile" style={{ width: size, height: size, "--h": h }} aria-hidden="true">
    <svg viewBox="0 0 24 24" width={size * 0.55} height={size * 0.55} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 21V7l8-4 8 4v14M2 21h20M12 9v6M9 12h6M9 21v-3h6v3" /></svg>
  </span>;
}

function EmptyArt({ kind = "search", title, text }) {
  return <div className="art-empty">
    <svg viewBox="0 0 120 90" width="120" height="90" aria-hidden="true">
      <rect x="14" y="12" width="92" height="66" rx="10" fill="var(--surface-2)" stroke="var(--line)" strokeWidth="2" />
      {kind === "calendar"
        ? <><rect x="14" y="12" width="92" height="18" rx="10" fill="var(--brand)" opacity=".35" /><path d="M32 46h12M54 46h12M76 46h12M32 60h12M54 60h12" stroke="var(--line)" strokeWidth="5" strokeLinecap="round" /><circle cx="88" cy="62" r="11" fill="var(--brand)" /><path d="M83 62l4 4 7-8" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></>
        : <><path d="M28 34h40M28 48h28" stroke="var(--line)" strokeWidth="5" strokeLinecap="round" /><circle cx="80" cy="54" r="15" fill="var(--surface)" stroke="var(--brand)" strokeWidth="4" /><path d="M91 65l11 11" stroke="var(--brand)" strokeWidth="5" strokeLinecap="round" /></>}
    </svg>
    {title && <b>{title}</b>}
    {text && <p className="small muted" style={{ margin: 0, maxWidth: 340 }}>{text}</p>}
  </div>;
}

function HomeExtras({ explore }) {
  const steps = [
    ["search", "Describe what you need", "Tell AegisCare how you feel in plain words. It suggests the type of care to look for, as a starting point and never a diagnosis."],
    ["compare", "Compare real feedback", "See ratings and what other patients say about hospitals and doctors, so you choose with more than a star count."],
    ["calendar", "Request your appointment", "Send a request with context and keep every request and its status together in your account."],
  ];
  const trust = [
    ["shield", "Secure sign-in", "Continue with Google. AegisCare never sees your password."],
    ["lock", "Your data stays yours", "Searches and appointment requests are kept in your own account."],
    ["info", "Guidance, not diagnosis", "AegisCare does not replace a doctor and is not for emergencies."],
  ];
  const Bullets = ({ items }) => <ul className="lp-list">{items.map(x => <li key={x}><LpIcon n="check" size={18} /><span>{x}</span></li>)}</ul>;
  return <div className="lp">
    <section>
      <p className="lp-eyebrow">HOW IT WORKS</p>
      <h2>From “something feels wrong” to the right appointment</h2>
      <p className="lp-sub">Three simple steps, built around what patients actually experience.</p>
      <div className="lp-steps">{steps.map(([ic, h, b], i) => <div className="lp-card" key={h}>
        <span className="lp-ico"><LpIcon n={ic} /></span><span className="lp-num">STEP {i + 1}</span><h3>{h}</h3><p>{b}</p></div>)}</div>
    </section>
    <section className="lp-split">
      <div><p className="lp-eyebrow">FOR PATIENTS</p><h2 style={{ textAlign: "left" }}>Choose care with confidence</h2>
        <p className="lp-sub" style={{ textAlign: "left", margin: "0 0 18px" }}>Hospital and doctor feedback in one place, so you can compare before you book.</p>
        <Bullets items={["Care type suggestions from your own words", "Ratings and review themes side by side", "Appointment requests saved to your account"]} />
        <button className="hero-explore" style={{ marginTop: 22 }} onClick={explore}>Get started <span aria-hidden="true">↗</span></button></div>
      <HeroArt variant="patient" />
    </section>
    <section className="lp-split rev">
      <div><p className="lp-eyebrow">FOR DOCTORS AND HOSPITALS</p><h2 style={{ textAlign: "left" }}>Turn patient feedback into action</h2>
        <p className="lp-sub" style={{ textAlign: "left", margin: "0 0 18px" }}>AI reads every review, finds the root cause and drafts an action plan your team can approve.</p>
        <Bullets items={["Reviews triaged by sentiment, severity and theme", "Root-cause analysis with supporting evidence", "Action plans reviewed by your team before anything is sent"]} />
      </div>
      <HeroArt variant="provider" />
    </section>
    <section>
      <p className="lp-eyebrow">BUILT ON TRUST</p><h2>Designed to be careful with health information</h2>
      <div className="lp-steps" style={{ marginTop: 28 }}>{trust.map(([ic, h, b]) => <div className="lp-card" key={h}>
        <span className="lp-ico"><LpIcon n={ic} /></span><h3>{h}</h3><p>{b}</p></div>)}</div>
    </section>
    <p className="lp-foot">AegisCare AI provides general information and public review insights. It is not medical advice. In an emergency, contact local emergency services.</p>
  </div>;
}

/* =====================================================================
   BEFORE YOUR APPOINTMENT: general wellness prep tips based on what the
   patient searched for. Guidance only, never a diagnosis.
   ===================================================================== */
const PG = (icon, title, match, intro, todo, bring, ask, urgent) => ({ icon, title, match, intro, todo, bring, ask, urgent });
const PREP_GUIDE = {
  cancer: PG("ribbon", "Cancer care", /cancer|oncolog|tumou?r|chemo|radiation|lymphoma|leuk(a)?emia|carcinoma|biops|mammogra|lump/,
    "Being prepared makes cancer care easier to navigate. These general steps can help while you wait for your appointment. They don't replace your oncologist's advice.",
    ["Book the earliest slot you can, and don't wait for symptoms to settle on their own", "Keep a simple symptom diary: what you notice, when it started and whether it is changing", "Eat small, regular, balanced meals and drink plenty of fluids. Note any weight loss or poor appetite for your doctor", "Avoid tobacco and limit alcohol. Ask your doctor for help if quitting feels hard", "Stay gently active with short walks and protect your sleep", "Don't start new supplements, herbal remedies or special diets without checking with your doctor", "It is normal to feel anxious. Talk to someone you trust, or ask about counselling and support groups"],
    ["Earlier scans, biopsy or pathology reports and blood tests", "A list of all medicines and supplements, with doses", "ID and insurance or payment documents", "A family member or friend to support you and help remember what is said"],
    ["What do my results mean, and which tests do I need next?", "What are my treatment options, and what side effects should I expect?", "Would a second opinion help, and what will the care cost?"],
    ["Fever with chills, especially if you are already on treatment", "Heavy bleeding, severe pain or trouble breathing", "Confusion, or being unable to keep fluids down"]),
  heart: PG("heart", "Heart health", /\bheart\b|cardi|chest pain|blood pressure|hypertens|palpitat|cholesterol|angina/,
    "Small daily habits protect your heart while you wait to be seen. This is general guidance and does not replace your cardiologist's advice.",
    ["If you have a monitor, check and note your blood pressure and pulse at the same time each day", "Cut back on salt, fried and processed food", "Walk gently if you feel well, and stop and rest if you get chest discomfort or breathlessness", "Avoid smoking and limit alcohol", "Take prescribed medicines on time and don't stop them on your own", "Note when symptoms happen: at rest, on exertion or after meals"],
    ["Earlier ECG, echo and blood test reports", "A list of your medicines with doses", "Your blood pressure log", "Family history of heart disease, if any"],
    ["Which tests (ECG, echo, blood tests) do I need?", "Which activities are safe for me right now?", "Which medicines do I need, and for how long?"],
    ["Chest pain or pressure, especially with sweating, nausea or pain spreading to the arm or jaw", "Sudden breathlessness or fainting", "Sudden weakness, a drooping face or trouble speaking"]),
  diabetes: PG("drop", "Diabetes and hormones", /diabet|sugar|thyroid|endocrin|insulin|hba1c|obesity/,
    "Steady habits make a visit more useful. This is general guidance and does not replace your doctor's plan.",
    ["Check blood sugar as advised and write down the readings", "Choose whole grains, vegetables and lean protein, and limit sweets and sugary drinks", "Walk for 20 to 30 minutes after meals if you can", "Stay hydrated and keep a regular sleep routine", "Take medicines and insulin exactly as prescribed", "Check your feet daily for cuts or sores"],
    ["Your blood sugar log and any HbA1c reports", "A list of medicines and insulin doses", "Recent blood tests, and eye or kidney reports if you have them"],
    ["What blood sugar range should I aim for?", "Do my medicines or diet need to change?", "Which regular checks do I need (HbA1c, eyes, kidneys, feet)?"],
    ["Very high or very low sugar with confusion, shakiness or sweating", "Persistent vomiting or being unable to drink", "Fast breathing or fruity-smelling breath"]),
  ortho: PG("bone", "Bones and joints", /bone|joint|knee|\bhip\b|spine|back pain|orthop|fractur|arthrit|shoulder|neck pain|ligament|sprain/,
    "A few simple habits can ease pain and protect the area until you are seen. This does not replace an orthopaedic assessment.",
    ["Rest the painful area, but keep gently moving and avoid sitting for long stretches", "Use a cold pack on fresh injuries and warmth on stiff muscles, 15 to 20 minutes at a time", "Avoid heavy lifting and movements that sharpen the pain", "Wear supportive footwear and aim for a healthy weight to ease the load on joints", "Note what makes the pain better or worse", "Don't keep taking strong painkillers without advice"],
    ["X-ray or MRI reports and the images if you have them", "A list of medicines", "Notes on when the pain happens and what you tried"],
    ["Do I need imaging or physiotherapy?", "Which movements should I avoid for now?", "What treatment options are there besides surgery?"],
    ["Pain after a fall with a visible deformity, or you can't put weight on the limb", "Numbness, weakness, or loss of bladder or bowel control", "A hot, red, swollen joint with fever"]),
  neuro: PG("brain", "Brain and nerves", /neuro|headache|migraine|seizure|epilep|stroke|dizz|numb|memory|parkinson|tremor/,
    "Good notes help a neurologist a lot. This is general guidance and does not replace a medical assessment.",
    ["Keep a symptom diary with time, triggers and how long each episode lasts", "Keep regular sleep and meal times and drink enough water", "Limit screens, caffeine and alcohol if they seem to trigger symptoms", "Note medicines you have taken and how well they worked", "Ask someone who saw an episode to describe it, or record a short video if it is safe to do so", "Avoid driving or climbing heights if you feel dizzy or have blacked out"],
    ["Earlier scans and reports", "A list of medicines", "Your symptom diary and any video of episodes"],
    ["What could be causing this, and which tests will help?", "How can I reduce my triggers?", "When should I come back, and when should I seek help sooner?"],
    ["A sudden, severe headache, or weakness or numbness on one side, a drooping face or trouble speaking", "A seizure lasting more than 5 minutes, or seizures that keep repeating", "Confusion, or a headache after a head injury"]),
  lung: PG("lung", "Lungs and breathing", /lung|asthma|breath|cough|pulmon|copd|tubercul|wheez|bronch/,
    "Protecting your airways now can make breathing easier. This is general guidance and does not replace your doctor's advice.",
    ["Avoid smoke, dust and strong fumes, and stay away from smokers", "Keep your inhaler handy and use it as prescribed", "Sip warm fluids and rest", "Practise slow, deep breathing a few times a day", "Note your cough pattern, phlegm colour and what triggers breathlessness", "Sleep with your head slightly raised if lying flat is uncomfortable"],
    ["Chest X-ray or breathing test reports", "Your inhalers and medicines", "Notes on your triggers"],
    ["Which tests do I need (X-ray, spirometry)?", "How should I use my inhaler and medicines?", "Which triggers should I avoid?"],
    ["Severe breathlessness or trouble speaking in full sentences", "Blue or grey lips or fingertips", "Coughing up blood, or chest pain when you breathe"]),
  gastro: PG("food", "Digestive health", /stomach|heartburn|gastro|digest|liver|acidity|ulcer|abdom|bowel|constipat|diarrh|vomit|hepat|gerd|colon/,
    "Gentle eating habits can calm your gut while you wait. This is general guidance and does not replace your doctor's advice.",
    ["Eat smaller, lighter meals and avoid very spicy, oily or late-night food", "Drink plenty of clean water, and use oral rehydration solution if you have loose motions", "Note which foods trigger discomfort", "Avoid alcohol and smoking", "Don't lie down right after eating", "Avoid frequent painkillers on an empty stomach"],
    ["Earlier endoscopy, ultrasound or blood reports", "A list of medicines", "Notes on your food and symptoms"],
    ["What could be causing this, and which tests do I need?", "Which foods should I avoid?", "How long should I try treatment before coming back?"],
    ["Vomiting blood, or black, tarry stools", "Severe or worsening abdominal pain", "Being unable to keep fluids down, or signs of dehydration"]),
  skin: PG("drop", "Skin and hair", /\bskin\b|derma|rash|acne|eczema|psoria|itch|\bhair\b|fungal/,
    "Gentle care and good photos help your dermatologist. This is general guidance and does not replace a medical assessment.",
    ["Avoid scratching, keep the skin clean and moisturised", "Use sunscreen and cover up in strong sun", "Hold off on new creams, steroids or home remedies until you've been seen", "Take a photo of the area now and then so your doctor can see changes", "Wear loose, breathable cotton clothes", "Note possible triggers: foods, products, plants or stress"],
    ["Photos showing how the area has changed", "The creams and products you have used", "A list of medicines"],
    ["What is this, and is it contagious?", "Which products should I avoid?", "How long until I should see an improvement?"],
    ["A rash with fever, or one that is spreading fast", "Swelling of the lips or face, or trouble breathing", "A mole that changes, bleeds or grows quickly (get seen soon)"]),
  eye: PG("eye", "Eye care", /\beyes?\b|vision|ophthal|cataract|glaucoma|retina|squint/,
    "Looking after your eyes now can prevent strain. This is general guidance and does not replace an eye examination.",
    ["Rest your eyes: every 20 minutes look at something 20 feet away for 20 seconds", "Don't rub your eyes, and wash hands before touching them", "Skip eye drops that weren't prescribed for you", "Wear sunglasses outdoors", "Note any changes in vision, pain or redness"],
    ["Your current glasses and prescription", "Earlier eye reports", "The names of any eye drops you use"],
    ["Has my vision changed, and why?", "Do I need glasses, drops or further tests?", "How often should I have my eyes checked?"],
    ["Sudden vision loss, or new flashes of light or floaters", "Severe eye pain, or a chemical splash in the eye", "Any injury to the eye"]),
  ent: PG("ear", "Ear, nose and throat", /\bears?\b|\bnose\b|\bthroat\b|\bent\b|sinus|tonsil|hearing|snoring/,
    "Gentle care helps while you wait. This is general guidance and does not replace an ENT examination.",
    ["Don't put cotton buds or objects in your ears", "Warm saltwater gargles or steam may soothe the throat and nose", "Keep ears dry and avoid loud noise", "Drink warm fluids and rest your voice", "Note hearing changes, ringing or any discharge", "Avoid dust and cold drinks if they make symptoms worse"],
    ["Earlier hearing tests or reports", "A list of medicines", "Notes on when symptoms started"],
    ["What is causing this, and do I need a hearing test or scan?", "What can I do at home to ease it?", "When should I come back?"],
    ["Sudden hearing loss", "Difficulty breathing or swallowing", "A nosebleed that doesn't stop after 15 minutes of firm pressure"]),
  dental: PG("tooth", "Dental care", /\bdent|tooth|teeth|\bgums?\b|cavity|molar|root canal/,
    "Gentle mouth care protects your teeth until the visit. This is general guidance and does not replace a dental examination.",
    ["Brush twice a day with fluoride toothpaste and floss gently", "Avoid very hot, cold or sugary food and drinks", "Rinse with warm salt water", "Chew on the other side if one side hurts", "Don't place medicines directly on the gum", "Note what sets the pain off and how long it lasts"],
    ["Earlier dental X-rays or treatment records", "A list of medicines", "Details of any allergies"],
    ["What is causing this, and what are my treatment options?", "How many visits will it take, and what will it cost?", "How can I prevent it coming back?"],
    ["Facial swelling, or fever with tooth pain", "Trouble swallowing or breathing", "Bleeding that doesn't stop"]),
  child: PG("user", "Child health", /child|pediatr|paediatr|\bbaby\b|infant|newborn|toddler|vaccin|\bkids?\b/,
    "A calm, prepared parent helps the doctor a lot. This is general guidance and does not replace your paediatrician's advice.",
    ["Offer fluids often and light foods", "Note fever readings with the times you took them", "Keep the vaccination card handy", "Let your child rest, and keep them home if unwell", "Don't give medicines without the doctor's or pharmacist's advice on the right dose", "Write down feeding, sleep and wet-nappy or toilet changes"],
    ["Vaccination card and growth or birth records", "A list of medicines given, with times", "Notes on fever, feeding and sleep"],
    ["What is causing this, and how long should it last?", "Which signs mean I should come back sooner?", "Is my child's vaccination schedule up to date?"],
    ["Any fever in a baby under 3 months", "Fast breathing, unusual drowsiness, or refusing to feed", "Signs of dehydration, such as no urine for 8 hours or no tears when crying"]),
  women: PG("leaf", "Women's health", /pregnan|gyn|obstet|period|menstru|pcos|pcod|menopaus|uter|ovar|fertil|antenatal/,
    "Tracking helps your doctor see the pattern. This is general guidance and does not replace a medical assessment.",
    ["Note your cycle dates and symptoms for the last few months", "Eat iron- and folate-rich foods and drink enough water", "If you are pregnant or trying, take only supplements that were prescribed or advised", "Avoid self-medicating with hormonal pills", "Keep gently active and sleep well", "Note pain, and any change in bleeding"],
    ["Cycle notes or a tracking app screenshot", "Earlier scans and reports", "A list of medicines and supplements"],
    ["What could be causing this, and which tests do I need?", "Are my treatment options safe if I am planning a pregnancy?", "What should I track before my next visit?"],
    ["Heavy bleeding, soaking a pad in an hour", "Severe pelvic pain, or pain with fainting", "In pregnancy: bleeding, leaking fluid or reduced baby movements"]),
  urology: PG("drop", "Kidney and urinary health", /kidney|urin|urolog|prostat|renal|stone|bladder|dialysis/,
    "Good habits protect your kidneys and bladder. This is general guidance and does not replace your doctor's advice.",
    ["Drink water through the day unless you've been told to limit fluids", "Cut back on salt", "Don't hold urine for long periods", "Avoid unprescribed painkillers such as NSAIDs", "Note urine colour, frequency and any burning", "Keep blood pressure and sugar in check if you have them"],
    ["Earlier urine, kidney or ultrasound reports", "A list of medicines", "Notes on your symptoms"],
    ["Which tests do I need (urine, blood, ultrasound)?", "Should I change how much I drink or what I eat?", "What treatment options do I have?"],
    ["Severe flank pain with fever or vomiting", "Being unable to pass urine", "Blood in the urine"]),
  mental: PG("chat", "Mental wellbeing", /anxiet|depress|mental|stress|psychi|panic|insomnia|counsel|mood/,
    "Looking after yourself is part of getting help. This is general guidance and does not replace support from a professional.",
    ["Keep regular sleep and wake times", "Get a short walk and some daylight each day", "Talk to someone you trust about how you feel", "Limit alcohol and caffeine", "Note your mood and sleep in a simple diary", "Be kind to yourself. Reaching out for help is a strong step"],
    ["Notes on your mood, sleep and what affects them", "A list of medicines", "A trusted person to come with you, if you'd like"],
    ["What could be behind how I feel, and what support is available?", "What can I do day to day to feel better?", "How soon should I check in again?"],
    ["Thoughts of harming yourself or ending your life: contact local emergency services or someone you trust right away", "Not being able to look after yourself", "Feeling unsafe"]),
  general: PG("steth", "Your visit", /$^/,
    "A little preparation helps you get more from your appointment. This is general guidance and does not replace your doctor's advice.",
    ["Write down your symptoms and when they started", "Drink water, rest and eat balanced meals", "Avoid self-medicating while you wait", "Note your allergies and the medicines you take", "Arrange transport and, if you can, someone to come with you"],
    ["ID and any insurance or payment documents", "Earlier reports and prescriptions", "A list of your medicines"],
    ["What could be causing this?", "Which tests do I need, if any?", "When should I follow up?"],
    ["Chest pain, or severe trouble breathing", "Fainting or confusion", "Bleeding that doesn't stop"]),
};
const PREP_ORDER = ["cancer", "heart", "diabetes", "ortho", "neuro", "lung", "gastro", "skin", "eye", "ent", "dental", "child", "women", "urology", "mental"];
const SEARCH_HIST_KEY = "aegiscare_search_history";

function prepTopicFor(text) {
  const s = String(text || "").toLowerCase();
  if (!s.trim()) return "general";
  for (const k of PREP_ORDER) if (PREP_GUIDE[k].match.test(s)) return k;
  return "general";
}
function readSearchHistory() {
  try { const a = JSON.parse(localStorage.getItem(SEARCH_HIST_KEY) || "[]"); return Array.isArray(a) ? a : []; } catch (_) { return []; }
}
function recordSearchTopic(query, extra = "") {
  const q = String(query || "").trim();
  if (!q) return;
  const topic = prepTopicFor(q + " " + extra);
  if (topic === "general") return;
  try {
    const next = [{ q: q.slice(0, 80), topic, at: Date.now() }, ...readSearchHistory().filter(h => !(h.topic === topic && h.q === q))].slice(0, 12);
    localStorage.setItem(SEARCH_HIST_KEY, JSON.stringify(next));
  } catch (_) { }
}
function bestPrepTopic(...texts) {
  for (const x of texts) { const k = prepTopicFor(x); if (k !== "general") return k; }
  const h = readSearchHistory()[0];
  return h ? h.topic : "general";
}

function PrepTips({ topic = "general" }) {
  const g = PREP_GUIDE[topic] || PREP_GUIDE.general;
  const key = "aegiscare_prep_" + topic;
  const read = () => { try { const a = JSON.parse(localStorage.getItem(key) || "[]"); return Array.isArray(a) ? a : []; } catch (_) { return []; } };
  const [done, setDone] = useState(read);
  useEffect(() => { setDone(read()); }, [key]);
  const toggle = (id) => setDone(cur => {
    const next = cur.includes(id) ? cur.filter(x => x !== id) : [...cur, id];
    try { localStorage.setItem(key, JSON.stringify(next)); } catch (_) { }
    return next;
  });
  const ids = [...g.todo.map((_, i) => "t" + i), ...g.bring.map((_, i) => "b" + i)];
  const count = ids.filter(id => done.includes(id)).length;
  const pct = ids.length ? Math.round(count / ids.length * 100) : 0;
  const C = 2 * Math.PI * 23;
  return <section className="panel prep" aria-label="Prepare for your appointment">
    <div className="prep-head">
      <span className="prep-ico" aria-hidden="true"><Gl n={g.icon} /></span>
      <div><p className="n">BEFORE YOUR APPOINTMENT</p><h2 className="ph2" style={{ margin: "4px 0 0" }}>{g.title}: looking after yourself in the meantime</h2></div>
      <div className="prep-ring" role="img" aria-label={`${count} of ${ids.length} steps done`}>
        <svg width="56" height="56" viewBox="0 0 56 56"><circle cx="28" cy="28" r="23" fill="none" stroke="var(--line)" strokeWidth="5" /><circle className="arc" cx="28" cy="28" r="23" fill="none" stroke="var(--brand)" strokeWidth="5" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct / 100)} /></svg>
        <b>{count}/{ids.length}</b>
      </div>
    </div>
    <p className="small muted" style={{ margin: "12px 0 0", lineHeight: 1.6 }}>{g.intro}</p>
    <div className="prep-bar"><i style={{ width: pct + "%" }} /></div>
    <div className="prep-cols">
      <div>
        <h3>Things to follow now</h3>
        <ul className="prep-list">{g.todo.map((x, i) => <li key={i} style={{ "--i": i }}><label><input type="checkbox" checked={done.includes("t" + i)} onChange={() => toggle("t" + i)} /><span>{x}</span></label></li>)}</ul>
      </div>
      <div style={{ display: "grid", gap: 22, alignContent: "start" }}>
        <div>
          <h3>Bring to your appointment</h3>
          <ul className="prep-list">{g.bring.map((x, i) => <li key={i} style={{ "--i": i }}><label><input type="checkbox" checked={done.includes("b" + i)} onChange={() => toggle("b" + i)} /><span>{x}</span></label></li>)}</ul>
        </div>
        <div>
          <h3>Questions to ask your doctor</h3>
          <ul className="prep-ask">{g.ask.map(x => <li key={x}>{x}</li>)}</ul>
        </div>
      </div>
    </div>
    <div className="prep-urgent" role="note">
      <b>Get urgent help if you notice</b>
      <ul>{g.urgent.map(x => <li key={x}>{x}</li>)}</ul>
      <p className="small" style={{ margin: "8px 0 0" }}>In an emergency, contact local emergency services right away instead of waiting for your appointment.</p>
    </div>
    <p className="small muted" style={{ margin: "14px 0 0" }}>General wellness guidance only. It is not a diagnosis or medical advice and does not replace your doctor. Always follow the instructions your doctor gives you.</p>
  </section>;
}

function PrepFromHistory() {
  const hist = readSearchHistory();
  const topics = [];
  hist.forEach(h => { if (PREP_GUIDE[h.topic] && !topics.find(x => x.topic === h.topic)) topics.push(h); });
  const [sel, setSel] = useState(topics[0] ? topics[0].topic : "");
  if (!topics.length) return <section className="panel"><p className="n">BEFORE YOUR APPOINTMENT</p><h2 className="ph2">Health prep from your searches</h2>
    <EmptyArt kind="search" title="Nothing to prepare for yet" text="Search for care and AegisCare will suggest what to follow and what to bring, based on what you looked up." /></section>;
  return <>
    <section className="panel"><p className="n">BASED ON YOUR SEARCHES</p><h2 className="ph2">Health prep for your recent topics</h2>
      <div className="prep-chips">{topics.map(h => <button key={h.topic} type="button" className={"btn" + (sel === h.topic ? " pri" : "")} onClick={() => setSel(h.topic)}>
        <span><Gl n={PREP_GUIDE[h.topic].icon} /> {PREP_GUIDE[h.topic].title}</span><small>“{h.q}”</small></button>)}</div></section>
    {sel && <PrepTips topic={sel} />}
  </>;
}

/* Animated KPI value: counts up for numbers (including decimals), leaves text alone. */
function KpiVal({ v }) {
  if (typeof v === "number") return <CountUp value={v} />;
  const n = Number(v);
  if (typeof v === "string" && v.trim() !== "" && Number.isFinite(n)) return <CountUp value={n} decimals={(v.split(".")[1] || "").length} />;
  return <>{v}</>;
}

/* Latest patient feedback ticker for doctor / organization dashboards (cycles through real reviews). */
function LiveFeed({ reviews = [], onOpen }) {
  const items = useMemo(() => reviews.filter(r => r && (r.text || r.review)).slice(0, 8), [reviews]);
  const [i, setI] = useState(0);
  useEffect(() => {
    if (items.length < 2) return undefined;
    const timer = setInterval(() => setI(n => (n + 1) % items.length), 5000);
    return () => clearInterval(timer);
  }, [items.length]);
  if (!items.length) return null;
  const k = i % items.length, r = items[k];
  const neg = r.sentiment === "Negative";
  return <div className={"pfx-live" + (onOpen ? " is-link" : "")} role={onOpen ? "link" : "status"} aria-live="off" tabIndex={onOpen ? 0 : undefined}
    aria-label={onOpen ? "Latest patient feedback. Open all reviews" : undefined}
    onClick={onOpen} onKeyDown={onOpen ? (e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(); } }) : undefined}>
    <span className="live-tag"><i />LATEST FEEDBACK</span>
    <div className="live-body" key={String(r.id) + "-" + k}>
      <span className="chip" style={neg ? { color: "var(--crit)", borderColor: "var(--crit)" } : { color: "var(--ok)", borderColor: "var(--ok)" }}>{r.sentiment || "Review"}</span>
      {r.category && <b>{r.category}</b>}
      <span className="muted live-who">{[r.doctor, r.clinic].filter(Boolean).join(" · ")}</span>
      <span className="live-text">“{r.text || r.review}”</span>
    </div>
    {items.length > 1 && <span className="live-count">{k + 1}/{items.length}</span>}
    {onOpen && <span className="live-open" aria-hidden="true">View all reviews →</span>}
    {items.length > 1 && <span className="live-bar" key={"bar-" + k} />}
  </div>;
}

/* Step tracker (appointment status, patient journey). idx = furthest step reached. */
function Track({ labels, idx }) {
  return <div className="trk" role="img" aria-label={"Progress: " + labels[Math.min(idx, labels.length - 1)]}>
    {labels.map((l, i) => <div key={l} className={"trk-s" + (i <= idx ? " on" : "") + (i < idx ? " fill" : "") + (i === idx ? " cur" : "")}>
      <span className="trk-dot" /><span className="trk-l">{l}</span></div>)}
  </div>;
}
function ApptTrack({ status }) {
  const s = String(status || "requested").toLowerCase();
  if (/cancel|declin|reject/.test(s)) return null;
  const idx = /complet|done|visited/.test(s) ? 2 : /confirm|approv|accept|schedul/.test(s) ? 1 : 0;
  return <Track labels={["Requested", "Confirmed", "Visit done"]} idx={idx} />;
}

/* Shown while a care search is running: staged progress + skeleton cards. */
function SearchProgress() {
  const steps = ["Understanding your concern", "Matching the right type of care", "Searching hospital records", "Comparing patient feedback"];
  const [k, setK] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setK(n => Math.min(n + 1, steps.length - 1)), 1500);
    return () => clearInterval(timer);
  }, []);
  return <div className="sp" role="status" aria-live="polite">
    <ul className="sp-steps">{steps.map((s, i) => <li key={s} className={i < k ? "done" : i === k ? "now" : ""}>
      <span className="sp-dot">{i < k ? "✓" : ""}</span>{s}{i === k && <em className="sp-dots" aria-hidden="true"><i /><i /><i /></em>}</li>)}</ul>
    {[0, 1].map(i => <div key={i} className="sp-skel"><span className="sk-tile" /><span className="sk-lines"><i /><i /></span></div>)}
  </div>;
}

function PatientHero({ name = "", searchCount = 0, appointmentCount = 0, onFind, onAppointments, onTry, eyebrow = "YOUR CARE SPACE", subtitle, art = "patient", stats, actions, search }) {
  const hour = new Date().getHours();
  const greet = hour < 5 ? "Hello" : hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : hour < 22 ? "Good evening" : "Hello";
  const parts = String(name || "").trim().split(/\s+/);
  const first = /^(dr|prof)\.?$/i.test(parts[0] || "") && parts[1] ? parts[0] + " " + parts[1] : parts[0];
  const acts = actions || [
    { label: "Find care", pri: true, onClick: onFind },
    { label: "My appointments", onClick: onAppointments },
    { label: "Read patient reviews ↗", onClick: onTry },
  ];
  const chips = stats || [{ label: "care searches", value: searchCount }, { label: "appointment requests", value: appointmentCount }];
  const heading = <h2>{greet}{first ? <>, <span className="pfx-grad-text">{first}</span></> : null}</h2>;
  if (search) {
    // Search-first layout: one question, one button. Everything else sits below the fold of the hero.
    return <>
      <section className="pfx-hero pfx-hero-search" aria-label="Find care">
        <div className="pfx-hero-copy">
          <span className="n">{eyebrow}</span>
          {heading}
          <form className="pfx-searchbar" role="search" onSubmit={search.onSubmit}>
            <label htmlFor="pfx-hero-q" className="sr-only">Describe how you feel</label>
            <input id="pfx-hero-q" className="pfx-search-input" value={search.value} onChange={e => search.onChange(e.target.value)} placeholder="Describe how you feel…" autoComplete="off" required />
            <button type="submit" className="btn pri" disabled={search.busy}>{search.busy ? "Finding…" : "Find care"}</button>
          </form>
          <p className="small muted" style={{ marginTop: 10 }}>This is not a diagnosis. For severe or sudden symptoms, seek urgent medical help.</p>
        </div>
        <div className="pfx-hero-art"><HeroArt variant={art} /></div>
      </section>
      <div className="pfx-below">
        <div className="pfx-hero-stats">
          {chips.map(c => <span key={c.label} className="pfx-stat"><b><CountUp value={c.value} /></b> {c.label}</span>)}
        </div>
        <div className="pfx-hero-actions" style={{ margin: 0 }}>
          {acts.filter(a => !a.pri).map(a => <button key={a.label} type="button" className="btn" onClick={a.onClick}>{a.label}</button>)}
        </div>
        <div className="pfx-journey"><Track labels={["Describe your concern", "Compare hospitals", "Request an appointment", "Visit"]} idx={appointmentCount > 0 ? 2 : searchCount > 0 ? 1 : 0} /></div>
      </div>
    </>;
  }
  return <section className="pfx-hero" aria-label="Welcome">
    <div className="pfx-hero-copy">
      <span className="n">{eyebrow}</span>
      {heading}
      <p className="muted pfx-lead">{subtitle || "Describe what you need, compare feedback from other patients, and keep your appointment requests in one place."}</p>
      <div className="pfx-hero-actions">
        {acts.map(a => <button key={a.label} type="button" className={"btn" + (a.pri ? " pri" : "")} onClick={a.onClick}>{a.label}</button>)}
      </div>
      <div className="pfx-hero-stats">
        {chips.map(c => <span key={c.label} className="pfx-stat"><b><CountUp value={c.value} /></b> {c.label}</span>)}
      </div>
    </div>
    <div className="pfx-hero-art"><HeroArt variant={art} /></div>
  </section>;
}

/* ---- Provider home: what needs a decision today, before any trends ---- */
function AttentionToday({ reviews = [], name = "", open, go }) {
  const hour = new Date().getHours();
  const greet = hour < 5 ? "Hello" : hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : hour < 22 ? "Good evening" : "Hello";
  const parts = String(name || "").trim().split(/\s+/);
  const first = /^(dr|prof)\.?$/i.test(parts[0] || "") && parts[1] ? parts[0] + " " + parts[1] : parts[0];
  const openHigh = reviews.filter(r => r.status === "pending" && r.severity >= 4).sort((x, y) => y.severity - x.severity);
  const pending = reviews.filter(r => r.status === "pending").length;
  return <section className="att" aria-label="Needs attention today">
    <div className="att-head"><h2>Needs attention today</h2><span className="muted small">{greet}{first ? ", " + first : ""}</span></div>
    <div className="att-grid">
      <div className="panel" style={{ marginTop: 0 }}>
        <h3 style={{ marginTop: 0 }}>High-severity reviews still open <small className="muted">· {openHigh.length}</small></h3>
        {openHigh.length ? openHigh.slice(0, 5).map(r => <button key={r.id} type="button" className="att-row" onClick={() => open && open(r)}>
          <Sev v={r.severity} />
          <span className="att-main"><b>{r.category}</b><span>{r.clinic}{r.doctor && r.doctor !== "Unknown Doctor" ? " · " + r.doctor : ""}</span></span>
          <span className="small muted">{r.date}</span>
        </button>) : <p className="muted" style={{ margin: 0 }}>Nothing urgent. No open reviews at severity 4 or above.</p>}
        {openHigh.length > 5 && <button type="button" className="btn" style={{ marginTop: 10 }} onClick={() => go("reviews")}>See all {openHigh.length}</button>}
      </div>
      <div className="panel" style={{ marginTop: 0 }}>
        <h3 style={{ marginTop: 0 }}>Waiting for your approval</h3>
        <div className="att-big"><CountUp value={pending} /></div>
        <p className="small muted" style={{ margin: "0 0 12px" }}>{pending ? "Suggested actions that need a decision before they go out." : "You are all caught up."}</p>
        {pending > 0 && <button type="button" className="btn pri" onClick={() => go("approval")}>Review approvals</button>}
      </div>
    </div>
  </section>;
}

const EDITORIAL_CSS = `
/* =====================================================================
   EDITORIAL THEME: paper, ink and wine.
   Heavy condensed display type (Anton), italic serif accents (Cormorant
   Garamond), clean sans body (IBM Plex Sans), thin rules, square buttons
   in letter-spaced capitals, and a deep-wine frame around the page.
   Loaded after every other stylesheet so it sets the final look.
   ===================================================================== */
:root {
  --display: "Anton", "Oswald", Impact, "Arial Narrow", sans-serif;
  --accent-serif: "Cormorant Garamond", "Cormorant", Georgia, serif;
  --sans: "IBM Plex Sans", system-ui, -apple-system, "Segoe UI", sans-serif;
  --radius: 2px;
}
body { font-family: var(--sans) !important; letter-spacing: .005em; }
::selection { background: var(--brand); color: var(--on-brand); }

/* Paper grain: a faint noise texture over the page background */
.app { position: relative; isolation: isolate; }
.app::before {
  content: ""; position: fixed; inset: 0; z-index: -1; pointer-events: none; opacity: .5;
  background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.3  0 0 0 0 0.22  0 0 0 0 0.18  0 0 0 .07 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>");
}
:root[data-theme="dark"] .app::before { opacity: .25; }

/* Deep-wine frame around the whole page */
.app::after {
  content: ""; position: fixed; inset: 0; z-index: 100002; pointer-events: none;
  border: 8px solid var(--frame);
}
@media (max-width: 720px) { .app::after { border-width: 4px; } }

/* Scroll progress: a thin vertical wine rule on the left */
.pfx-scroll {
  left: 22px !important; top: 0 !important; width: 2px !important; height: 100vh !important;
  transform-origin: top !important; transform: scaleY(var(--p, 0)) !important;
  background: var(--brand) !important; opacity: .85;
}
@media (max-width: 900px) {
  .pfx-scroll { left: 0 !important; width: 100% !important; height: 3px !important; transform-origin: left !important; transform: scaleX(var(--p, 0)) !important; }
}
.pfx-aurora { opacity: .55; }
:root[data-theme="light"] .pfx-aurora { display: none; }

/* ---------------- Typography ---------------- */
h1, .phead h1, .att-head h2 {
  font-family: var(--display) !important; font-weight: 400 !important; text-transform: uppercase;
  letter-spacing: .005em !important; line-height: .95 !important; color: var(--text) !important;
}
.phead h1 { font-size: clamp(2.6rem, 5.4vw, 4.6rem) !important; margin: 0 0 10px !important; }
.phead p {
  font-family: var(--accent-serif) !important; font-style: italic; font-size: clamp(1.1rem, 1.6vw, 1.35rem) !important;
  line-height: 1.4 !important; color: var(--muted) !important; max-width: 760px;
}
.phead { border-bottom: 1px solid var(--line); padding-bottom: 18px !important; margin-bottom: 26px !important; }
h2.ph2, .ph2 {
  font-family: var(--display) !important; font-weight: 400 !important; text-transform: uppercase;
  letter-spacing: .01em !important; font-size: clamp(1.35rem, 2.2vw, 1.75rem) !important; line-height: 1.05 !important;
}
h3 { letter-spacing: .005em; }
.n, .kpi .l, .lp-eyebrow, .sn-h, .hero-eyebrow, th {
  font-family: var(--sans) !important; text-transform: uppercase; letter-spacing: .2em !important;
  font-size: 11px !important; font-weight: 700 !important;
}
.n, .lp-eyebrow { color: var(--brand) !important; }
.kpi .v, .att-big, .pk-ring span b, .three h3, .pfx-stat b {
  font-family: var(--display) !important; font-weight: 400 !important; letter-spacing: .01em !important;
}
.kpi .v:not([style*="font-size"]), .att-big { font-size: clamp(2.2rem, 3.6vw, 3rem) !important; line-height: 1 !important; }
/* KPI tiles that hold words (e.g. a city) keep a readable size instead of the big number font */
.kpi .v[style*="font-size"] { font-family: var(--sans) !important; font-weight: 600 !important; font-size: 20px !important; line-height: 1.3 !important; padding-top: 10px; }
a { color: var(--brand); text-underline-offset: 3px; }
a:hover { color: var(--text); }

/* ---------------- Surfaces ---------------- */
.panel, .lp-card, .pfx-live, .sc-row, .sc-hero, .sc-spot, .sc-habit, .detail, .decision, .toolbar {
  border-radius: var(--radius) !important; box-shadow: none !important;
  border: 1px solid var(--line) !important; background: var(--surface) !important;
}
.panel { position: relative; }
.panel::after {
  content: ""; position: absolute; left: -1px; top: -1px; width: 38px; height: 3px; background: var(--brand); pointer-events: none;
}
.grid2 > .panel, .three > div { border-radius: var(--radius) !important; }
hr { border: 0; border-top: 1px solid var(--line); }

/* ---------------- Buttons ---------------- */
.btn, .act-tab, .seg button, .tabs button, .pk-done-btn, .hero-cta, .nav-get-started, .hero-explore, .sn-item .count {
  border-radius: 0 !important;
}
.btn, .pk-done-btn {
  font-family: var(--sans) !important; text-transform: uppercase; letter-spacing: .16em !important;
  font-size: 11.5px !important; font-weight: 700 !important; padding: 11px 18px !important; min-height: 40px;
  border: 1px solid var(--text) !important; background: transparent !important; color: var(--text) !important;
  transition: background .2s, color .2s, transform .2s, border-color .2s !important;
}
.btn:hover:not(:disabled) { background: var(--text) !important; color: var(--bg) !important; }
.btn.pri, .seg button.on, .tabs button.on {
  background: var(--brand-strong) !important; border-color: var(--brand-strong) !important; color: var(--on-brand) !important;
}
.btn.pri:hover:not(:disabled) { background: var(--text) !important; border-color: var(--text) !important; color: var(--bg) !important; }
.btn:disabled { opacity: .45; }
.btn:focus-visible, .act-tab:focus-visible, .nav:focus-visible, .sn-item:focus-visible { outline: 2px solid var(--brand) !important; outline-offset: 3px; }
.crumb { text-transform: uppercase; letter-spacing: .16em; font-size: 11px; font-weight: 700; color: var(--brand) !important; background: none; border: 0; cursor: pointer; padding: 0; }

/* Tabs as an underlined index */
.act-tabs { gap: 0 !important; border-bottom: 1px solid var(--line); }
.act-tab {
  border: 0 !important; border-bottom: 2px solid transparent !important; background: transparent !important;
  text-transform: uppercase; letter-spacing: .14em; font-size: 11.5px !important; font-weight: 700; padding: 12px 16px !important; color: var(--muted) !important;
}
.act-tab:hover { color: var(--text) !important; }
.act-tab.on { color: var(--brand) !important; border-bottom-color: var(--brand) !important; }

/* ---------------- Form fields ---------------- */
.f, input.f, select.f, textarea.f, .pfx-search-input {
  border-radius: 0 !important; background: color-mix(in srgb, var(--surface) 70%, var(--bg)) !important;
  border: 1px solid var(--line) !important; border-bottom-color: color-mix(in srgb, var(--text) 45%, var(--line)) !important;
  color: var(--text) !important;
}
.f:focus, .pfx-search-input:focus { outline: none !important; border-color: var(--brand) !important; box-shadow: 0 2px 0 0 var(--brand) !important; }
label.fl, .fl { text-transform: uppercase; letter-spacing: .14em; font-size: 10.5px !important; font-weight: 700 !important; color: var(--muted) !important; }

/* ---------------- Chips & status ---------------- */
.chip {
  border-radius: 0 !important; text-transform: uppercase; letter-spacing: .12em; font-size: 10.5px !important; font-weight: 700;
  background: transparent !important; border: 1px solid currentColor !important;
}
.chip.approved { color: var(--ok) !important; }
.chip.pending { color: var(--brand) !important; }
.chip.rejected { color: var(--crit) !important; }

/* ---------------- Tables ---------------- */
table th { color: var(--muted) !important; border-bottom: 1px solid var(--text) !important; }
table td { border-color: var(--line) !important; }
tbody tr:hover { background: color-mix(in srgb, var(--brand) 5%, transparent) !important; }

/* ---------------- Header ---------------- */
.topbar, .topbar.app-nav, .topbar.landing-nav {
  background: color-mix(in srgb, var(--bg) 94%, transparent) !important; backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--text) !important; box-shadow: none !important;
  padding-left: clamp(22px, 4vw, 64px) !important; padding-right: clamp(22px, 4vw, 64px) !important;
}
.topbar .brand { font-family: var(--display) !important; text-transform: uppercase; letter-spacing: .03em !important; font-size: 26px !important; font-weight: 400 !important; }
.topbar .brand span { font-family: var(--display) !important; }
.topbar .brand svg { color: var(--brand) !important; }
.topbar .brand-ai { font-family: var(--sans) !important; font-weight: 700 !important; letter-spacing: .18em !important; color: var(--brand) !important; }
.top-nav .nav, .marketing-nav button {
  border-radius: 0 !important; border: 0 !important; border-bottom: 2px solid transparent !important;
  text-transform: uppercase; letter-spacing: .14em; font-size: 11.5px !important; font-weight: 700 !important;
  color: var(--text) !important; background: transparent !important; min-height: 40px;
}
.top-nav .nav:hover, .marketing-nav button:hover { background: transparent !important; border-bottom-color: var(--line) !important; }
.top-nav .nav.on { color: var(--brand) !important; background: transparent !important; border-bottom-color: var(--brand) !important; }
.pfx .top-nav .nav.on::after { display: none !important; }
.profile-button {
  border-radius: 0 !important; background: var(--brand-strong) !important; color: var(--on-brand) !important; border: 0 !important;
  text-transform: uppercase; letter-spacing: .12em; font-size: 11.5px !important; font-weight: 700;
}
.profile-button span, .profile-button svg { color: var(--on-brand) !important; }

/* Doctor / organisation sidebar */
@media (min-width: 901px) { .sidenav { border-right: 1px solid var(--line); padding-right: 14px !important; } }
@media (max-width: 900px) { .sidenav { max-width: 100%; border-bottom: 1px solid var(--line); } }
.sn-item { border-radius: 0 !important; color: var(--text) !important; }
.sn-item:hover { background: transparent !important; color: var(--brand) !important; }
.sn-item.on { background: transparent !important; box-shadow: inset 3px 0 0 var(--brand) !important; color: var(--brand) !important; }
.sn-item .count, .count { background: var(--brand-strong) !important; color: var(--on-brand) !important; }

.app-status { background: var(--bg) !important; border-top: 1px solid var(--text) !important; text-transform: uppercase; letter-spacing: .12em; font-size: 10.5px !important; }
.toast { border-radius: 0 !important; background: var(--text) !important; color: var(--bg) !important; text-transform: uppercase; letter-spacing: .12em; font-size: 12px; }

/* ---------------- Patient health perks: wine-toned editorial cards ---------------- */
.pk-face { border-radius: var(--radius) !important; box-shadow: none !important; border: 1px solid color-mix(in srgb, var(--tone) 45%, var(--line)) !important; }
.pk-front { background: linear-gradient(180deg, color-mix(in srgb, var(--tone) 9%, var(--surface)), var(--surface)) !important; }
:root[data-theme="dark"] .pk-front { background: linear-gradient(180deg, color-mix(in srgb, var(--tone) 22%, var(--surface)), var(--surface)) !important; }
.pk-front::before { content: ""; position: absolute; left: 18px; right: 18px; top: 84px; border-top: 1px solid color-mix(in srgb, var(--tone) 30%, var(--line)); }
.pk-icon { border-radius: 50% !important; color: var(--tone) !important; background: transparent !important; border: 1px solid color-mix(in srgb, var(--tone) 55%, transparent) !important; }
:root[data-theme="dark"] .pk-icon { color: color-mix(in srgb, var(--tone) 40%, #ede6d8) !important; }
.pk-num { color: var(--muted) !important; }
.pk-title { font-family: var(--display) !important; font-weight: 400 !important; text-transform: uppercase; font-size: 21px !important; letter-spacing: .01em; line-height: 1.05 !important; }
.pk-hint { font-family: var(--accent-serif); font-style: italic; font-size: 15px !important; }
.pk-back { background: var(--tone) !important; color: #f7f1e8 !important; }
.pk-back-title { font-family: var(--display); font-weight: 400 !important; text-transform: uppercase; font-size: 19px !important; letter-spacing: .01em; }
.pk-back .pk-hint { color: rgba(247,241,232,.8) !important; }
.pk-done-btn { color: var(--text) !important; border-color: var(--text) !important; background: transparent !important; }
.pk-done-btn:hover { background: var(--tone) !important; border-color: var(--tone) !important; color: #f7f1e8 !important; }
.pk-ring-bar { stroke: var(--brand) !important; }

/* Specialty / art tiles tinted by hue use the wine family */
.sc-chip { border-radius: 0 !important; }

/* ---------------- Landing extras ---------------- */
.lp-card { border-top: 3px solid var(--brand) !important; }
.lp-ico { border-radius: 50% !important; background: transparent !important; border: 1px solid var(--brand); }
.lp section h2, .lp h2 { font-family: var(--display) !important; font-weight: 400 !important; text-transform: uppercase; letter-spacing: .01em; line-height: 1; }


/* ---------------- Medical elements (decorative, same paper / ink / wine language) ---------------- */
/* Faint pattern of small medical crosses on the paper, under the grain */
.app::before { background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.3  0 0 0 0 0.22  0 0 0 0 0.18  0 0 0 .07 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>"), url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='88' height='88'><path d='M40 34h5v6h6v5h-6v6h-5v-6h-6v-5h6z' fill='%236e2232' fill-opacity='.035'/><path d='M84 78h3v3h3v3h-3v3h-3v-3h-3v-3h3z' fill='%23141110' fill-opacity='.03'/></svg>") !important; background-size: 160px 160px, 88px 88px; }

/* Heartbeat rule under every page title (replaces the plain rule) */
.phead { position: relative; border-bottom: 0 !important; padding-bottom: 30px !important; }
.ecg-line { display: block; width: 100%; height: 26px; overflow: visible; }
.ecg-line path { fill: none; stroke: var(--brand); stroke-width: 1.5; vector-effect: non-scaling-stroke; stroke-linejoin: round; stroke-linecap: round;
  stroke-dasharray: 4000; stroke-dashoffset: 4000; animation: ecgDraw 1.8s cubic-bezier(.4,.1,.2,1) .15s forwards; }
/* non-scaling strokes measure dashes in screen pixels, so the dash is a long pixel length */
.phead-ecg { position: absolute; left: 0; right: 0; bottom: -4px; }
@keyframes ecgDraw { to { stroke-dashoffset: 0; } }

/* Small wine medical cross before every section label */
.n:not(.pipe .n)::before, .lp-eyebrow::before {
  content: ""; display: inline-block; width: 9px; height: 9px; margin-right: 8px; vertical-align: 0;
  background: linear-gradient(var(--brand), var(--brand)) center / 100% 3px no-repeat,
              linear-gradient(var(--brand), var(--brand)) center / 3px 100% no-repeat;
}

/* Footer: a heartbeat instead of a flat rule */
.app-status { border-top: 0 !important; padding-top: 26px !important;
  background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 600 24' preserveAspectRatio='none'><path d='M0 14H262l6-4 5 4h8l5-12 7 20 6-15 4 7h10l7-4 6 4H600' fill='none' stroke='%236e2232' stroke-width='1.4' vector-effect='non-scaling-stroke'/></svg>") !important; background-repeat: no-repeat !important; background-position: top center !important; background-size: 100% 22px !important; }

/* Sidebar & top menu: the active item carries a tiny pulse dot */
.sn-item.on::after { content: ""; flex: none; width: 6px; height: 6px; margin-left: auto; border-radius: 50%; background: var(--brand); box-shadow: 0 0 0 0 var(--brand); animation: medPulse 2.4s ease-out infinite; }
@keyframes medPulse { 0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--brand) 55%, transparent); } 70%,100% { box-shadow: 0 0 0 8px transparent; } }

@media (prefers-reduced-motion: reduce) {
  .ecg-line path { animation: none; stroke-dashoffset: 0; }
  .sn-item.on::after { animation: none; }
}

/* ---------------- Logo ---------------- */
:root, :root[data-theme="light"] { --logo-shield: #6e2232; --logo-glyph: #f7f1e8; --logo-edge: transparent; }
:root[data-theme="dark"] { --logo-shield: #8c2a3f; --logo-glyph: #f7f1e8; --logo-edge: rgba(208,106,126,.55); }
.logo-mark { flex: none; display: block; overflow: visible; }
.logo-shield { fill: var(--logo-shield); stroke: var(--logo-edge); stroke-width: 1; }
.logo-inner { stroke: var(--logo-glyph); stroke-opacity: .3; }
.logo-glyph { stroke: var(--logo-glyph); }
.topbar .brand .logo-mark, .landing-nav .brand .logo-mark { width: 34px !important; height: 34px !important; }
.brand:hover .logo-pulse { animation: logoBeat 1.1s ease-in-out; }
@keyframes logoBeat { 0%,100% { stroke-dasharray: 40; stroke-dashoffset: 0; } 50% { stroke-dasharray: 40; stroke-dashoffset: 40; } }
.auth-brand { display: inline-flex; align-items: center; gap: 12px; font-family: var(--display); text-transform: uppercase; letter-spacing: .03em; font-size: 22px; }


/* ---------------- Header menu for every role ----------------
   Logo and profile on the first row; the full menu on its own row underneath. It wraps
   onto a second line when needed, so every label stays visible (no sideways scrolling). */
.topbar.app-nav { flex-wrap: wrap !important; row-gap: 6px !important; padding-top: 10px !important; padding-bottom: 6px !important; }
.topbar.app-nav .top-nav {
  order: 3; flex: 1 1 100% !important; display: flex !important; flex-wrap: wrap !important;
  justify-content: flex-start !important; overflow: visible !important; gap: 2px 4px !important; padding-bottom: 0 !important;
}
.topbar.app-nav .top-nav .nav { padding: 8px 10px !important; font-size: 11.5px !important; letter-spacing: .12em !important; min-height: 38px; }
.topbar.app-nav .top-nav .nav .count { margin-left: 6px; padding: 0 6px; font-size: 10.5px; line-height: 18px; letter-spacing: 0; }
.topbar.app-nav > div:last-child { margin-left: auto !important; }
.topbar.app-nav .theme-toggle-unused { display: none; }

/* ---------------- Latest feedback strip opens Reviews ---------------- */
.pfx-live.is-link { cursor: pointer; transition: border-color .2s, transform .2s; }
.pfx-live.is-link:hover { border-color: var(--brand) !important; transform: translateY(-1px); }
.pfx-live.is-link:focus-visible { outline: 2px solid var(--brand); outline-offset: 3px; }
.live-open { flex: none; font-size: 11px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; color: var(--brand); white-space: nowrap; }
@media (max-width: 900px) { .live-open { display: none; } }

/* ---------------- My care: "your next step" and ABHA side by side ---------------- */
.mycare-pair > * { min-width: 0; }
.mycare-abha > section { margin: 0 !important; height: 100%; box-sizing: border-box; }

/* ---------------- Prep & Perk layout ---------------- */
.glow-top { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 20px; margin-bottom: 20px; align-items: stretch; }
.glow-top > .panel { margin: 0 !important; }
.glow-visit-row { display: flex; gap: 18px; align-items: flex-start; margin-top: 10px; }
.glow-date { flex: none; width: 74px; text-align: center; border: 1px solid var(--line); border-top: 4px solid var(--brand); background: var(--bg); padding: 8px 0 10px; }
.glow-date b { display: block; font-family: var(--display); font-weight: 400; font-size: 38px; line-height: 1; color: var(--brand); }
.glow-date span { display: block; margin-top: 4px; font-size: 11px; font-weight: 700; letter-spacing: .18em; text-transform: uppercase; color: var(--muted); }
.glow-profile-fields { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px; }
.glow-popular { margin-bottom: 20px; }
.glow-popular .sc-title { margin-top: 0 !important; }
.pk-grid { grid-template-columns: repeat(3, minmax(0, 1fr)) !important; }
@media (max-width: 980px) { .glow-top { grid-template-columns: minmax(0, 1fr); } .pk-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; } }
@media (max-width: 560px) { .glow-profile-fields, .pk-grid { grid-template-columns: minmax(0, 1fr) !important; } }

/* Phones: logo, switch and profile share one compact row */
@media (max-width: 560px) {
  .topbar, .topbar.app-nav, .topbar.landing-nav { gap: 8px !important; padding-left: 14px !important; padding-right: 14px !important; }
  .topbar .brand .logo-mark, .landing-nav .brand .logo-mark { width: 28px !important; height: 28px !important; }
  .topbar .brand { font-size: 19px !important; gap: 6px !important; }
  .topbar .brand-ai { display: none !important; }
  .profile-button > span:not([aria-hidden]) { max-width: 70px !important; }
  .nav-get-started { padding: 11px 10px !important; letter-spacing: .08em !important; font-size: 10.5px !important; }
}
/* Segmented controls (e.g. theme picker) wrap instead of overflowing */
.seg { flex-wrap: wrap; max-width: 100%; }
.seg button { flex: 1 1 auto; }
/* Small screens: long names in the profile button never push the header wider than the screen */
@media (max-width: 560px) {
  .topbar .brand { font-size: 21px !important; }
  .profile-button { letter-spacing: .06em !important; padding: 8px 10px !important; gap: 6px !important; }
  .profile-button > span:not([aria-hidden]) { display: inline-block; max-width: 96px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; vertical-align: middle; }
}
/* Section headings that hold an icon + text stay left-aligned (index.css makes .ph2 a spaced flex row) */
.pk-head .ph2 { display: flex !important; justify-content: flex-start !important; align-items: center; gap: 10px; }
/* "AI" badge: small superscript beside the logo, never floating above it */
.topbar .brand-ai {
  position: static !important; top: auto !important; align-self: flex-start !important;
  margin: 2px 0 0 -4px !important; font-size: 10px !important; line-height: 1 !important;
}
@media (prefers-reduced-motion: reduce) {
  .btn, .act-tab { transition: none !important; }
}
`;

/* ---- Provider navigation: grouped left sidebar ---- */
function SideNav({ page, go, waiting, role }) {
  const groups = NAV.map(([g, items]) => [g, items.filter(([k]) => k !== "home" && !(role === "doctor" && k === "investigation"))]).map(([g, items]) => [g, g === "Account" ? [...items, ["contact", "Contact us", "contact"]] : items]).map(([g, items]) => [g, g === "Overview" && role === "doctor" ? [...items, ["my-patients", "My patients", "user"]] : items]).filter(([, items]) => items.length);
  return <aside className="sidenav" aria-label="Sections">
    {groups.map(([g, items]) => <div className="sn-group" key={g}>
      <p className="sn-h">{g}</p>
      {items.map(([k, l, ic]) => <button key={k} type="button" className={"sn-item" + (page === k ? " on" : "")} aria-current={page === k ? "page" : undefined} onClick={() => go(k)}>
        <Icon n={ic} /><span>{l}</span>
        {k === "approval" && waiting > 0 && <span className="count">{waiting}</span>}
      </button>)}
    </div>)}
  </aside>;
}

function App() {
  const [page, setPage] = useState("home");
  const [googleAuth, setGoogleAuth] = useState(EMPTY_AUTH);
  const [apptPrefill, setApptPrefill] = useState(null);
  const chooseProvider = (p) => { setApptPrefill(p); setPage("patient-appointments"); };
  const [authChecked, setAuthChecked] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [actionPlans, setActionPlans] = useState([]);
  const [sel, setSel] = useState("");
  const [toastMsg, setToastMsg] = useState("");
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);
  const [pipelineStats, setPipelineStats] = useState({
    reviewsMonitored: 0,
    analysisCases: 0,
    actionPlans: 0,
    averageSeverity: 0,
    failed: 0,
  });
  const [settings, setSettings] = useState(() => {
    try {
      const s = localStorage.getItem("aegis-settings");
      const merged = s ? { ...DEFAULTS, ...JSON.parse(s) } : { ...DEFAULTS };
      // Use the local FastAPI backend running on this laptop.
      merged.api = API.baseUrl;
      return merged;
    } catch (e) { return DEFAULTS; }
  });

  useEffect(() => {
    const base = String(settings.api || API.baseUrl).trim().replace(/\/$/, "");
    const params = new URLSearchParams(window.location.search);
    const returnedFromGoogle = params.get("google_auth") === "success";

    // Remove the callback flag from the address bar, but keep this render's
    // returnedFromGoogle value so we can route only after checking the session.
    if (returnedFromGoogle) {
      window.history.replaceState({}, document.title, window.location.pathname);
      setToastMsg("Google sign-in successful");
    }
    if (params.get("google_auth") === "error") {
      window.history.replaceState({}, document.title, window.location.pathname);
      setToastMsg("Google sign-in failed: " + (params.get("reason") || "unknown error"));
      setPage("login");
    }

    fetch(base + "/auth/me", { credentials: "include" })
      .then(r => {
        if (!r.ok) throw new Error("Could not verify sign-in session");
        return r.json();
      })
      .then(data => {
        const auth = mapAuth(data);
        setGoogleAuth(auth);
        // The homepage "Explore the platform" click is the entry point for
        // sign-in: it routes to login/onboarding/dashboard based on auth state.
        if (returnedFromGoogle) {
          setPage(auth.signedIn ? (auth.onboarded ? (auth.role === "patient" ? "patient-dashboard" : "dashboard") : "onboarding") : "login");
        } else if (auth.signedIn && auth.onboarded) {
          setPage(current => current === "login" ? (auth.role === "patient" ? "patient-dashboard" : "dashboard") : current);
        }
      })
      .catch(() => {
        if (returnedFromGoogle) setPage("login");
      })
      .finally(() => setAuthChecked(true));
  }, [settings.api]);

  useEffect(() => {
    applyTheme(settings.theme);
    if (settings.theme === "system" && window.matchMedia) {
      const media = window.matchMedia("(prefers-color-scheme: light)");
      const onChange = () => applyTheme("system");
      media.addEventListener?.("change", onChange);
      try { localStorage.setItem("aegis-settings", JSON.stringify(settings)); } catch (e) { }
      return () => media.removeEventListener?.("change", onChange);
    }
    try { localStorage.setItem("aegis-settings", JSON.stringify(settings)); } catch (e) { }
  }, [settings]);
  useEffect(() => { if (!toastMsg) return; const t = setTimeout(() => setToastMsg(""), 2400); return () => clearTimeout(t); }, [toastMsg]);
  useEffect(() => { window.scrollTo(0, 0); }, [page]);

  useEffect(() => {
    let cancelled = false;

    const loadLiveData = async () => {
      const configuredBase = String(settings.api || API.baseUrl || "").trim();
      const base = configuredBase.replace(/\/$/, "");

      if (!base || base.includes("YOUR-API-HOST")) {
        setApiError("Set the FastAPI URL in Settings → API connection.");
        setLoading(false);
        return;
      }

      try {
        setApiError("");

        const [dashboardResult, reviewsResult, investigationsResult, plansResult] = await Promise.allSettled([
          fetchFirst(base, [API.endpoints.dashboard, "/dashboard/"]),
          fetchFirst(base, [API.endpoints.reviews, "/review", "/reviews/"]),
          fetchFirst(base, [API.endpoints.investigations, "/investigations/", "/analysis", "/analysis-cases"]),
          fetchFirst(base, [API.endpoints.actionPlans, "/action_plans", "/action-plans/", "/action_plans/"]),
        ]);

        if (cancelled) return;

        const dashboardPayload = dashboardResult.status === "fulfilled" ? dashboardResult.value : {};
        const reviewsPayload = reviewsResult.status === "fulfilled" ? reviewsResult.value : [];
        const investigationsPayload = investigationsResult.status === "fulfilled" ? investigationsResult.value : [];
        const plansPayload = plansResult.status === "fulfilled" ? plansResult.value : [];

        const reviewRows = getRows(reviewsPayload, ["reviews", "results", "items"]);
        const investigationRows = getRows(investigationsPayload, ["investigations", "results", "items"]);
        const planRows = getRows(plansPayload, ["action_plans", "actionPlans", "plans", "results", "items", "rows"]);
        setActionPlans(normalizeActionPlans(planRows));

        // The archive contains 283 reviews, while only the selected analysis cases
        // flow through the downstream agents. Keep these as separate live metrics.
        const dashboard = dashboardPayload && typeof dashboardPayload === "object" ? dashboardPayload : {};
        const dashboardData = dashboard.data && typeof dashboard.data === "object" ? dashboard.data : dashboard;

        const readNumber = (obj, keys, fallback = 0) => {
          for (const key of keys) {
            const value = obj?.[key];
            const n = Number(value);
            if (Number.isFinite(n)) return n;
          }
          return fallback;
        };

        const reviewsCount = readNumber(dashboardData,
          ["total_reviews", "reviews_monitored", "review_count", "total", "count", "archive_count", "total_review_archive"],
          getTotal(reviewsPayload, reviewRows.length)
        );

        const analysisCases = readNumber(dashboardData,
          ["analysis_cases", "analysis_cases_found", "analyzed_cases", "analyzed", "cases_analyzed", "investigations"],
          getTotal(investigationsPayload, investigationRows.length)
        );

        const actionPlansCount = readNumber(dashboardData,
          ["action_plans", "action_plan_count", "total_action_plans", "plans_generated", "saved_in_action_plans"],
          getTotal(plansPayload, planRows.length)
        );

        const severityFromRows = investigationRows
          .map(item => Number(firstValue(item, ["severity", "severity_score", "risk_score", "risk", "score"], NaN)))
          .filter(Number.isFinite);
        const severityFromReviewRows = reviewRows
          .map(item => Number(firstValue(item, ["severity", "severity_score", "risk_score", "risk", "score"], NaN)))
          .filter(Number.isFinite);
        const severityValues = severityFromRows.length ? severityFromRows : severityFromReviewRows;
        const averageSeverity = readNumber(dashboardData,
          ["average_severity", "avg_severity", "severity_average", "mean_severity"],
          severityValues.length
            ? severityValues.reduce((a, b) => a + b, 0) / severityValues.length
            : 0
        );

        const failedCount = readNumber(dashboardData, ["failed", "failed_count", "failures"],
          (reviewsResult.status === "rejected" || investigationsResult.status === "rejected" || plansResult.status === "rejected")
            ? 1
            : 0
        );

        console.log("AEGISCARE LIVE PIPELINE", {
          reviewsMonitored: reviewsCount,
          analysisCases,
          actionPlans: actionPlansCount,
          averageSeverity,
          failed: failedCount,
        });

        const normalized = normalizeReviews(
          reviewRows,
          planRows,
          investigationRows
        );

        setReviews(normalized);
        setSel(current =>
          normalized.some(r => r.id === current)
            ? current
            : (normalized[0]?.id || "")
        );

        setPipelineStats({
          reviewsMonitored: reviewsCount,
          analysisCases,
          actionPlans: actionPlansCount,
          averageSeverity,
          failed: failedCount,
        });

        setLastUpdated(new Date());
        setLoading(false);

      } catch (error) {
        if (cancelled) return;
        console.error("AegisCare live API error:", error);
        setApiError(error.message || "API unavailable");
        setLoading(false);
      }
    };

    loadLiveData();
    const timer = setInterval(loadLiveData, 5000);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [settings.api]);

  const saveDecision = async (review, status, response) => {
    const configuredBase = String(settings.api || API.baseUrl || "").trim().replace(/\/+$/, "");
    const reviewId = Number(review?.reviewId);
    if (!configuredBase || !Number.isFinite(reviewId) || reviewId <= 0) return;
    try {
      const res = await fetch(`${configuredBase}/reviews/${reviewId}/decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, response: response || "" }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.detail || `Decision save failed (${res.status})`);
      }
    } catch (error) {
      console.error("Could not persist review decision:", error);
      setApiError(`Decision was not saved: ${error.message}`);
      setToastMsg("Could not save decision to PostgreSQL.");
    }
  };

  const setStatus = (id, status) => {
    const target = reviews.find(r => r.id === id);
    setReviews(current => current.map(r => r.id === id ? { ...r, status } : r));
    if (target) saveDecision({ ...target, status }, status, target.response);
  };

  const deleteRejectedReview = async (review) => {
    if (!review || review.status !== "rejected") {
      setToastMsg("Only rejected reviews can be permanently deleted.");
      return;
    }
    const reviewId = Number(review.reviewId ?? review.database_review_id ?? review.id);
    if (!Number.isInteger(reviewId) || reviewId <= 0) {
      setToastMsg("Cannot delete: this item has no valid database review ID.");
      return;
    }
    if (!window.confirm(`Permanently delete rejected review ${reviewId} and its saved analyses/action plans? This cannot be undone.`)) return;
    const configuredBase = String(settings.api || API.baseUrl || "").trim().replace(/\/+$/, "");
    try {
      const res = await fetch(`${configuredBase}/reviews/${reviewId}`, { method: "DELETE" });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.detail || `Delete failed (${res.status})`);
      setReviews(current => current.filter(item => Number(item.reviewId ?? item.database_review_id ?? item.id) !== reviewId));
      setToastMsg(`Rejected review ${reviewId} permanently deleted.`);
    } catch (error) {
      setToastMsg(`Delete failed: ${error.message}`);
      setApiError(`Could not delete rejected review: ${error.message}`);
    }
  };

  const responseSaveTimer = React.useRef(null);
  const setResponse = (id, response) => {
    const target = reviews.find(r => r.id === id);
    setReviews(current => current.map(r => r.id === id ? { ...r, response } : r));
    if (target) {
      if (responseSaveTimer.current) clearTimeout(responseSaveTimer.current);
      responseSaveTimer.current = setTimeout(() => {
        saveDecision({ ...target, response }, target.status || "pending", response);
      }, 700);
    }
  };
  /* ---------- profile dropdown (Settings + Log out) ---------- */
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = React.useRef(null);
  const menuRef = React.useRef(null);
  const [menuPos, setMenuPos] = useState({ top: 64, right: 16 });
  const placeMenu = () => {
    const r = profileRef.current?.getBoundingClientRect();
    if (r) setMenuPos({ top: r.bottom + 8, right: Math.max(8, window.innerWidth - r.right) });
  };
  useEffect(() => {
    if (!profileOpen) return;
    placeMenu();
    const onDown = e => {
      if (profileRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) return;
      setProfileOpen(false);
    };
    window.addEventListener("resize", placeMenu);
    window.addEventListener("scroll", placeMenu, true);
    const onKey = e => { if (e.key === "Escape") setProfileOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", placeMenu); window.removeEventListener("scroll", placeMenu, true);
    };
  }, [profileOpen]);

  const logout = async () => {
    const base = String(settings.api || API.baseUrl || "").trim().replace(/\/+$/, "");
    try { await fetch(base + "/auth/logout", { method: "POST", credentials: "include" }); } catch (e) { console.warn("Logout request failed:", e); }
    setGoogleAuth(EMPTY_AUTH);
    try { localStorage.removeItem(SEARCH_HIST_KEY); } catch (e) { }
    clearAuthToken();
    setProfileOpen(false);
    setPage("home");
    setToastMsg("Logged out");
  };

  const open = r => { setSel(r.id); setPage("investigation"); };
  // Entry point for sign-in: the homepage "Explore the platform" click decides
  // where to send the person, rather than leaving sign-in to be discovered
  // later from inside the dashboard's profile menu.
  const handleExplore = () => {
    if (!googleAuth.signedIn) { setPage("login"); return; }
    if (!googleAuth.onboarded) { setPage("onboarding"); return; }
    setPage(googleAuth.role === "patient" ? "patient-dashboard" : "dashboard");
  };
  const inApp = googleAuth.signedIn && !!googleAuth.role;
  const landingLike = ["home", "login", "onboarding"].includes(page) || (["about", "contact"].includes(page) && !inApp);
  // Animation layer: every signed-in role (patient, doctor, organization) inside the app, plus login / onboarding.
  const fx = (inApp && page !== "home") || ["login", "onboarding"].includes(page);
  useFx(fx, page);
  // Navigation lives in the header for every role, so the left sidebar is no longer shown.
  const showSide = false;
  const waiting = reviews.filter(r => r.status === "pending").length;
  const review = reviews.find(r => r.id === sel);
  // dhanyashreemv63@gmail.com keeps the original full review-management console;
  // every other organization/hospital account gets the newer landing page.
  const fullAccess = hasFullAccess(googleAuth);
  const setAbhaFlag = (v) => setGoogleAuth(a => ({ ...a, hasAbha: !!v }));
  const setHprFlag = (v) => setGoogleAuth(a => ({ ...a, hasHpr: !!v }));
  const dashTabs = googleAuth.role === "doctor" ? DOC_DASH_TABS : googleAuth.role === "organization" ? ORG_DASH_TABS : null;
  const dashGroup = !!dashTabs && dashTabs.some(([k]) => k === page);
  // Hospital-wide pages are for the Organisation login; a doctor lands on their own reviews instead.
  useEffect(() => { if (googleAuth.role === "doctor" && ["reviews", "investigation", "action", "reports", "approval"].includes(page)) setPage("doctor-reviews"); }, [page, googleAuth.role]);
  const dashboardView = googleAuth.role === "doctor"
    ? <DoctorHome apiBaseUrl={settings.api} auth={googleAuth} go={setPage} onHprChange={setHprFlag} />
    : googleAuth.role === "patient"
    ? <PatientDashboard auth={googleAuth} apiBaseUrl={settings.api} go={setPage} onChooseProvider={chooseProvider} prefs={settings} onAbhaChange={setAbhaFlag} />
    : (googleAuth.role === "organization" && !fullAccess)
      ? <OrgDashboard auth={googleAuth} reviews={reviews} go={setPage} />
      : <Dashboard reviews={reviews} open={open} go={setPage} pipelineStats={pipelineStats} />;

  const view = {
    home: <Home explore={handleExplore} />, "patient-activities": <PatientActivities auth={googleAuth} go={setPage} apiBaseUrl={settings.api} />, "patient-records": <PatientRecords apiBaseUrl={settings.api} go={setPage} />, "patient-glow": <PatientGlow auth={googleAuth} apiBaseUrl={settings.api} go={setPage} onChooseProvider={chooseProvider} onProfileSaved={d => { setGoogleAuth(mapAuth(d)); setToastMsg("Profile saved"); }} onAbhaChange={setAbhaFlag} />, "patient-appointments": <PatientAppointments apiBaseUrl={settings.api} go={setPage} prefill={apptPrefill} clearPrefill={() => setApptPrefill(null)} prefs={settings} defaultSpecialty={googleAuth.profile?.specialty || ""} auth={googleAuth} />, "patient-dashboard": <PatientDashboard auth={googleAuth} apiBaseUrl={settings.api} go={setPage} onChooseProvider={chooseProvider} prefs={settings} onAbhaChange={setAbhaFlag} />, onboarding: <Onboarding apiBaseUrl={settings.api} auth={googleAuth} go={setPage} onSaved={d => { const nextAuth = mapAuth(d); setGoogleAuth(nextAuth); setPage(nextAuth.role === "patient" ? "patient-dashboard" : "dashboard"); setToastMsg("Profile saved"); }} />, login: <GoogleLogin apiBaseUrl={settings.api} go={setPage} signedIn={googleAuth.signedIn} email={googleAuth.email} />, try: <AgentPlayground go={next => { if (next === "try") return; setPage(next); }} apiBaseUrl={settings.api} role={googleAuth.role} />, dashboard: dashboardView, reviews: <Reviews reviews={reviews} open={open} pipelineStats={pipelineStats} />,
    investigation: <Investigation review={review} reviews={reviews} setStatus={setStatus} setResponse={setResponse} go={setPage} toast={setToastMsg} />,
    action: <Action reviews={reviews} open={open} actionPlans={actionPlans} pipelineStats={pipelineStats} />, approval: <Approval reviews={reviews} setStatus={setStatus} onDelete={deleteRejectedReview} open={open} toast={setToastMsg} />,
    reports: <Reports reviews={reviews} />, "my-patients": googleAuth.role === "doctor" ? <DoctorAppointments apiBaseUrl={settings.api} onHprChange={setHprFlag} /> : dashboardView, settings: googleAuth.role === "patient"
      ? <PatientSettings auth={googleAuth} apiBaseUrl={settings.api} settings={settings} setSettings={setSettings} toast={setToastMsg} go={setPage} onLogout={logout} onProfileSaved={d => { setGoogleAuth(mapAuth(d)); setToastMsg("Profile saved"); }} />
      : <Settings settings={settings} setSettings={setSettings} toast={setToastMsg} />, about: <About go={setPage} />, contact: <Contact apiBaseUrl={settings.api} auth={googleAuth} />,
    "doctor-reviews": <DoctorReviews apiBaseUrl={settings.api} />, "doctor-inbox": <DoctorInbox apiBaseUrl={settings.api} go={setPage} />,
    "doctor-profile": <DoctorProfilePage apiBaseUrl={settings.api} onHprChange={setHprFlag} />,
    "doctor-claims": googleAuth.role === "organization" ? <OrgDoctorClaims apiBaseUrl={settings.api} /> : dashboardView,
    "doctor-investigation": <DoctorInvestigation apiBaseUrl={settings.api} go={setPage} />, "doctor-actions": <DoctorActions apiBaseUrl={settings.api} />,
    "doctor-clinic": <DoctorClinic apiBaseUrl={settings.api} />,
  }[page];

  return <>
    <style>{THEME_CSS}</style>
    <style>{PX_CSS}</style>
    <style>{EDITORIAL_CSS}</style>
    <div className={"app" + (fx ? " pfx" : "")}>
      {fx && <><div className="pfx-aurora" aria-hidden="true"><i /><i /><i /></div><div className="pfx-scroll" aria-hidden="true" /></>}
      <header className={"topbar" + (landingLike ? " landing-nav" : " app-nav") + (showSide ? " has-side" : "")}>
        <button className="brand" onClick={() => setPage("home")} aria-label="AegisCare home">
          <Mark size={34} /><span>AegisCare</span><span className="brand-ai">AI</span>
        </button>
        {landingLike ? <>
          {(page === "home" || page === "about" || page === "contact") && <nav className="marketing-nav" aria-label="Public navigation">
            <button onClick={() => setPage("about")}>About</button>
            <button onClick={() => setPage("contact")}>Contact</button>
          </nav>}
          <div className="tb-actions">
            {page === "home" && <button className="nav-get-started" onClick={handleExplore}>Explore the platform <span>↗</span></button>}
            {(page === "about" || page === "contact") && <button className="nav-get-started" onClick={() => setPage("home")}>Back to home <span>↗</span></button>}
            {page === "onboarding" && <button className="nav-get-started" onClick={logout}>Sign out <span>↗</span></button>}
          </div>
        </> : <>
          {inApp && <nav className="top-nav" aria-label="Main navigation">
            {(googleAuth.role === "patient"
              ? [["patient-dashboard", "My care", "dash"], ["patient-appointments", "Appointments", "check"], ["patient-records", "My records", "file"], ["patient-glow", "Prep & Perk", "glow"], ["patient-activities", "Activities", "pulse"], ["try", "Try It", "flask"], ["contact", "Contact us", "contact"]]
              // Doctors: their own portal only. Hospital-wide pages belong to the Organisation login.
              : googleAuth.role === "doctor"
              ? [["dashboard", "My dashboard", "dash"], ["doctor-inbox", "Complaints & queries", "approval"], ["my-patients", "My patients", "user"], ["doctor-clinic", "My clinic", "hospital"], ["try", "Try It", "flask"], ["doctor-profile", "My profile", "file"], ["contact", "Contact us", "contact"]]
              // Organisations: the same sections their sidebar had, now in the header.
              // Settings lives in the profile menu; Reviews, Investigation and Action center are tabs of the Dashboard.
              : NAV.flatMap(([, items]) => items)
                .filter(([k]) => !["home", "settings", "reviews", "investigation", "action"].includes(k))
                .flatMap(item => item[0] === "try" && googleAuth.role === "doctor" ? [item, ["my-patients", "My patients", "user"]] : [item])
                .concat([["contact", "Contact us", "contact"]])
            ).map(([k, l, ic]) =>
              <button key={k}
                className={"nav" + ((page === k || (k === "patient-dashboard" && page === "dashboard") || (k === "dashboard" && dashGroup)) ? " on" : "")}
                aria-current={page === k ? "page" : undefined}
                onClick={() => setPage(k === "patient-dashboard" ? "patient-dashboard" : k)}
                title={l}>
                <Icon n={ic} /><span>{l}</span>
                {k === "approval" && waiting > 0 && <span className="count">{waiting}</span>}
              </button>
            )}
          </nav>}
          <div ref={profileRef} style={{ position: "relative" }}>
            <button
              className="btn profile-button"
              onClick={() => googleAuth.signedIn ? setProfileOpen(o => !o) : setPage("login")}
              title={googleAuth.signedIn ? `Signed in${googleAuth.email ? ` as ${googleAuth.email}` : ""}` : "Sign in to your AegisCare account"}
              aria-label="Profile menu"
              aria-haspopup="menu"
              aria-expanded={profileOpen}
              style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8, whiteSpace: "nowrap", padding: "8px 12px", minHeight: 40 }}
            >
              {googleAuth.picture ? <img src={googleAuth.picture} alt="" referrerPolicy="no-referrer" style={{ width: 26, height: 26, borderRadius: "50%", objectFit: "cover" }} /> : <Icon n="user" />}
              <span>{googleAuth.signedIn ? (googleAuth.name || "Profile") : "Sign in"}</span>
              {googleAuth.signedIn && <span aria-hidden="true" style={{ fontSize: 10, opacity: .7 }}>{profileOpen ? "▲" : "▼"}</span>}
            </button>
            {profileOpen && googleAuth.signedIn && createPortal(<div ref={menuRef} role="menu" style={{ position: "fixed", right: menuPos.right, top: menuPos.top, minWidth: 230, background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 12, boxShadow: "0 12px 32px rgba(0,0,0,.35)", padding: 8, zIndex: 100000 }}>
              <div style={{ padding: "8px 10px 10px", borderBottom: "1px solid var(--line)", marginBottom: 6 }}>
                <div style={{ fontWeight: 600, color: "var(--text)" }}>{googleAuth.name || "Signed in"}</div>
                {googleAuth.role && <div className="small muted" style={{ marginTop: 2 }}>{ROLE_LABEL[googleAuth.role]}{googleAuth.profile?.org_name ? ` · ${googleAuth.profile.org_name}` : ""}</div>}
              </div>
              <button role="menuitem" className="nav" onClick={() => { setPage("onboarding"); setProfileOpen(false); }} style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", textAlign: "left", padding: "9px 10px", background: "transparent", border: 0, cursor: "pointer", color: "var(--text)" }}>
                <Icon n="user" /><span>Edit profile</span>
              </button>
              <button role="menuitem" className="nav" onClick={() => { setPage("settings"); setProfileOpen(false); }} style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", textAlign: "left", padding: "9px 10px", background: "transparent", border: 0, cursor: "pointer", color: "var(--text)" }}>
                <Icon n="settings" /><span>Settings</span>
              </button>
              <button role="menuitem" className="nav" onClick={logout} style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", textAlign: "left", padding: "9px 10px", background: "transparent", border: 0, cursor: "pointer", color: "var(--crit)" }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" /></svg><span>Log out</span>
              </button>
            </div>, document.body)}
          </div>
        </>}
      </header>
      <div className={"shell" + (showSide ? " has-side" : "")}>
      {showSide && <SideNav page={page} go={setPage} waiting={waiting} role={googleAuth.role} />}
      <main key={fx ? page : "static"} className={"main" + (page === "home" ? " landing-main" : "")}>
        {apiError && page !== "settings" && page !== "login" && page !== "onboarding" && <div className="panel" role="status" style={{ marginBottom: 16, borderColor: "var(--danger, #bd7777)" }}><b>Backend connection issue</b><p className="small" style={{ margin: "6px 0 0" }}>{apiError}. Check Settings → API connection and verify the dashboard, reviews, investigations, and action-plans endpoints.</p><button className="btn" style={{ marginTop: 10 }} onClick={() => setPage("settings")}>Open API settings</button></div>}
        {dashGroup && <DashTabs tabs={dashTabs} page={page} go={setPage} />}
        {fx && page === "dashboard" && googleAuth.role === "organization" && <AttentionToday name={googleAuth.name} open={open} go={setPage}
          reviews={googleAuth.role === "organization" && !fullAccess ? scopeReviewsToOrg(googleAuth.profile?.org_name, reviews).scoped : reviews} />}
        {fx && page === "dashboard" && googleAuth.role === "organization" && <LiveFeed reviews={reviews} onOpen={() => setPage("reviews")} />}
        {view}
      </main>
      </div>
      {!landingLike && <footer className="app-status">
        <span>{settings.org}</span>
        <span>{loading ? "Connecting to backend…" : apiError ? `Backend issue · ${apiError}` : "Live backend connected"}</span>
        {lastUpdated && <span>Updated {lastUpdated.toLocaleTimeString()}</span>}
      </footer>}
      {toastMsg && <div className="toast" role="status">{toastMsg}</div>}
    </div>
  </>;
}

export default App;