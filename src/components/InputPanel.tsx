import { useMemo, useRef } from 'react';
import type { KeyboardEvent } from 'react';

interface InputPanelProps {
  readonly value: string;
  readonly onChange: (nextValue: string) => void;
  readonly onCheck: () => void;
  readonly onLoadSample: () => void;
  readonly onClear: () => void;
  readonly hasUncheckedChanges: boolean;
}

export function InputPanel({
  value,
  onChange,
  onCheck,
  onLoadSample,
  onClear,
  hasUncheckedChanges,
}: InputPanelProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const gutterRef = useRef<HTMLPreElement>(null);

  const { totalLines, identifierCount, lineNumbersText } = useMemo(() => {
    if (value.length === 0) {
      return { totalLines: 1, identifierCount: 0, lineNumbersText: '1' };
    }

    const lines = value.split(/\r?\n/);
    let nonEmpty = 0;
    const numbers = new Array<string>(lines.length);

    for (let index = 0; index < lines.length; index += 1) {
      numbers[index] = String(index + 1);
      if (lines[index].trim().length > 0) {
        nonEmpty += 1;
      }
    }

    return {
      totalLines: lines.length,
      identifierCount: nonEmpty,
      lineNumbersText: numbers.join('\n'),
    };
  }, [value]);

  const handleScroll = () => {
    if (textareaRef.current && gutterRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && identifierCount > 0) {
      event.preventDefault();
      onCheck();
    }
  };

  return (
    <section className="panel input-panel" aria-labelledby="input-panel-heading">
      <div className="panel-header">
        <div>
          <label htmlFor="identifier-input" id="input-panel-heading" className="panel-title">
            Identifiers to Validate
          </label>
          <p className="panel-subtitle">
            Enter one CIN or LLPIN per line. Blank lines are skipped while original line numbers are
            preserved.
          </p>
        </div>

        <div className="input-metrics" aria-live="polite">
          <span className="metric-chip">
            <strong>{identifierCount.toLocaleString('en-IN')}</strong>{' '}
            {identifierCount === 1 ? 'identifier' : 'identifiers'}
          </span>
          <span className="metric-divider" aria-hidden="true">
            ·
          </span>
          <span className="metric-muted">
            {totalLines.toLocaleString('en-IN')} {totalLines === 1 ? 'line' : 'lines'}
          </span>
        </div>
      </div>

      <div className="code-editor">
        <pre ref={gutterRef} className="editor-gutter" aria-hidden="true">
          {lineNumbersText}
        </pre>
        <textarea
          ref={textareaRef}
          id="identifier-input"
          className="editor-textarea"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
          rows={9}
          spellCheck={false}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          placeholder={'L17110MH1973PLC019786\nU72900MH2016PTC281055\nAAA-1234'}
          aria-describedby="input-hint"
        />
      </div>

      <div className="input-footer">
        <div className="input-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={onCheck}
            disabled={identifierCount === 0}
          >
            Check Identifiers
          </button>

          <button type="button" className="btn btn-secondary" onClick={onLoadSample}>
            Try Sample
          </button>

          <button
            type="button"
            className="btn btn-ghost"
            onClick={onClear}
            disabled={value.length === 0}
          >
            Clear
          </button>
        </div>

        <p id="input-hint" className="input-hint">
          {hasUncheckedChanges
            ? 'Input modified — click Check Identifiers (or press Ctrl+Enter) for updated results.'
            : 'Shortcut: Ctrl+Enter to validate · Nothing is uploaded or stored.'}
        </p>
      </div>
    </section>
  );
}
