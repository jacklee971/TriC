import { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ImagePlus, X } from "lucide-react";
import { useTaskStore } from "@/stores/taskStore";
import type { Task } from "@/types";

const IMAGE_REGEX = /!\[.*?\]\(data:image\/[^)]+\)/g;

/** Extract text-only content (no image markdown) and image data URIs from notes */
function parseNotes(raw: string): { textOnly: string; images: string[] } {
  const images: string[] = [];
  const textOnly = raw.replace(IMAGE_REGEX, (match) => {
    const uriMatch = match.match(/!\[.*?\]\((data:image\/[^)]+)\)/);
    if (uriMatch?.[1]) images.push(uriMatch[1]);
    return "";
  }).replace(/\n{3,}/g, "\n\n").trim();
  return { textOnly, images };
}

/** Combine text and images back into markdown format for storage */
function combineNotes(textOnly: string, images: string[]): string {
  const parts: string[] = [];
  const trimmed = textOnly.trim();
  if (trimmed) parts.push(trimmed);
  for (const uri of images) {
    parts.push(`![image](${uri})`);
  }
  return parts.join("\n");
}

interface TaskNoteDialogProps {
  task: Task | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TaskNoteDialog({
  task,
  open,
  onOpenChange,
}: TaskNoteDialogProps) {
  const [textOnly, setTextOnly] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [lightboxUri, setLightboxUri] = useState<string | null>(null);
  const updateTaskNotes = useTaskStore((s) => s.updateTaskNotes);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Reset state when task/dialog changes
  useEffect(() => {
    if (task && open) {
      const parsed = parseNotes(task.notes ?? "");
      setTextOnly(parsed.textOnly);
      setImages(parsed.images);
      setLightboxUri(null);
    } else {
      setLightboxUri(null);
    }
  }, [task, open]);

  const handleSave = useCallback(async () => {
    if (!task) return;
    const combined = combineNotes(textOnly, images);
    const value = combined.trim() || null;
    await updateTaskNotes(task.id, value);
    onOpenChange(false);
  }, [task, textOnly, images, updateTaskNotes, onOpenChange]);

  const addImage = useCallback((dataUri: string) => {
    setImages((prev) => [...prev, dataUri]);
  }, []);

  const removeImage = useCallback((index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const handlePaste = useCallback(
    (e: React.ClipboardEvent) => {
      const items = e.clipboardData.items;
      for (const item of items) {
        if (item.type.startsWith("image/")) {
          e.preventDefault();
          const file = item.getAsFile();
          if (!file) continue;
          const reader = new FileReader();
          reader.onload = () => {
            const result = reader.result as string;
            addImage(result);
          };
          reader.readAsDataURL(file);
          break;
        }
      }
    },
    [addImage],
  );

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file || !file.type.startsWith("image/")) return;
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        addImage(result);
      };
      reader.readAsDataURL(file);
      // Reset input so same file can be selected again
      e.target.value = "";
    },
    [addImage],
  );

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
          className="flex max-h-[80vh] flex-col sm:max-w-lg"
          onPointerDownOutside={(e) => { if (lightboxUri) e.preventDefault(); }}
          onInteractOutside={(e) => { if (lightboxUri) e.preventDefault(); }}
        >
          <DialogHeader>
            <DialogTitle className="truncate">{task.text}</DialogTitle>
          </DialogHeader>

          <div className="flex flex-1 flex-col gap-3 overflow-y-auto">
            <Textarea
              ref={textareaRef}
              value={textOnly}
              onChange={(e) => setTextOnly(e.target.value)}
              onPaste={handlePaste}
              placeholder="Add notes... (Ctrl+V to paste images)"
              className="min-h-[120px] text-sm"
            />

            {/* Image previews with delete button */}
            {images.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {images.map((uri, i) => (
                  <div key={i} className="group relative">
                    <img
                      src={uri}
                      alt="attached"
                      className="max-h-32 max-w-full cursor-pointer rounded border object-contain"
                      onClick={() => setLightboxUri(uri)}
                    />
                    <button
                      type="button"
                      className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-destructive-foreground opacity-0 transition-opacity group-hover:opacity-100"
                      onClick={() => removeImage(i)}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <DialogFooter className="flex-row items-center justify-between gap-2 sm:justify-between">
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileSelect}
              />
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={() => fileInputRef.current?.click()}
              >
                <ImagePlus className="h-4 w-4" />
                Attach image
              </Button>
            </div>
            <Button onClick={handleSave}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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
