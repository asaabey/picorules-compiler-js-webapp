import { z } from 'zod';

// API Request/Response schemas
export const createWorkspaceSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
});

export const updateWorkspaceSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().optional(),
});

export const createRuleSchema = z.object({
  workspaceId: z.string().uuid(),
  name: z.string().min(1).max(255),
  code: z.string(),
  isActive: z.boolean().optional().default(true),
});

export const updateRuleSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  code: z.string().optional(),
  isActive: z.boolean().optional(),
});

export const executeRulesSchema = z.object({
  workspaceId: z.string().uuid(),
  ruleIds: z.array(z.string().uuid()).optional(), // If not provided, execute all active rules
});

// Types derived from schemas
export type CreateWorkspaceInput = z.infer<typeof createWorkspaceSchema>;
export type UpdateWorkspaceInput = z.infer<typeof updateWorkspaceSchema>;
export type CreateRuleInput = z.infer<typeof createRuleSchema>;
export type UpdateRuleInput = z.infer<typeof updateRuleSchema>;
export type ExecuteRulesInput = z.infer<typeof executeRulesSchema>;

// API Response types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

// Execution result types
export interface ExecutionResult {
  ruleId: string;
  ruleName: string;
  success: boolean;
  compiledSql?: string;
  sql?: string;  // For compile-only results
  rowCount?: number;
  results?: Record<string, unknown>[];
  error?: string;
  executionTimeMs?: number;
}

export interface MockDataPreview {
  eadv: Array<{
    eid: number;
    att: string;
    dt: string;
    val: string | number | null;
  }>;
  metadata: {
    entities: number[];
    attributes: string[];
    totalRows: number;
  };
}
