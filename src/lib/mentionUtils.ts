import type { JSONContent } from "@tiptap/react";

/**
 * Extract task IDs from Tiptap JSON content by finding mention nodes.
 */
export function extractMentionTaskIds(doc: JSONContent): string[] {
  const ids = new Set<string>();

  function walk(node: JSONContent) {
    if (node.type === "mention" && node.attrs?.id) {
      ids.add(node.attrs.id as string);
    }
    if (node.content) {
      for (const child of node.content) {
        walk(child);
      }
    }
  }

  walk(doc);
  return Array.from(ids);
}
