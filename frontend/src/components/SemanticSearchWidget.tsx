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
    <div className="glass accent-top rounded-2xl p-4 sm:p-5 space-y-3.5 text-slate-100 font-sans">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b hairline pb-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-sky-400" />
          <span>Semantic & Hybrid Search</span>
          {isLoading && (
            <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-soft-pulse ml-1" title="Hybrid reranking active" />
          )}
        </h3>
        <div className="segmented text-xs">
          <button
            onClick={() => setMode('hybrid')}
            className={`px-2.5 py-1 rounded-md font-medium transition-all duration-200 ${
              mode === 'hybrid'
                ? 'bg-sky-500/20 border border-sky-500/35 text-sky-300 font-semibold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Hybrid Search
          </button>
          <button
            onClick={() => setMode('semantic')}
            className={`px-2.5 py-1 rounded-md font-medium transition-all duration-200 ${
              mode === 'semantic'
                ? 'bg-sky-500/20 border border-sky-500/35 text-sky-300 font-semibold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Vector Only
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search emails, invoices, agreements, or tasks..."
            className="w-full glass-inset rounded-xl pl-9 pr-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500/60 transition"
          />
        </div>
        <button
          type="submit"
          disabled={isLoading}
          className="btn-primary text-xs px-4 py-2"
        >
          {isLoading ? 'Searching...' : 'Search'}
        </button>
      </form>

      {/* Search Results */}
      {(hasSearched || results.length > 0) && !isLoading && (
        <div className="flex items-center justify-between pt-1">
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
            Retrieved Snippets
          </span>
          <span className="text-[10px] text-slate-400 tabular-mono">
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
                className={`glass-inset rounded-xl p-3 space-y-2 text-xs border transition-all duration-200 ${
                  isHighlighted
                    ? 'border-sky-400/75 shadow-[0_0_24px_-4px_rgba(56,189,248,0.45)]'
                    : 'border-white/[0.06] hover:border-sky-500/35'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] tabular-mono uppercase shrink-0 ${
                        item.source_type === 'DOCUMENT'
                          ? 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/30'
                          : 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                      }`}
                    >
                      {item.source_type}
                    </span>
                    <span className="font-medium text-slate-200 truncate">{item.source_name}</span>
                    {item.page_number && (
                      <span className="text-[10px] bg-white/[0.05] text-slate-400 px-1.5 py-0.5 rounded tabular-mono shrink-0">
                        p.{item.page_number}
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] tabular-mono text-emerald-300 font-medium bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/25 shrink-0">
                    {Math.round(item.similarity_score * 100)}% match
                  </div>
                </div>
                <p className="text-slate-300 tabular-mono text-[11px] leading-relaxed line-clamp-3 bg-ink/50 p-2.5 rounded-lg border border-white/[0.05]">
                  {item.chunk_text}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {hasSearched && !isLoading && results.length === 0 && (
        <div className="text-center py-8 text-xs text-zinc-500">
          No matching results found. Try another search keyword or switch search modes.
        </div>
      )}
    </div>
  );
};
