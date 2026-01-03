import { create } from 'zustand';
import type { ExecutionResult, MockDataPreview } from '@/types';

// Local types matching database schema
export interface Workspace {
  id: string;
  name: string;
  description?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Rule {
  id: string;
  workspaceId: string;
  name: string;
  code: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// API response types
interface DbWorkspace {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

interface DbRule {
  id: string;
  workspace_id: string;
  user_id: string;
  name: string;
  code: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// Convert DB types to local types
function toWorkspace(db: DbWorkspace): Workspace {
  return {
    id: db.id,
    name: db.name,
    description: db.description,
    createdAt: new Date(db.created_at),
    updatedAt: new Date(db.updated_at),
  };
}

function toRule(db: DbRule): Rule {
  return {
    id: db.id,
    workspaceId: db.workspace_id,
    name: db.name,
    code: db.code,
    isActive: db.is_active,
    createdAt: new Date(db.created_at),
    updatedAt: new Date(db.updated_at),
  };
}

interface EditorState {
  // Workspaces
  workspaces: Workspace[];
  currentWorkspace: Workspace | null;

  // Rules
  rules: Rule[];
  currentRule: Rule | null;

  // Editor state
  code: string;
  compiledSql: string;
  compileErrors: string[];

  // Mock data
  mockDataPreview: MockDataPreview | null;

  // Execution
  isExecuting: boolean;
  executionResults: ExecutionResult[];

  // Loading states
  isLoading: boolean;
  isSaving: boolean;

  // Actions - State setters
  setWorkspaces: (workspaces: Workspace[]) => void;
  setCurrentWorkspace: (workspace: Workspace | null) => void;
  setRules: (rules: Rule[]) => void;
  setCurrentRule: (rule: Rule | null) => void;
  setCode: (code: string) => void;
  setCompiledSql: (sql: string) => void;
  setCompileErrors: (errors: string[]) => void;
  setMockDataPreview: (preview: MockDataPreview | null) => void;
  setIsExecuting: (isExecuting: boolean) => void;
  setExecutionResults: (results: ExecutionResult[]) => void;
  setIsLoading: (isLoading: boolean) => void;

  // API Actions - These make API calls
  fetchData: () => Promise<void>;
  createWorkspaceAsync: (name: string, description?: string) => Promise<Workspace>;
  updateWorkspaceAsync: (id: string, updates: { name?: string; description?: string }) => Promise<void>;
  deleteWorkspaceAsync: (id: string) => Promise<void>;
  createRuleAsync: (workspaceId: string, name: string, code?: string) => Promise<Rule>;
  updateRuleAsync: (id: string, updates: { name?: string; code?: string; isActive?: boolean }) => Promise<void>;
  deleteRuleAsync: (id: string) => Promise<void>;

  // Local state helpers (for optimistic updates)
  addWorkspace: (workspace: Workspace) => void;
  updateWorkspace: (id: string, updates: Partial<Workspace>) => void;
  removeWorkspace: (id: string) => void;
  addRule: (rule: Rule) => void;
  updateRule: (id: string, updates: Partial<Rule>) => void;
  removeRule: (id: string) => void;
}

export const useEditorStore = create<EditorState>((set, get) => ({
  // Initial state
  workspaces: [],
  currentWorkspace: null,
  rules: [],
  currentRule: null,
  code: '',
  compiledSql: '',
  compileErrors: [],
  mockDataPreview: null,
  isExecuting: false,
  executionResults: [],
  isLoading: false,
  isSaving: false,

  // State setters
  setWorkspaces: (workspaces) => set({ workspaces }),
  setCurrentWorkspace: (workspace) => set({ currentWorkspace: workspace }),
  setRules: (rules) => set({ rules }),
  setCurrentRule: (rule) => set({
    currentRule: rule,
    code: rule?.code || '',
    compiledSql: '',
    compileErrors: [],
  }),
  setCode: (code) => set({ code }),
  setCompiledSql: (sql) => set({ compiledSql: sql }),
  setCompileErrors: (errors) => set({ compileErrors: errors }),
  setMockDataPreview: (preview) => set({ mockDataPreview: preview }),
  setIsExecuting: (isExecuting) => set({ isExecuting }),
  setExecutionResults: (results) => set({ executionResults: results }),
  setIsLoading: (isLoading) => set({ isLoading }),

  // API Actions
  fetchData: async () => {
    set({ isLoading: true });
    try {
      const response = await fetch('/api/workspaces');
      if (!response.ok) {
        throw new Error('Failed to fetch data');
      }
      const data = await response.json();

      const workspaces = (data.workspaces || []).map(toWorkspace);
      const rules = (data.rules || []).map(toRule);

      set({ workspaces, rules, isLoading: false });
    } catch (error) {
      console.error('Failed to fetch data:', error);
      set({ isLoading: false });
    }
  },

  createWorkspaceAsync: async (name, description) => {
    const response = await fetch('/api/workspaces', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, description }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to create workspace');
    }

    const data = await response.json();
    const workspace = toWorkspace(data.workspace);
    get().addWorkspace(workspace);
    return workspace;
  },

  updateWorkspaceAsync: async (id, updates) => {
    set({ isSaving: true });
    try {
      const response = await fetch(`/api/workspaces/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update workspace');
      }

      const data = await response.json();
      const workspace = toWorkspace(data.workspace);
      get().updateWorkspace(id, workspace);
    } finally {
      set({ isSaving: false });
    }
  },

  deleteWorkspaceAsync: async (id) => {
    const response = await fetch(`/api/workspaces/${id}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to delete workspace');
    }

    get().removeWorkspace(id);
  },

  createRuleAsync: async (workspaceId, name, code = '') => {
    const response = await fetch('/api/rules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ workspaceId, name, code }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to create rule');
    }

    const data = await response.json();
    const rule = toRule(data.rule);
    get().addRule(rule);
    return rule;
  },

  updateRuleAsync: async (id, updates) => {
    set({ isSaving: true });
    try {
      const response = await fetch(`/api/rules/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update rule');
      }

      const data = await response.json();
      const rule = toRule(data.rule);
      get().updateRule(id, rule);
    } finally {
      set({ isSaving: false });
    }
  },

  deleteRuleAsync: async (id) => {
    const response = await fetch(`/api/rules/${id}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to delete rule');
    }

    get().removeRule(id);
  },

  // Local state helpers (for optimistic updates)
  addWorkspace: (workspace) => {
    set((state) => ({
      workspaces: [...state.workspaces, workspace]
    }));
  },
  updateWorkspace: (id, updates) => {
    set((state) => ({
      workspaces: state.workspaces.map((w) =>
        w.id === id ? { ...w, ...updates, updatedAt: new Date() } : w
      ),
      currentWorkspace: state.currentWorkspace?.id === id
        ? { ...state.currentWorkspace, ...updates, updatedAt: new Date() }
        : state.currentWorkspace,
    }));
  },
  removeWorkspace: (id) => {
    set((state) => ({
      workspaces: state.workspaces.filter((w) => w.id !== id),
      rules: state.rules.filter((r) => r.workspaceId !== id),
      currentWorkspace: state.currentWorkspace?.id === id ? null : state.currentWorkspace,
      currentRule: state.currentRule?.workspaceId === id ? null : state.currentRule,
    }));
  },
  addRule: (rule) => {
    set((state) => ({
      rules: [...state.rules, rule]
    }));
  },
  updateRule: (id, updates) => {
    set((state) => ({
      rules: state.rules.map((r) =>
        r.id === id ? { ...r, ...updates, updatedAt: new Date() } : r
      ),
      currentRule: state.currentRule?.id === id
        ? { ...state.currentRule, ...updates, updatedAt: new Date() }
        : state.currentRule,
    }));
  },
  removeRule: (id) => {
    set((state) => ({
      rules: state.rules.filter((r) => r.id !== id),
      currentRule: state.currentRule?.id === id ? null : state.currentRule,
    }));
  },
}));
