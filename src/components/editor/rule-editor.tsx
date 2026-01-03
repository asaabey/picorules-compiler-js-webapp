'use client';

import { useCallback, useEffect, useRef } from 'react';
import Editor, { type Monaco } from '@monaco-editor/react';
import type { editor } from 'monaco-editor';
import { useEditorStore } from '@/stores/editor-store';
import { compileSingleRule } from '@/lib/compiler';

export function RuleEditor() {
  const { currentRule, code, setCode, setCompiledSql, setCompileErrors } = useEditorStore();
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
  const monacoRef = useRef<Monaco | null>(null);

  // Compile on code change (debounced)
  const compileCode = useCallback(() => {
    if (!currentRule || !code) {
      setCompiledSql('');
      setCompileErrors([]);
      return;
    }

    try {
      const result = compileSingleRule(currentRule.name, code);

      if (result.success) {
        setCompiledSql(result.sql[0] || '');
        setCompileErrors([]);
      } else {
        setCompiledSql('');
        setCompileErrors(result.errors.map((e) => e.message));
      }
    } catch (error) {
      setCompiledSql('');
      setCompileErrors([error instanceof Error ? error.message : 'Unknown compilation error']);
    }
  }, [currentRule, code, setCompiledSql, setCompileErrors]);

  // Debounce compilation
  useEffect(() => {
    const timeoutId = setTimeout(compileCode, 500);
    return () => clearTimeout(timeoutId);
  }, [compileCode]);

  const handleEditorDidMount = (editor: editor.IStandaloneCodeEditor, monaco: Monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;

    // Register Picorules language (basic syntax highlighting)
    monaco.languages.register({ id: 'picorules' });

    monaco.languages.setMonarchTokensProvider('picorules', {
      keywords: ['sysdate', 'null', 'and', 'or', 'not', 'true', 'false', 'coalesce'],
      operators: ['=>', ':', '=', '>', '<', '>=', '<=', '!=', '!?', '?'],

      tokenizer: {
        root: [
          // Compiler directives
          [/#define_ruleblock|#define_attribute|#doc/, 'keyword.control'],

          // Functions
          [/\.(last|first|count|sum|avg|min|max|median|lastdv|firstdv|bind|where|exists)\s*\(/, 'entity.name.function'],

          // EADV references
          [/eadv\.[a-zA-Z_][a-zA-Z0-9_\[\],%]*/, 'variable.other'],

          // Rout table references
          [/rout_[a-zA-Z_][a-zA-Z0-9_]*/, 'variable.other'],

          // Variable assignments
          [/^[a-zA-Z_][a-zA-Z0-9_]*(?=\s*(=>|:))/, 'variable.name'],

          // Keywords
          [/\b(sysdate|null|and|or|not|true|false|coalesce)\b/, 'keyword'],

          // Numbers
          [/\b\d+(\.\d+)?\b/, 'number'],

          // Strings
          [/"([^"\\]|\\.)*"/, 'string'],
          [/'([^'\\]|\\.)*'/, 'string'],

          // Comments
          [/\/\/.*$/, 'comment'],
          [/\/\*/, 'comment', '@comment'],

          // Operators
          [/=>|:|=|>|<|>=|<=|!=|!\?|\?/, 'operator'],

          // Semicolon
          [/;/, 'delimiter'],
        ],

        comment: [
          [/[^/*]+/, 'comment'],
          [/\*\//, 'comment', '@pop'],
          [/[/*]/, 'comment'],
        ],
      },
    });

    // Set editor theme for Picorules
    monaco.editor.defineTheme('picorules-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'keyword.control', foreground: 'C586C0' },
        { token: 'entity.name.function', foreground: 'DCDCAA' },
        { token: 'variable.other', foreground: '9CDCFE' },
        { token: 'variable.name', foreground: '4EC9B0' },
        { token: 'keyword', foreground: '569CD6' },
        { token: 'number', foreground: 'B5CEA8' },
        { token: 'string', foreground: 'CE9178' },
        { token: 'comment', foreground: '6A9955' },
        { token: 'operator', foreground: 'D4D4D4' },
        { token: 'delimiter', foreground: 'D4D4D4' },
      ],
      colors: {},
    });

    monaco.editor.setTheme('picorules-dark');
  };

  const handleEditorChange = (value: string | undefined) => {
    setCode(value || '');
  };

  if (!currentRule) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        Select a rule to edit, or create a new one
      </div>
    );
  }

  return (
    <div className="h-full w-full">
      <Editor
        height="100%"
        language="picorules"
        value={code}
        onChange={handleEditorChange}
        onMount={handleEditorDidMount}
        options={{
          minimap: { enabled: false },
          fontSize: 14,
          fontFamily: 'var(--font-geist-mono)',
          lineNumbers: 'on',
          scrollBeyondLastLine: false,
          wordWrap: 'on',
          automaticLayout: true,
          tabSize: 2,
          insertSpaces: true,
        }}
      />
    </div>
  );
}
