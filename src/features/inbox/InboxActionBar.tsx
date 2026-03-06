import { Button } from "@/components/ui/button";
import { RoleSelectDropdown } from "./RoleSelectDropdown";
import { X } from "lucide-react";
import type { Role } from "@/types";

interface InboxActionBarProps {
  selectedCount: number;
  roles: Role[];
  onAssignRole: (roleId: string) => void;
  onClearSelection: () => void;
}

export function InboxActionBar({
  selectedCount,
  roles,
  onAssignRole,
  onClearSelection,
}: InboxActionBarProps) {
  if (selectedCount === 0) return null;

  return (
    <div className="flex items-center gap-3 rounded-md bg-accent/50 px-3 py-2">
      <span className="text-sm font-medium">
        {selectedCount} selected
      </span>
      <RoleSelectDropdown roles={roles} onSelect={onAssignRole} />
      <Button
        variant="ghost"
        size="icon"
        className="ml-auto h-7 w-7"
        onClick={onClearSelection}
      >
        <X className="h-4 w-4" />
      </Button>
    </div>
  );
}
