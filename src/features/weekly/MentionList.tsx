import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useState,
} from "react";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";

export interface MentionListItem {
  id: string;
  label: string;
}

interface MentionListProps {
  items: MentionListItem[];
  command: (item: MentionListItem) => void;
}

export interface MentionListRef {
  onKeyDown: (props: { event: KeyboardEvent }) => boolean;
}

export const MentionList = forwardRef<MentionListRef, MentionListProps>(
  ({ items, command }, ref) => {
    const [selectedIndex, setSelectedIndex] = useState(0);

    useEffect(() => {
      setSelectedIndex(0);
    }, [items]);

    useImperativeHandle(ref, () => ({
      onKeyDown: ({ event }: { event: KeyboardEvent }) => {
        if (event.key === "ArrowUp") {
          setSelectedIndex((prev) => (prev + items.length - 1) % items.length);
          return true;
        }
        if (event.key === "ArrowDown") {
          setSelectedIndex((prev) => (prev + 1) % items.length);
          return true;
        }
        if (event.key === "Enter") {
          if (items[selectedIndex]) {
            command(items[selectedIndex]);
          }
          return true;
        }
        return false;
      },
    }));

    if (items.length === 0) {
      return (
        <Card className="p-2 text-sm text-muted-foreground shadow-lg">
          No tasks found
        </Card>
      );
    }

    return (
      <Card className="w-64 overflow-hidden p-1 shadow-lg">
        <ScrollArea className="max-h-48">
          <div className="flex flex-col gap-0.5">
            {items.map((item, index) => (
              <button
                key={item.id}
                className={`rounded-sm px-2 py-1.5 text-left text-sm transition-colors ${
                  index === selectedIndex
                    ? "bg-accent text-accent-foreground"
                    : "hover:bg-accent/50"
                }`}
                onClick={() => command(item)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </ScrollArea>
      </Card>
    );
  },
);

MentionList.displayName = "MentionList";
