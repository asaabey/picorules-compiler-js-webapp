import { NextResponse } from 'next/server';
import { setupEadvTable, truncateEadv, insertEadvRows, executeStatements, getTableRows, dropTableIfExists } from '@/lib/db';

interface EadvRow {
  eid: string;
  att: string;
  dt: string | null;
  val: string | number | null;
}

interface RuleData {
  name: string;
  sql: string[];
  targetTable: string;
}

interface ExecuteRequest {
  rules: RuleData[];
  mockData: EadvRow[];
}

export async function POST(request: Request) {
  try {
    const body: ExecuteRequest = await request.json();
    const { rules, mockData } = body;

    if (!rules || rules.length === 0) {
      return NextResponse.json(
        { error: 'No rules provided' },
        { status: 400 }
      );
    }

    // Setup eadv table if it doesn't exist
    await setupEadvTable();

    // Truncate and insert mock data
    await truncateEadv();
    if (mockData && mockData.length > 0) {
      await insertEadvRows(mockData);
    }

    // Execute each rule's SQL
    const results = [];

    for (const rule of rules) {
      const startTime = Date.now();

      try {
        // Drop the output table if it exists (to avoid "already exists" errors)
        await dropTableIfExists(rule.targetTable);

        // Execute all SQL statements for this rule
        const execResult = await executeStatements(rule.sql);

        if (execResult.success) {
          // Get results from the target table
          const tableResults = await getTableRows(rule.targetTable, 50);

          results.push({
            ruleId: rule.name,
            ruleName: rule.name,
            success: true,
            rowCount: tableResults.length,
            executionTimeMs: Date.now() - startTime,
            results: tableResults,
          });
        } else {
          results.push({
            ruleId: rule.name,
            ruleName: rule.name,
            success: false,
            error: execResult.error,
            executionTimeMs: Date.now() - startTime,
          });
        }
      } catch (error) {
        results.push({
          ruleId: rule.name,
          ruleName: rule.name,
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
          executionTimeMs: Date.now() - startTime,
        });
      }
    }

    return NextResponse.json({ results });
  } catch (error) {
    console.error('Execute error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
