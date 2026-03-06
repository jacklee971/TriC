import { Textarea } from "@/components/ui/textarea";

interface WorkingMemoryEditorProps {
  initialContent: string;
  onChange: (content: string) => void;
}

export function WorkingMemoryEditor({
  initialContent,
  onChange,
}: WorkingMemoryEditorProps) {
  return (
    <div className="flex h-full flex-col">
      <h2 className="mb-3 text-sm font-semibold text-foreground">
        Working Memory
      </h2>
      <Textarea
        value={initialContent}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Write freely..."
        className="flex-1 resize-none text-sm"
      />
    </div>
  );
}
