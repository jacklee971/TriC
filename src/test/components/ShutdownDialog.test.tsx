import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { ShutdownDialog } from "@/features/shutdown/ShutdownDialog";
import { useAppStore } from "@/stores/appStore";
import { useTaskStore } from "@/stores/taskStore";
import { useWorkingMemoryStore } from "@/stores/workingMemoryStore";

// Mock database
vi.mock("@/lib/database", () => ({
  taskQueries: {
    getInboxTasks: vi.fn().mockResolvedValue([]),
    getAllKanbanTasks: vi.fn().mockResolvedValue([]),
  },
  timeBlockQueries: {
    getByDate: vi.fn().mockResolvedValue([]),
  },
  shutdownLogQueries: {
    create: vi.fn().mockResolvedValue({ id: "test" }),
    getByDate: vi.fn().mockResolvedValue(null),
  },
}));

describe("ShutdownDialog", () => {
  beforeEach(() => {
    useAppStore.setState({ isShutdownDialogOpen: false });
    useTaskStore.setState({ inboxTasks: [], kanbanTasks: [] });
    useWorkingMemoryStore.setState({ content: "" });
  });

  it("does not render when closed", () => {
    render(<ShutdownDialog />);
    expect(screen.queryByText("Shutdown Routine")).not.toBeInTheDocument();
  });

  it("renders when open", () => {
    useAppStore.setState({ isShutdownDialogOpen: true });
    render(<ShutdownDialog />);
    expect(screen.getByText("Shutdown Routine")).toBeInTheDocument();
    expect(screen.getByText("Inbox cleared")).toBeInTheDocument();
    expect(screen.getByText("Tomorrow planned")).toBeInTheDocument();
    expect(screen.getByText("Working memory cleared")).toBeInTheDocument();
  });

  it("auto-checks inbox cleared when no unprocessed tasks", () => {
    useAppStore.setState({ isShutdownDialogOpen: true });
    useTaskStore.setState({ inboxTasks: [] });
    render(<ShutdownDialog />);
    expect(screen.getByText("Auto-verified")).toBeInTheDocument();
  });
});
