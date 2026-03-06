import { useEffect, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Clock, Target, Pencil, Trash2, X, Plus } from "lucide-react";
import { taskMentionQueries } from "@/lib/database";
import { useTaskStore } from "@/stores/taskStore";
import { TaskNoteDialog } from "@/features/inbox/TaskNoteDialog";
import { useRoleStore } from "@/stores/roleStore";
import { format, parseISO } from "date-fns";
import type { Task, QuarterGoal, ColumnStatus, TaskMention } from "@/types";

const COLUMN_LABELS: Record<ColumnStatus, string> = {
  to_be_processed: "To be processed",
  waiting: "Waiting",
  in_progress: "In progress",
  done: "Done",
};

interface KanbanCardDetailProps {
  task: Task | null;
  quarterGoal?: QuarterGoal;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function KanbanCardDetail({
  task,
  quarterGoal,
  open,
  onOpenChange,
}: KanbanCardDetailProps) {
  const [mentions, setMentions] = useState<(TaskMention & { weekStart: string })[]>([]);
  const [isEditingText, setIsEditingText] = useState(false);
  const [editText, setEditText] = useState("");
  const [isEditingMin, setIsEditingMin] = useState(false);
  const [editMin, setEditMin] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [lightboxUri, setLightboxUri] = useState<string | null>(null);
  const [noteDialogOpen, setNoteDialogOpen] = useState(false);

  const roles = useRoleStore((s) => s.roles);
  const updateTaskText = useTaskStore((s) => s.updateTaskText);
  const updateEstimatedMin = useTaskStore((s) => s.updateEstimatedMin);
  const deleteTask = useTaskStore((s) => s.deleteTask);
  const changeTaskRole = useTaskStore((s) => s.changeTaskRole);

  // Reset all editing states when task or dialog changes
  useEffect(() => {
    if (task && open) {
      taskMentionQueries.getByTask(task.id).then(setMentions);
      setIsEditingText(false);
      setIsEditingMin(false);
      setConfirmDelete(false);
      setLightboxUri(null);
    } else {
      setMentions([]);
      setLightboxUri(null);
    }
  }, [task, open]);

  const handleSaveText = useCallback(() => {
    if (!task) return;
    const trimmed = editText.trim();
    if (trimmed && trimmed !== task.text) {
      updateTaskText(task.id, trimmed);
    }
    setIsEditingText(false);
  }, [task, editText, updateTaskText]);

  const handleSaveMin = useCallback(() => {
    if (!task) return;
    const val = editMin.trim() ? parseInt(editMin, 10) : null;
    if (val !== task.estimatedMin) {
      updateEstimatedMin(task.id, val && !isNaN(val) ? val : null);
    }
    setIsEditingMin(false);
  }, [task, editMin, updateEstimatedMin]);

  const handleDelete = useCallback(async () => {
    if (!task) return;
    await deleteTask(task.id);
    onOpenChange(false);
  }, [task, deleteTask, onOpenChange]);

  const handleRoleChange = useCallback((roleId: string) => {
    if (!task || roleId === task.roleId) return;
    changeTaskRole(task.id, roleId);
  }, [task, changeTaskRole]);

  // Close lightbox when dialog closes
  const handleOpenChange = useCallback((nextOpen: boolean) => {
    if (!nextOpen) setLightboxUri(null);
    onOpenChange(nextOpen);
  }, [onOpenChange]);

  if (!task) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent
          className="sm:max-w-md"
          onPointerDownOutside={(e) => { if (lightboxUri) e.preventDefault(); }}
          onInteractOutside={(e) => { if (lightboxUri) e.preventDefault(); }}
        >
          <DialogHeader>
            {isEditingText ? (
              <Input
                className="text-base font-semibold"
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                onBlur={handleSaveText}
                onKeyDown={(e) => e.key === "Enter" && handleSaveText()}
                autoFocus
              />
            ) : (
              <DialogTitle className="flex items-center gap-2">
                <span className="flex-1">{task.text}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="mr-6 h-6 w-6 shrink-0"
                  onClick={() => {
                    setEditText(task.text);
                    setIsEditingText(true);
                  }}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
              </DialogTitle>
            )}
          </DialogHeader>

          <div className="flex flex-col gap-4">
            {/* Status & Estimate */}
            <div className="flex items-center gap-3">
              {task.columnStatus && (
                <Badge variant="secondary">
                  {COLUMN_LABELS[task.columnStatus]}
                </Badge>
              )}
              {isEditingMin ? (
                <Input
                  className="h-7 w-20 text-xs"
                  type="number"
                  value={editMin}
                  onChange={(e) => setEditMin(e.target.value)}
                  onBlur={handleSaveMin}
                  onKeyDown={(e) => e.key === "Enter" && handleSaveMin()}
                  placeholder="min"
                  autoFocus
                />
              ) : (
                <span
                  className="flex cursor-pointer items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
                  onClick={() => {
                    setEditMin(task.estimatedMin != null ? String(task.estimatedMin) : "");
                    setIsEditingMin(true);
                  }}
                >
                  <Clock className="h-3.5 w-3.5" />
                  {task.estimatedMin != null && `${task.estimatedMin}min`}
                </span>
              )}
            </div>

            {/* Role selector */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">Role:</span>
              <Select value={task.roleId ?? ""} onValueChange={handleRoleChange}>
                <SelectTrigger className="h-7 w-40 text-xs">
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  {roles.map((role) => (
                    <SelectItem key={role.id} value={role.id}>
                      <span className="flex items-center gap-2">
                        <span
                          className="inline-block h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: role.color }}
                        />
                        {role.name}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Quarter Goal */}
            {quarterGoal && (
              <>
                <Separator />
                <div className="flex items-center gap-2">
                  <Target className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{quarterGoal.title}</span>
                </div>
              </>
            )}

            {/* Notes */}
            <Separator />
            <div>
              <div className="mb-1 flex items-center justify-between">
                <p className="text-xs font-medium text-muted-foreground">
                  Notes
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 gap-1 px-2 text-xs"
                  onClick={() => setNoteDialogOpen(true)}
                >
                  {task.notes ? (
                    <><Pencil className="h-3 w-3" /> Edit</>
                  ) : (
                    <><Plus className="h-3 w-3" /> Add</>
                  )}
                </Button>
              </div>
              {task.notes ? (
                <div className="whitespace-pre-wrap text-sm">
                  {task.notes.split(/(!\[.*?\]\(data:image\/[^)]+\))/g).map((part, i) => {
                    const match = part.match(/!\[.*?\]\((data:image\/[^)]+)\)/);
                    if (match?.[1]) {
                      const uri = match[1];
                      return (
                        <img
                          key={i}
                          src={uri}
                          alt="attached"
                          className="mt-1 max-h-32 max-w-full cursor-pointer rounded border object-contain"
                          onClick={() => setLightboxUri(uri)}
                        />
                      );
                    }
                    return part ? <span key={i}>{part}</span> : null;
                  })}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No notes yet</p>
              )}
            </div>

            {/* Weekly mentions */}
            <Separator />
            <div>
              <p className="mb-1 text-xs font-medium text-muted-foreground">
                Weekly mentions
              </p>
              {mentions.length > 0 ? (
                <div className="flex flex-col gap-1">
                  {mentions.map((m) => (
                    <span
                      key={m.id}
                      className="text-sm text-primary"
                    >
                      {format(parseISO(m.weekStart), "yyyy-MM-dd")} Weekly plan
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No weekly mentions yet
                </p>
              )}
            </div>

            {/* Delete */}
            <Separator />
            {confirmDelete ? (
              <div className="flex items-center gap-2">
                <span className="text-sm text-destructive">Delete this task?</span>
                <Button variant="destructive" size="sm" onClick={handleDelete}>
                  Confirm
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>
                  Cancel
                </Button>
              </div>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                className="w-fit gap-1.5 text-destructive hover:text-destructive"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete task
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Note editor dialog */}
      <TaskNoteDialog
        task={task}
        open={noteDialogOpen}
        onOpenChange={setNoteDialogOpen}
      />

      {/* Image lightbox — rendered via portal to be above all dialogs */}
      {lightboxUri && createPortal(
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80"
          onClick={(e) => { e.stopPropagation(); setLightboxUri(null); }}
          onKeyDown={(e) => e.key === "Escape" && setLightboxUri(null)}
          role="dialog"
          tabIndex={-1}
        >
          <img
            src={lightboxUri}
            alt="enlarged"
            className="max-h-[90vh] max-w-[90vw] rounded-lg object-contain"
            onClick={(e) => e.stopPropagation()}
          />
          <button
            type="button"
            className="absolute right-6 top-6 flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-white transition-colors hover:bg-white/40"
            onClick={() => setLightboxUri(null)}
            aria-label="Close"
          >
            <X className="h-6 w-6" />
          </button>
        </div>,
        document.body,
      )}
    </>
  );
}
