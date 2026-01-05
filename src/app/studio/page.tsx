'use client';

import { useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Save, Play, Wand2, LogOut, Code, RotateCcw, BookOpen } from 'lucide-react';
import { signOut } from 'next-auth/react';
import { ThemeToggle } from '@/components/theme-toggle';
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from '@/components/ui/resizable';
import { WorkspaceList } from '@/components/workspace/workspace-list';
import { RuleList } from '@/components/workspace/rule-list';
import { RuleEditor } from '@/components/editor/rule-editor';
import { ResultsPanel } from '@/components/results/results-panel';
import { useEditorStore } from '@/stores/editor-store';
import { generateMockDataForRules } from '@/lib/mocker';
import { compileRules } from '@/lib/compiler';
import Image from 'next/image';
import buildVersion from '../../../build-version.json';
import { AboutDialog } from '@/components/about-dialog';

export default function StudioPage() {
  const {
    currentWorkspace,
    currentRule,
    rules,
    code,
    setMockDataPreview,
    setIsExecuting,
    setExecutionResults,
    setCompiledSql,
    setCompileErrors,
    setCurrentRule,
    setCode,
    updateRuleAsync,
    isExecuting,
    isSaving,
    fetchData,
  } = useEditorStore();

  // Fetch data from API on mount
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSave = useCallback(async () => {
    if (!currentRule || !code) return;
    try {
      await updateRuleAsync(currentRule.id, { code });
    } catch (error) {
      console.error('Failed to save:', error);
    }
  }, [currentRule, code, updateRuleAsync]);

  const handleGenerateMock = useCallback(() => {
    // Use the current rule being edited (with unsaved changes from `code`)
    if (!currentRule) {
      setExecutionResults([{
        ruleId: 'info',
        ruleName: 'Info',
        success: false,
        error: 'Please select a rule first.',
      }]);
      return;
    }

    if (!code || code.trim().length === 0) {
      setExecutionResults([{
        ruleId: 'info',
        ruleName: 'Info',
        success: false,
        error: 'No code to generate mock data from.',
      }]);
      return;
    }

    try {
      // Generate mock data from the current rule's code (including unsaved changes)
      const mockResult = generateMockDataForRules([
        { name: currentRule.name, code: code }
      ]);

      setMockDataPreview({
        eadv: mockResult.eadv.map((row) => ({
          eid: row.eid,
          att: row.att,
          dt: row.dt || '',
          val: row.val,
        })),
        metadata: mockResult.metadata,
      });

      // Show success in results panel
      setExecutionResults([{
        ruleId: 'mock',
        ruleName: `Mock Data for ${currentRule.name}`,
        success: true,
        rowCount: mockResult.eadv.length,
      }]);
    } catch (error) {
      console.error('[GenerateMock] Error:', error);
      setExecutionResults([{
        ruleId: 'error',
        ruleName: 'Error',
        success: false,
        error: error instanceof Error ? error.message : 'Failed to generate mock data',
      }]);
    }
  }, [currentRule, code, setMockDataPreview, setExecutionResults]);

  const handleCompile = useCallback(() => {
    if (!currentRule) {
      setExecutionResults([{
        ruleId: 'info',
        ruleName: 'Info',
        success: false,
        error: 'Please select a rule first.',
      }]);
      return;
    }

    if (!code || code.trim().length === 0) {
      setExecutionResults([{
        ruleId: 'info',
        ruleName: 'Info',
        success: false,
        error: 'No code to compile.',
      }]);
      return;
    }

    try {
      const result = compileRules([{ name: currentRule.name, code: code, isActive: true }]);
      const sqlOutput = result.sql.join('\n\n');
      setCompiledSql(sqlOutput);
      setExecutionResults([{
        ruleId: 'compile',
        ruleName: `Compiled: ${currentRule.name}`,
        success: true,
        sql: sqlOutput,
      }]);
    } catch (error) {
      console.error('[Compile] Error:', error);
      setCompiledSql('');
      setExecutionResults([{
        ruleId: 'error',
        ruleName: 'Compile Error',
        success: false,
        error: error instanceof Error ? error.message : 'Failed to compile',
      }]);
    }
  }, [currentRule, code, setCompiledSql, setExecutionResults]);

  // Execute only the current rule being edited (uses unsaved code from editor)
  const handleExecuteCurrent = useCallback(async () => {
    if (!currentRule) {
      setExecutionResults([{
        ruleId: 'info',
        ruleName: 'Info',
        success: false,
        error: 'Please select a rule first.',
      }]);
      return;
    }

    if (!code || code.trim().length === 0) {
      setExecutionResults([{
        ruleId: 'info',
        ruleName: 'Info',
        success: false,
        error: 'No code to execute.',
      }]);
      return;
    }

    setIsExecuting(true);
    setExecutionResults([]);

    try {
      // Generate mock data for current rule (using editor code, not saved code)
      const mockResult = generateMockDataForRules([
        { name: currentRule.name, code: code }
      ]);

      // Compile the current rule
      const result = compileRules([{ name: currentRule.name, code: code, isActive: true }]);
      const compiledRules = [{
        name: currentRule.name,
        sql: result.sql,
        targetTable: `rout_${currentRule.name.toLowerCase()}`,
      }];

      // Call execute API
      const response = await fetch('/api/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rules: compiledRules,
          mockData: mockResult.eadv.map((row) => ({
            eid: row.eid,
            att: row.att,
            dt: row.dt || null,
            val: row.val,
          })),
        }),
      });

      const data = await response.json();

      if (data.error) {
        setExecutionResults([{
          ruleId: 'error',
          ruleName: 'Error',
          success: false,
          error: data.error,
        }]);
      } else {
        setExecutionResults(data.results);
      }
    } catch (error) {
      setExecutionResults([{
        ruleId: 'error',
        ruleName: 'Error',
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      }]);
    } finally {
      setIsExecuting(false);
    }
  }, [currentRule, code, setIsExecuting, setExecutionResults]);

  // Execute all active rules in the workspace (uses saved code)
  const handleExecuteAll = useCallback(async () => {
    if (!currentWorkspace) return;

    const activeRules = rules.filter((r) => r.workspaceId === currentWorkspace.id && r.isActive);
    if (activeRules.length === 0) {
      setExecutionResults([{
        ruleId: 'info',
        ruleName: 'Info',
        success: false,
        error: 'No active rules to execute.',
      }]);
      return;
    }

    setIsExecuting(true);
    setExecutionResults([]);

    try {
      // Generate mock data
      const mockResult = generateMockDataForRules(
        activeRules.map((r) => ({ name: r.name, code: r.code }))
      );

      // Compile rules
      const compiledRules = activeRules.map((rule) => {
        const result = compileRules([{ name: rule.name, code: rule.code, isActive: true }]);
        return {
          name: rule.name,
          sql: result.sql,  // Keep as array - executeStatements expects string[]
          targetTable: `rout_${rule.name.toLowerCase()}`,
        };
      });

      // Call execute API
      const response = await fetch('/api/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rules: compiledRules,
          mockData: mockResult.eadv.map((row) => ({
            eid: row.eid,
            att: row.att,
            dt: row.dt || null,
            val: row.val,
          })),
        }),
      });

      const data = await response.json();

      if (data.error) {
        setExecutionResults([{
          ruleId: 'error',
          ruleName: 'Error',
          success: false,
          error: data.error,
        }]);
      } else {
        setExecutionResults(data.results);
      }
    } catch (error) {
      setExecutionResults([{
        ruleId: 'error',
        ruleName: 'Error',
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      }]);
    } finally {
      setIsExecuting(false);
    }
  }, [currentWorkspace, rules, setIsExecuting, setExecutionResults]);

  const handleLogout = useCallback(async () => {
    try {
      // Cleanup eadv table before logout
      await fetch('/api/cleanup', { method: 'POST' });
    } catch (error) {
      console.error('Cleanup failed:', error);
    }
    // Sign out regardless of cleanup success
    signOut({ callbackUrl: '/login' });
  }, []);

  const handleClear = useCallback(() => {
    setCurrentRule(null);
    setCode('');
    setCompiledSql('');
    setCompileErrors([]);
    setMockDataPreview(null);
    setExecutionResults([]);
  }, [setCurrentRule, setCode, setCompiledSql, setCompileErrors, setMockDataPreview, setExecutionResults]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault();
        handleSave();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleSave]);

  return (
    <div className="flex h-screen flex-col">
      {/* Header */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b px-4">
        <div className="flex items-center gap-3">
          <Image src="/android-chrome-192x192.png" alt="Picorules" width={28} height={28} className="rounded" />
          <h1 className="text-lg font-semibold">Picorules Studio</h1>
          {currentWorkspace && (
            <span className="text-sm text-muted-foreground">
              / {currentWorkspace.name}
            </span>
          )}
          {currentRule && (
            <span className="text-sm text-muted-foreground">
              / {currentRule.name}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <AboutDialog />
          <Button
            variant="ghost"
            size="sm"
            asChild
            title="Documentation"
          >
            <a href="https://docs.picorules.com" target="_blank" rel="noopener noreferrer">
              <BookOpen className="h-4 w-4" />
            </a>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleClear}
            title="Clear editor and results"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleSave}
            disabled={!currentRule || isSaving}
          >
            <Save className="h-4 w-4 mr-2" />
            {isSaving ? 'Saving...' : 'Save'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleCompile}
            disabled={!currentRule}
          >
            <Code className="h-4 w-4 mr-2" />
            Compile
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleGenerateMock}
            disabled={!currentRule}
          >
            <Wand2 className="h-4 w-4 mr-2" />
            Mock
          </Button>
          <Button
            size="sm"
            onClick={handleExecuteCurrent}
            disabled={!currentRule || isExecuting}
            title="Execute current rule (uses editor code)"
          >
            <Play className="h-4 w-4 mr-2" />
            {isExecuting ? 'Executing...' : 'Run'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExecuteAll}
            disabled={!currentWorkspace || isExecuting}
            title="Execute all active rules in workspace"
          >
            <Play className="h-4 w-4 mr-2" />
            Run All
          </Button>
          <div className="w-px h-6 bg-border mx-1" />
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            title="Logout and clear data"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </header>

      {/* Main content - simple flex layout */}
      <div className="flex flex-1 min-h-0">
        {/* Left sidebar - fixed width */}
        <aside className="w-64 shrink-0 border-r flex flex-col">
          <div className="h-1/3 min-h-0 border-b">
            <WorkspaceList />
          </div>
          <div className="flex-1 min-h-0">
            <RuleList />
          </div>
          <div className="px-3 py-2 text-xs text-muted-foreground border-t">
            Build-{buildVersion.year}-{String(buildVersion.month).padStart(2, '0')}-{buildVersion.build}
          </div>
        </aside>

        {/* Main editor area with resizable panels - horizontal split */}
        <main className="flex-1 min-w-0">
          <ResizablePanelGroup orientation="horizontal" className="h-full">
            <ResizablePanel defaultSize={55} minSize={30}>
              <div className="h-full">
                <RuleEditor />
              </div>
            </ResizablePanel>
            <ResizableHandle withHandle />
            <ResizablePanel defaultSize={45} minSize={20}>
              <div className="h-full">
                <ResultsPanel />
              </div>
            </ResizablePanel>
          </ResizablePanelGroup>
        </main>
      </div>
    </div>
  );
}
