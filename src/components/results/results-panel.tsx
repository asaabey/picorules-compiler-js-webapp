'use client';

import { useEffect, useState, useRef } from 'react';
import { useEditorStore } from '@/stores/editor-store';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertCircle, CheckCircle2 } from 'lucide-react';

export function ResultsPanel() {
  const { compiledSql, compileErrors, mockDataPreview, executionResults, isExecuting } = useEditorStore();
  const [activeTab, setActiveTab] = useState('sql');
  const prevMockDataRef = useRef(mockDataPreview);
  const prevResultsRef = useRef(executionResults);

  // Auto-switch to "mock" tab when mock data is generated
  useEffect(() => {
    if (mockDataPreview && mockDataPreview !== prevMockDataRef.current) {
      setActiveTab('mock');
    }
    prevMockDataRef.current = mockDataPreview;
  }, [mockDataPreview]);

  // Auto-switch tabs when execution results arrive
  useEffect(() => {
    if (executionResults.length > 0 && executionResults !== prevResultsRef.current) {
      const hasCompileResult = executionResults.some(r => r.ruleId === 'compile');
      const hasMockResult = executionResults.some(r => r.ruleId === 'mock');

      if (hasCompileResult) {
        setActiveTab('sql');
      } else if (!hasMockResult) {
        setActiveTab('results');
      }
    }
    prevResultsRef.current = executionResults;
  }, [executionResults]);

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full min-h-0 flex flex-col">
      <TabsList className="w-full justify-start rounded-none border-b bg-transparent px-4 shrink-0">
        <TabsTrigger value="sql" className="data-[state=active]:bg-accent">
          SQL Output
        </TabsTrigger>
        <TabsTrigger value="mock" className="data-[state=active]:bg-accent">
          Mock Data
        </TabsTrigger>
        <TabsTrigger value="results" className="data-[state=active]:bg-accent">
          Results
        </TabsTrigger>
        <TabsTrigger value="errors" className="data-[state=active]:bg-accent">
          Errors {compileErrors.length > 0 && `(${compileErrors.length})`}
        </TabsTrigger>
      </TabsList>

      <TabsContent value="sql" className="flex-1 overflow-auto p-4 m-0 min-h-0">
        {compiledSql ? (
          <pre className="text-sm font-mono bg-muted p-4 rounded-md overflow-auto">
            {compiledSql}
          </pre>
        ) : (
          <div className="text-sm text-muted-foreground">
            Compiled SQL will appear here when you edit a rule.
          </div>
        )}
      </TabsContent>

      <TabsContent value="mock" className="flex-1 overflow-auto p-4 m-0 min-h-0">
        {mockDataPreview ? (
          <div className="space-y-4">
            <div className="text-sm text-muted-foreground">
              {mockDataPreview.metadata.totalRows} rows for {mockDataPreview.metadata.entities.length} entities
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>EID</TableHead>
                  <TableHead>Attribute</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Value</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mockDataPreview.eadv.slice(0, 50).map((row, i) => (
                  <TableRow key={i}>
                    <TableCell>{row.eid}</TableCell>
                    <TableCell className="font-mono text-xs">{row.att}</TableCell>
                    <TableCell>{row.dt}</TableCell>
                    <TableCell>{row.val === null ? 'null' : typeof row.val === 'number' ? row.val.toFixed(2) : row.val}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {mockDataPreview.eadv.length > 50 && (
              <div className="text-sm text-muted-foreground text-center">
                Showing 50 of {mockDataPreview.eadv.length} rows
              </div>
            )}
          </div>
        ) : (
          <div className="text-sm text-muted-foreground">
            Click &quot;Generate Mock Data&quot; to preview synthetic EADV data.
          </div>
        )}
      </TabsContent>

      <TabsContent value="results" className="flex-1 overflow-auto p-4 m-0 min-h-0">
        {isExecuting ? (
          <div className="text-sm text-muted-foreground">Executing...</div>
        ) : executionResults.length > 0 ? (
          <div className="space-y-4">
            {executionResults.map((result) => (
              <div key={result.ruleId} className="border rounded-md p-4">
                <div className="flex items-center gap-2 mb-2">
                  {result.success ? (
                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-red-500" />
                  )}
                  <span className="font-semibold">{result.ruleName}</span>
                  {result.rowCount !== undefined && (
                    <span className="text-sm text-muted-foreground">
                      ({result.rowCount} rows)
                    </span>
                  )}
                  {result.executionTimeMs !== undefined && (
                    <span className="text-sm text-muted-foreground">
                      {result.executionTimeMs}ms
                    </span>
                  )}
                </div>

                {result.error && (
                  <div className="text-sm text-red-500 mt-2">{result.error}</div>
                )}

                {result.results && result.results.length > 0 && (
                  <div className="mt-2 overflow-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          {Object.keys(result.results[0]).map((key) => (
                            <TableHead key={key}>{key}</TableHead>
                          ))}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {result.results.slice(0, 10).map((row, i) => (
                          <TableRow key={i}>
                            {Object.values(row).map((value, j) => (
                              <TableCell key={j}>
                                {value === null ? 'null' : String(value)}
                              </TableCell>
                            ))}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    {result.results.length > 10 && (
                      <div className="text-sm text-muted-foreground text-center mt-2">
                        Showing 10 of {result.results.length} rows
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="text-sm text-muted-foreground">
            Click &quot;Execute&quot; to run your rules against the database.
          </div>
        )}
      </TabsContent>

      <TabsContent value="errors" className="flex-1 overflow-auto p-4 m-0 min-h-0">
        {compileErrors.length > 0 ? (
          <div className="space-y-2">
            {compileErrors.map((error, i) => (
              <div
                key={i}
                className="flex items-start gap-2 text-sm text-red-500 bg-red-50 dark:bg-red-950/20 p-2 rounded-md"
              >
                <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-sm text-muted-foreground">
            No compilation errors.
          </div>
        )}
      </TabsContent>
    </Tabs>
  );
}
