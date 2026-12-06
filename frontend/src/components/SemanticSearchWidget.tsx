import React, { useState } from 'react';
import { Search, Sparkles } from 'lucide-react';
import { SearchResultItem } from '../types/search';

interface SemanticSearchWidgetProps {
  onSearch?: (query: string, mode: 'semantic' | 'hybrid') => void;
  results?: SearchResultItem[];
  isLoading?: boolean;
  highlightedSource?: string | null;
}

export const SemanticSearchWidget: React.FC<SemanticSearchWidgetProps> = ({
  onSearch,
  results = [],
  isLoading = false,
  highlightedSource = null,
}) => {
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<'semantic' | 'hybrid'>('hybrid');
  const [hasSearched, setHasSearched] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (query.trim() && onSearch) {
      setHasSearched(true);
      onSearch(query.trim(), mode);
    }
  };

  return (
    <div className="rounded border border-outline-variant bg-surface-container-low p-4 sm:p-5 space-y-3.5 text-on-surface font-body">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant pb-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-on-surface flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-primary" />
          <span>Semantic &amp; Hybrid Search</span>
          {isLoading && (
            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse ml-1" title="Hybrid reranking active" />
          )}
        </h3>
        <div className="inline-flex gap-1 rounded bg-surface-container-lowest p-0.5 border border-outline-variant text-xs">
          <button
            onClick={() => setMode('hybrid')}
            className={`px-2.5 py-1 rounded font-medium transition-colors ${
              mode === 'hybrid'
                ? 'bg-primary-soft text-on-primary-soft font-semibold'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Hybrid Search
          </button>
          <button
            onClick={() => setMode('semantic')}
            className={`px-2.5 py-1 rounded font-medium transition-colors ${
              mode === 'semantic'
                ? 'bg-primary-soft text-on-primary-soft font-semibold'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Vector Only
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-on-surface-variant absolute left-3 top-2.5" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search emails, invoices, agreements, or tasks..."
            className="w-full bg-surface-container-lowest border border-outline-variant rounded pl-9 pr-3 py-2 text-xs text-on-surface placeholder-outline focus:outline-none focus:border-primary transition"
          />
        </div>
        <button
          type="submit"
          disabled={isLoading}
          className="bg-primary hover:bg-primary-container text-on-primary text-xs px-4 py-2 rounded font-medium disabled:opacity-50 transition-colors"
        >
          {isLoading ? 'Searching...' : 'Search'}
        </button>
      </form>

      {/* Search Results */}
      {(hasSearched || results.length > 0) && !isLoading && (
        <div className="flex items-center justify-between pt-1">
          <span className="text-[10px] font-semibold text-on-surface-variant uppercase tracking-wider">
            Retrieved Snippets
          </span>
          <span className="text-[10px] text-on-surface-variant tabular-mono">
            {results.length} item{results.length !== 1 ? 's' : ''} found
          </span>
        </div>
      )}

      {results.length > 0 && (
        <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
          {results.map((item) => {
            const isHighlighted = highlightedSource && item.source_name === highlightedSource;
            return (
              <div
                key={item.id}
                className={`bg-surface-container-lowest rounded p-3 space-y-2 text-xs border transition-colors ${
                  isHighlighted
                    ? 'border-primary ring-2 ring-primary/20'
                    : 'border-outline-variant hover:border-outline'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] tabular-mono uppercase shrink-0 ${
                        item.source_type === 'DOCUMENT'
                          ? 'bg-primary-soft text-on-primary-soft'
                          : 'bg-secondary-soft text-on-secondary-soft'
                      }`}
                    >
                      {item.source_type}
                    </span>
                    <span className="font-medium text-on-surface truncate">{item.source_name}</span>
                    {item.page_number && (
                      <span className="text-[10px] bg-surface-container-low text-on-surface-variant px-1.5 py-0.5 rounded tabular-mono shrink-0 border border-outline-variant">
                        p.{item.page_number}
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] tabular-mono text-on-success-container font-medium bg-success-container px-2 py-0.5 rounded shrink-0">
                    {Math.round(item.similarity_score * 100)}% match
                  </div>
                </div>
                <p className="text-on-surface-variant tabular-mono text-[11px] leading-relaxed line-clamp-3 bg-surface-container-low p-2.5 rounded border border-outline-variant">
                  {item.chunk_text}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {hasSearched && !isLoading && results.length === 0 && (
        <div className="text-center py-8 text-xs text-on-surface-variant">
          No matching results found. Try another search keyword or switch search modes.
        </div>
      )}
    </div>
  );
};
