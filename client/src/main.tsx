import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { Toaster } from "@/components/ui/toaster";

// Check if running in Electron
const isElectron = window.navigator.userAgent.toLowerCase().includes('electron');

// You can use this flag to conditionally render Electron-specific features
if (isElectron) {
  console.log('Running in Electron');
}

createRoot(document.getElementById("root")!).render(
  <>
    <App />
    <Toaster />
  </>
);
