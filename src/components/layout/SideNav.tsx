import { useAppStore } from "@/stores/appStore";
import { useTheme } from "next-themes";
import type { ActiveTab } from "@/types";
import { cn } from "@/lib/utils";
import { Inbox, LayoutGrid, Power, Settings, Moon, Sun } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { LucideIcon } from "lucide-react";

const navItems: { tab: ActiveTab; label: string; icon: LucideIcon }[] = [
  { tab: "inbox", label: "Inbox", icon: Inbox },
  { tab: "board", label: "Board", icon: LayoutGrid },
];

export function SideNav() {
  const activeTab = useAppStore((s) => s.activeTab);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const setShutdownDialogOpen = useAppStore((s) => s.setShutdownDialogOpen);
  const setSettingsOpen = useAppStore((s) => s.setSettingsOpen);
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  return (
    <nav className="flex w-16 flex-col items-center gap-1 border-r border-border bg-muted/30 pt-4">
      {navItems.map(({ tab, label, icon: Icon }) => (
        <Tooltip key={tab}>
          <TooltipTrigger asChild>
            <button
              onClick={() => setActiveTab(tab)}
              className={cn(
                "flex h-12 w-12 flex-col items-center justify-center rounded-lg text-xs transition-colors",
                activeTab === tab
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
              )}
              aria-label={label}
              aria-current={activeTab === tab ? "page" : undefined}
            >
              <Icon className="h-5 w-5" />
              <span className="mt-0.5">{label}</span>
            </button>
          </TooltipTrigger>
          <TooltipContent side="right">{label}</TooltipContent>
        </Tooltip>
      ))}

      {/* Bottom buttons: Theme + Settings + Shutdown */}
      <div className="mt-auto flex flex-col items-center gap-1 pb-4">
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={() => setTheme(isDark ? "light" : "dark")}
              className="flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </TooltipTrigger>
          <TooltipContent side="right">
            {isDark ? "Light mode" : "Dark mode"}
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={() => setSettingsOpen(true)}
              className="flex h-12 w-12 flex-col items-center justify-center rounded-lg text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
              aria-label="Settings"
            >
              <Settings className="h-5 w-5" />
              <span className="mt-0.5">Settings</span>
            </button>
          </TooltipTrigger>
          <TooltipContent side="right">Settings</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={() => setShutdownDialogOpen(true)}
              className="flex h-12 w-12 flex-col items-center justify-center rounded-lg text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
              aria-label="Shutdown"
            >
              <Power className="h-5 w-5" />
              <span className="mt-0.5">Shutdown</span>
            </button>
          </TooltipTrigger>
          <TooltipContent side="right">Shutdown Routine</TooltipContent>
        </Tooltip>
      </div>
    </nav>
  );
}
