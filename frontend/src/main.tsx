import React from "react";
import ReactDOM from "react-dom/client";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "./theme/tokens.css";
import "./index.css";
import App from "./App";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

// Optional usage analytics, off unless the build sets VITE_ANALYTICS_SRC. The script honours
// Do Not Track and Global Privacy Control.
const analyticsSrc = import.meta.env.VITE_ANALYTICS_SRC;
if (analyticsSrc) {
  const script = document.createElement("script");
  script.defer = true;
  script.src = analyticsSrc;
  script.dataset.service = "VoiceFlow";
  script.dataset.source = "demo";
  document.head.appendChild(script);
}
