// Orientation for first-time visitors of a hosted demo. It renders only when the build sets
// VITE_AUTHOR_NAME and VITE_PORTFOLIO_URL, so a self-hosted copy shows nothing.
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";

const AUTHOR = import.meta.env.VITE_AUTHOR_NAME;
const PORTFOLIO = import.meta.env.VITE_PORTFOLIO_URL;
const SOURCE = import.meta.env.VITE_SOURCE_URL;
const KEY = "start-here-closed";

const ABOUT = {"en": "Turns conversations into action items and structured notes.", "fr": "Transforme des conversations en actions à suivre et en notes structurées."};
const STEPS = [
  {
    "to": "/analyze",
    "en": "Analyze a sample transcript",
    "fr": "Analyser une transcription d’exemple"
  },
  {
    "to": "/speech",
    "en": "Try text to speech",
    "fr": "Essayer la synthèse vocale"
  }
];

export function StartHere() {
  const { pathname } = useLocation();
  const [closed, setClosed] = useState(() => localStorage.getItem(KEY) === "1");
  if (!AUTHOR || !PORTFOLIO || closed) return null;
  const fr = navigator.language.toLowerCase().startsWith("fr");
  const link = { textDecoration: "underline", textUnderlineOffset: 3 };

  return (
    <aside
      aria-label={fr ? "Par où commencer" : "Start here"}
      style={{
        border: "1px solid rgba(127,127,127,.35)", borderRadius: 12, padding: "12px 16px",
        marginBottom: 20, fontSize: 13, lineHeight: 1.7, textAlign: "left",
      }}
    >
      <div style={{ display: "flex", gap: 12, justifyContent: "space-between" }}>
        <div>
          <strong>{fr ? ABOUT.fr : ABOUT.en}</strong>{" "}
          {fr ? `Projet de ${AUTHOR}.` : `Built by ${AUTHOR}.`}
        </div>
        <button
          type="button"
          onClick={() => { localStorage.setItem(KEY, "1"); setClosed(true); }}
          style={{ opacity: 0.7, whiteSpace: "nowrap" }}
        >
          {fr ? "Fermer" : "Close"}
        </button>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
        {pathname === "/login" ? (
          <span>{fr ? "Choisissez un rôle de démonstration." : "Pick any demo role to enter."}</span>
        ) : (
          <>
            <span>{fr ? "Commencez ici :" : "Start here:"}</span>
            {STEPS.map((step) => (
              <Link key={step.to} to={step.to} style={link}>{fr ? step.fr : step.en}</Link>
            ))}
          </>
        )}
        {SOURCE ? <a href={SOURCE} target="_blank" rel="noreferrer" style={link}>{fr ? "Code source" : "Source code"}</a> : null}
        <a href={PORTFOLIO} target="_blank" rel="noreferrer" style={link}>
          {fr ? "À propos de ce projet et de son auteur" : "About this project and its author"}
        </a>
      </div>
    </aside>
  );
}
