import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Plus } from "lucide-react";

interface InboxInputProps {
  onAdd: (text: string) => void;
}

export function InboxInput({ onAdd }: InboxInputProps) {
  const [text, setText] = useState("");

  const handleSubmit = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setText("");
  };

  return (
    <div className="relative">
      <Plus className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") handleSubmit();
        }}
        placeholder="Add new task... (Enter)"
        className="pl-9"
      />
    </div>
  );
}
