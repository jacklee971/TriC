import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ArrowRightToLine } from "lucide-react";
import type { Role } from "@/types";

interface RoleSelectDropdownProps {
  roles: Role[];
  onSelect: (roleId: string) => void;
}

export function RoleSelectDropdown({ roles, onSelect }: RoleSelectDropdownProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5 text-xs">
          <ArrowRightToLine className="h-3.5 w-3.5" />
          Assign role
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {roles.map((role) => (
          <DropdownMenuItem key={role.id} onClick={() => onSelect(role.id)}>
            <span
              className="mr-2 h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: role.color }}
            />
            {role.name}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
