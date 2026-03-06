import { useCallback } from "react";
import { Separator } from "@/components/ui/separator";
import { InboxInput } from "@/features/inbox/InboxInput";
import { InboxList } from "@/features/inbox/InboxList";
import { WorkingMemoryEditor } from "@/features/working-memory/WorkingMemoryEditor";
import { useTaskStore } from "@/stores/taskStore";
import { useWorkingMemoryStore } from "@/stores/workingMemoryStore";
import { emitTaskAdded, emitTaskDeleted } from "@/lib/events";

export function InboxPage() {
  const tasks = useTaskStore((s) => s.inboxTasks);
  const addInboxTask = useTaskStore((s) => s.addInboxTask);
  const deleteTask = useTaskStore((s) => s.deleteTask);

  const handleAdd = useCallback(
    async (text: string) => {
      const task = await addInboxTask(text);
      emitTaskAdded({ taskId: task.id, text: task.text });
    },
    [addInboxTask],
  );

  const handleDelete = useCallback(
    async (id: string) => {
      await deleteTask(id);
      emitTaskDeleted({ taskId: id });
    },
    [deleteTask],
  );

  const workingMemory = useWorkingMemoryStore((s) => s.content);
  const updateWorkingMemory = useWorkingMemoryStore((s) => s.updateContent);

  return (
    <div className="flex h-full">
      {/* Left: Inbox list */}
      <div className="flex min-h-0 flex-1 flex-col gap-3 p-4 overflow-hidden">
        <h2 className="text-lg font-semibold">Inbox</h2>
        <InboxInput onAdd={handleAdd} />
        <InboxList
          tasks={tasks}
          onDelete={handleDelete}
        />
      </div>

      <Separator orientation="vertical" />

      {/* Right: Working Memory */}
      <div className="flex w-80 flex-col p-4">
        <WorkingMemoryEditor
          initialContent={workingMemory}
          onChange={updateWorkingMemory}
        />
      </div>
    </div>
  );
}
