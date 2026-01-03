'use client';

import { useState } from 'react';
import { FolderOpen, Plus, Trash2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useEditorStore, type Workspace } from '@/stores/editor-store';

interface WorkspaceListProps {
  onSelectWorkspace?: (workspace: Workspace) => void;
}

export function WorkspaceList({ onSelectWorkspace }: WorkspaceListProps) {
  const { workspaces, currentWorkspace, setCurrentWorkspace, createWorkspaceAsync, deleteWorkspaceAsync, isLoading } = useEditorStore();
  const [isCreating, setIsCreating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newWorkspaceName, setNewWorkspaceName] = useState('');

  const handleCreateWorkspace = async () => {
    if (!newWorkspaceName.trim()) return;

    setIsSubmitting(true);
    try {
      const workspace = await createWorkspaceAsync(newWorkspaceName);
      setNewWorkspaceName('');
      setIsCreating(false);
      setCurrentWorkspace(workspace);
    } catch (error) {
      console.error('Failed to create workspace:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteWorkspace = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this workspace?')) return;
    try {
      await deleteWorkspaceAsync(id);
    } catch (error) {
      console.error('Failed to delete workspace:', error);
    }
  };

  const handleSelectWorkspace = (workspace: Workspace) => {
    setCurrentWorkspace(workspace);
    onSelectWorkspace?.(workspace);
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex items-center justify-between p-4 border-b shrink-0">
        <h2 className="font-semibold">Workspaces</h2>
        <Dialog open={isCreating} onOpenChange={setIsCreating}>
          <DialogTrigger asChild>
            <Button variant="ghost" size="icon">
              <Plus className="h-4 w-4" />
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Workspace</DialogTitle>
              <DialogDescription>
                Create a new workspace to organize your rules.
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <Input
                placeholder="Workspace name"
                value={newWorkspaceName}
                onChange={(e) => setNewWorkspaceName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleCreateWorkspace()}
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreating(false)} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button onClick={handleCreateWorkspace} disabled={isSubmitting}>
                {isSubmitting ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Creating...</> : 'Create'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex-1 overflow-auto p-2 min-h-0">
        {workspaces.length === 0 ? (
          <div className="text-sm text-muted-foreground p-4 text-center">
            No workspaces yet. Create one to get started.
          </div>
        ) : (
          <div className="space-y-1">
            {workspaces.map((workspace) => (
              <div
                key={workspace.id}
                className={`flex items-center justify-between p-2 rounded-md cursor-pointer hover:bg-accent group ${
                  currentWorkspace?.id === workspace.id ? 'bg-accent' : ''
                }`}
                onClick={() => handleSelectWorkspace(workspace)}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <FolderOpen className="h-4 w-4 flex-shrink-0" />
                  <span className="truncate text-sm">{workspace.name}</span>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 opacity-0 group-hover:opacity-100"
                  onClick={(e) => handleDeleteWorkspace(workspace.id, e)}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
