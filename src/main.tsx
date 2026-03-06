import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ThemeProvider } from "next-themes";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppShell } from "@/components/layout/AppShell";
import { InboxPopup } from "@/pages/InboxPopup";
import { WmPopup } from "@/pages/WmPopup";
import type { WindowLabel } from "@/types";
import "./index.css";

function getWindowLabel(): WindowLabel {
  try {
    const tauriInternals = (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ as
      | { metadata?: { currentWebview?: { label?: string } } }
      | undefined;
    const label = tauriInternals?.metadata?.currentWebview?.label;
    return (label as WindowLabel) ?? "main";
  } catch {
    return "main";
  }
}

const windowLabel = getWindowLabel();

function App() {
  switch (windowLabel) {
    case "inbox-popup":
      return <InboxPopup />;
    case "wm-popup":
      return <WmPopup />;
    default:
      return <AppShell />;
  }
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider attribute="class" defaultTheme="system" storageKey="tric-theme">
      <TooltipProvider>
        <App />
      </TooltipProvider>
    </ThemeProvider>
  </StrictMode>,
);
