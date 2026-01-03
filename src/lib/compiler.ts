'use client';

import { compile, Dialect, type RuleblockInput, type CompilationResult } from 'picorules-compiler-js-core';

export interface CompileOptions {
  dialect?: Dialect;
  includeInactive?: boolean;
}

export function compileRules(
  rules: Array<{ name: string; code: string; isActive: boolean }>,
  options: CompileOptions = {}
): CompilationResult {
  const { dialect = Dialect.POSTGRESQL, includeInactive = false } = options;

  const ruleblocks: RuleblockInput[] = rules.map((rule) => ({
    name: rule.name,
    text: rule.code,
    isActive: rule.isActive,
  }));

  return compile(ruleblocks, { dialect, includeInactive });
}

export function compileSingleRule(
  name: string,
  code: string,
  options: CompileOptions = {}
): CompilationResult {
  return compileRules([{ name, code, isActive: true }], options);
}

// Re-export useful types
export { Dialect, type CompilationResult, type RuleblockInput };
