import { ReactRenderer } from "@tiptap/react";
import type { SuggestionOptions, SuggestionProps } from "@tiptap/suggestion";
import { MentionList, type MentionListRef, type MentionListItem } from "./MentionList";
import { useTaskStore } from "@/stores/taskStore";

type SuggestionConfig = Omit<SuggestionOptions<MentionListItem>, "editor">;

export const mentionSuggestion: SuggestionConfig = {
  items: ({ query }): MentionListItem[] => {
    const kanbanTasks = useTaskStore.getState().kanbanTasks;
    const lowerQuery = query.toLowerCase();
    return kanbanTasks
      .filter((t) => t.text.toLowerCase().includes(lowerQuery))
      .slice(0, 8)
      .map((t) => ({ id: t.id, label: t.text }));
  },

  render: () => {
    let component: ReactRenderer<MentionListRef> | null = null;
    let popup: HTMLDivElement | null = null;

    return {
      onStart: (props: SuggestionProps<MentionListItem>) => {
        component = new ReactRenderer(MentionList, {
          props: {
            items: props.items,
            command: props.command,
          },
          editor: props.editor,
        });

        popup = document.createElement("div");
        popup.style.position = "absolute";
        popup.style.zIndex = "50";
        popup.appendChild(component.element);
        document.body.appendChild(popup);

        updatePosition(props, popup);
      },

      onUpdate: (props: SuggestionProps<MentionListItem>) => {
        component?.updateProps({
          items: props.items,
          command: props.command,
        });

        if (popup) {
          updatePosition(props, popup);
        }
      },

      onKeyDown: (props: { event: KeyboardEvent }) => {
        if (props.event.key === "Escape") {
          popup?.remove();
          component?.destroy();
          popup = null;
          component = null;
          return true;
        }
        return component?.ref?.onKeyDown(props) ?? false;
      },

      onExit: () => {
        popup?.remove();
        component?.destroy();
        popup = null;
        component = null;
      },
    };
  },
};

function updatePosition(
  props: SuggestionProps<MentionListItem>,
  popup: HTMLDivElement,
) {
  const { clientRect } = props;
  if (!clientRect) return;
  const rect = typeof clientRect === "function" ? clientRect() : clientRect;
  if (!rect) return;
  popup.style.left = `${rect.left}px`;
  popup.style.top = `${rect.bottom + 4}px`;
}
