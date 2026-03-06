import { useState } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useRoleStore } from "@/stores/roleStore";
import type { Role } from "@/types";

interface RoleTabBarProps {
  roles: Role[];
  activeRoleId: string;
  onRoleChange: (roleId: string) => void;
}

const ROLE_COLORS = [
  "#3B82F6", "#22C55E", "#F97316", "#EF4444", "#8B5CF6",
  "#EC4899", "#14B8A6", "#F59E0B", "#6366F1", "#06B6D4",
];

export function RoleTabBar({ roles, activeRoleId, onRoleChange }: RoleTabBarProps) {
  const addRole = useRoleStore((s) => s.addRole);
  const updateRole = useRoleStore((s) => s.updateRole);
  const deleteRole = useRoleStore((s) => s.deleteRole);

  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [formName, setFormName] = useState("");
  const [formColor, setFormColor] = useState(ROLE_COLORS[0] ?? "#3B82F6");

  const handleAddRole = async () => {
    if (!formName.trim()) return;
    await addRole(formName.trim(), formColor);
    setFormName("");
    setFormColor(ROLE_COLORS[0] ?? "#3B82F6");
    setAddDialogOpen(false);
  };

  const handleEditRole = async () => {
    if (!editingRole || !formName.trim()) return;
    await updateRole(editingRole.id, formName.trim(), formColor);
    setEditingRole(null);
    setFormName("");
  };

  const handleDeleteRole = async (targetId: string) => {
    await deleteRole(targetId);
    // If deleted role was active, switch to first remaining
    if (activeRoleId === targetId && roles.length > 1) {
      const remaining = roles.find((r) => r.id !== targetId);
      if (remaining) onRoleChange(remaining.id);
    }
  };

  const openEditDialog = (role: Role) => {
    setEditingRole(role);
    setFormName(role.name);
    setFormColor(role.color);
  };

  return (
    <>
      <div className="flex items-center gap-2">
        <Tabs
          value={activeRoleId}
          onValueChange={onRoleChange}
        >
          <TabsList className="h-9">
            {roles.map((role) => (
              <div key={role.id} className="group relative flex items-center">
                <TabsTrigger
                  value={role.id}
                  className="gap-1.5 pr-7 text-xs"
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: role.color }}
                  />
                  {role.name}
                </TabsTrigger>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute right-0.5 h-5 w-5 opacity-0 transition-opacity group-hover:opacity-100"
                    >
                      <MoreHorizontal className="h-3 w-3" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start">
                    <DropdownMenuItem onClick={() => openEditDialog(role)}>
                      <Pencil className="mr-2 h-3.5 w-3.5" />
                      Edit
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className="text-destructive"
                      onClick={() => handleDeleteRole(role.id)}
                    >
                      <Trash2 className="mr-2 h-3.5 w-3.5" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ))}
          </TabsList>
        </Tabs>

        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => {
            setFormName("");
            setFormColor(ROLE_COLORS[roles.length % ROLE_COLORS.length] ?? "#3B82F6");
            setAddDialogOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
        </Button>

        {roles.length >= 5 && (
          <span className="text-xs text-muted-foreground">
            3~5 roles recommended
          </span>
        )}
      </div>

      {/* Add Role Dialog */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Add Role</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="role-name">Name</Label>
              <Input
                id="role-name"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="e.g. Work, Side Project"
                onKeyDown={(e) => e.key === "Enter" && handleAddRole()}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label>Color</Label>
              <div className="flex gap-2">
                {ROLE_COLORS.map((color) => (
                  <button
                    key={color}
                    className="h-6 w-6 rounded-full border-2 transition-transform hover:scale-110"
                    style={{
                      backgroundColor: color,
                      borderColor: formColor === color ? "white" : "transparent",
                      boxShadow: formColor === color ? `0 0 0 2px ${color}` : "none",
                    }}
                    onClick={() => setFormColor(color)}
                  />
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleAddRole} disabled={!formName.trim()}>
              Add
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Role Dialog */}
      <Dialog open={editingRole !== null} onOpenChange={(open) => !open && setEditingRole(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Edit Role</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="edit-role-name">Name</Label>
              <Input
                id="edit-role-name"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleEditRole()}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label>Color</Label>
              <div className="flex gap-2">
                {ROLE_COLORS.map((color) => (
                  <button
                    key={color}
                    className="h-6 w-6 rounded-full border-2 transition-transform hover:scale-110"
                    style={{
                      backgroundColor: color,
                      borderColor: formColor === color ? "white" : "transparent",
                      boxShadow: formColor === color ? `0 0 0 2px ${color}` : "none",
                    }}
                    onClick={() => setFormColor(color)}
                  />
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleEditRole} disabled={!formName.trim()}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
