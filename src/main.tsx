import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./style.css";
// Single mount: no duplicate native tool registrations from development StrictMode replay.
createRoot(document.getElementById("root")!).render(<App />);
