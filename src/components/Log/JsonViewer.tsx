import { useState } from 'react';
import { syntaxHighlight, copyToClipboard } from '@/utils/formatters';

interface JsonViewerProps {
  data: unknown;
  raw?: string;
}

export function JsonViewer({ data, raw }: JsonViewerProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const jsonString = raw || JSON.stringify(data, null, 2);
  const highlighted = syntaxHighlight(jsonString);

  const handleCopy = async () => {
    await copyToClipboard(jsonString);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const truncated = jsonString.length > 300 && !isExpanded;

  return (
    <div className="relative">
      <div className="flex items-center justify-between mb-2">
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="text-xs text-slate-400 hover:text-slate-300 transition-colors flex items-center gap-1"
        >
          <svg
            className={`w-3 h-3 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
          {isExpanded ? '收起' : '展开详情'}
        </button>
        <button
          onClick={handleCopy}
          className="text-xs text-slate-400 hover:text-slate-300 transition-colors flex items-center gap-1"
        >
          {copied ? (
            <>
              <svg className="w-3 h-3 text-success" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              已复制
            </>
          ) : (
            <>
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              复制
            </>
          )}
        </button>
      </div>

      <div
        className={`bg-dark rounded border border-slate-700 p-3 overflow-auto transition-all ${
          truncated && !isExpanded ? 'max-h-32' : ''
        }`}
      >
        <pre
          className="text-xs font-mono whitespace-pre-wrap break-all"
          dangerouslySetInnerHTML={{ __html: highlighted }}
        />
        {truncated && !isExpanded && (
          <div className="absolute bottom-0 left-0 right-0 h-12 bg-gradient-to-t from-dark to-transparent pointer-events-none" />
        )}
      </div>
    </div>
  );
}
