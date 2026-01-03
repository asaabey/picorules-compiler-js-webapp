'use client';

import { useState } from 'react';
import { FileCode, Plus, Trash2, ToggleLeft, ToggleRight, Loader2 } from 'lucide-react';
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
import { useEditorStore, type Rule } from '@/stores/editor-store';

export function RuleList() {
  const {
    currentWorkspace,
    rules,
    currentRule,
    setCurrentRule,
    createRuleAsync,
    updateRuleAsync,
    deleteRuleAsync,
  } = useEditorStore();

  const [isCreating, setIsCreating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newRuleName, setNewRuleName] = useState('');

  const workspaceRules = rules.filter((r) => r.workspaceId === currentWorkspace?.id);

  const handleCreateRule = async () => {
    if (!newRuleName.trim() || !currentWorkspace) return;

    setIsSubmitting(true);
    try {
      const rule = await createRuleAsync(currentWorkspace.id, newRuleName, getDefaultRuleCode(newRuleName));
      setNewRuleName('');
      setIsCreating(false);
      setCurrentRule(rule);
    } catch (error) {
      console.error('Failed to create rule:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteRule = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this rule?')) return;
    try {
      await deleteRuleAsync(id);
    } catch (error) {
      console.error('Failed to delete rule:', error);
    }
  };

  const handleToggleActive = async (rule: Rule, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await updateRuleAsync(rule.id, { isActive: !rule.isActive });
    } catch (error) {
      console.error('Failed to toggle rule:', error);
    }
  };

  if (!currentWorkspace) {
    return (
      <div className="h-full flex items-center justify-center p-4 text-sm text-muted-foreground text-center">
        Select a workspace to view rules
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex items-center justify-between p-4 border-b shrink-0">
        <h2 className="font-semibold">Rules</h2>
        <Dialog open={isCreating} onOpenChange={setIsCreating}>
          <DialogTrigger asChild>
            <Button variant="ghost" size="icon">
              <Plus className="h-4 w-4" />
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Rule</DialogTitle>
              <DialogDescription>
                Create a new Picorules ruleblock in this workspace.
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <Input
                placeholder="Rule name (e.g., ckd_diagnostics)"
                value={newRuleName}
                onChange={(e) => setNewRuleName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleCreateRule()}
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreating(false)} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button onClick={handleCreateRule} disabled={isSubmitting}>
                {isSubmitting ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Creating...</> : 'Create'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex-1 overflow-auto p-2 min-h-0">
        {workspaceRules.length === 0 ? (
          <div className="text-sm text-muted-foreground p-4 text-center">
            No rules in this workspace. Create one to get started.
          </div>
        ) : (
          <div className="space-y-1">
            {workspaceRules.map((rule) => (
              <div
                key={rule.id}
                className={`flex items-center justify-between p-2 rounded-md cursor-pointer hover:bg-accent group ${
                  currentRule?.id === rule.id ? 'bg-accent' : ''
                }`}
                onClick={() => setCurrentRule(rule)}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <FileCode className={`h-4 w-4 flex-shrink-0 ${rule.isActive ? '' : 'opacity-50'}`} />
                  <span className={`truncate text-sm ${rule.isActive ? '' : 'opacity-50'}`}>
                    {rule.name}
                  </span>
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    onClick={(e) => handleToggleActive(rule, e)}
                    title={rule.isActive ? 'Disable rule' : 'Enable rule'}
                  >
                    {rule.isActive ? (
                      <ToggleRight className="h-3 w-3" />
                    ) : (
                      <ToggleLeft className="h-3 w-3" />
                    )}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    onClick={(e) => handleDeleteRule(rule.id, e)}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function getDefaultRuleCode(name: string): string {
  return `#define_ruleblock(${name}, {
    description: "Description of ${name}",
    is_active: 2,
    version: "1.0.0",
    target_table: "rout_${name}",
    environment: "DEV"
});

// Add your rules here
// Example:
// var_name => eadv.lab_bld_haemoglobin.val.last();
`;
}
