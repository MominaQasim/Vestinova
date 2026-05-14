import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import App from "./App";
import "./index.css";
import { AppSplash } from "./components/AppSplash";

const SPLASH_SESSION_KEY = "vn_splash_seen";

function Root() {
  const [splashVisible, setSplashVisible] = useState(() => {
    try {
      return sessionStorage.getItem(SPLASH_SESSION_KEY) !== "1";
    } catch {
      return true;
    }
  });

  useEffect(() => {
    if (!splashVisible) return;
    const id = window.setTimeout(() => {
      try {
        sessionStorage.setItem(SPLASH_SESSION_KEY, "1");
      } catch {
        /* private mode, etc. */
      }
      setSplashVisible(false);
    }, 380);
    return () => window.clearTimeout(id);
  }, [splashVisible]);

  return (
    <>
      <App />
      <AnimatePresence>{splashVisible ? <AppSplash key="vestinova-splash" /> : null}</AnimatePresence>
    </>
  );
}

createRoot(document.getElementById("root")!).render(<Root />);
