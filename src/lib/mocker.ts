'use client';

import { generateMockData, type MockerOptions, type MockDataResult } from 'picorules-compiler-js-eadv-mocker';
import type { RuleblockInput } from 'picorules-compiler-js-core';

export interface GenerateMockOptions extends Partial<MockerOptions> {
  entityCount?: number;
  observationsPerEntity?: number;
}

export function generateMockDataForRules(
  rules: Array<{ name: string; code: string }>,
  options: GenerateMockOptions = {}
): MockDataResult {
  const {
    entityCount = 3,
    observationsPerEntity = 3,
    ...restOptions
  } = options;

  // Convert to RuleblockInput format
  const ruleblocks: RuleblockInput[] = rules.map(r => ({
    name: r.name,
    text: r.code,
    isActive: true,
  }));

  return generateMockData({
    ruleblocks,
    options: {
      entityCount,
      observationsPerEntity,
      dateFormat: 'iso',
      includeMockBindTables: true,
      ...restOptions,
    },
  });
}

// Re-export useful types
export { type MockDataResult, type MockerOptions };
