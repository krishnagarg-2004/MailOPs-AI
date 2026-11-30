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
    <div className="specular-card rounded-xl p-4 sm:p-5 space-y-3.5 text-[#f4f4f5] font-sans">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          <span>Semantic & Hybrid Search</span>
          {isLoading && (
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse ml-1" title="Hybrid reranking active" />
          )}
        </h3>
        <div className="flex items-center gap-1 bg-[#09090b] p-1 rounded-lg border border-white/[0.06] text-xs">
          <button
            onClick={() => setMode('hybrid')}
            className={`px-2.5 py-1 rounded-md font-medium transition-all duration-200 ${
              mode === 'hybrid'
                ? 'bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 font-semibold'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Hybrid Search
          </button>
          <button
            onClick={() => setMode('semantic')}
            className={`px-2.5 py-1 rounded-md font-medium transition-all duration-200 ${
              mode === 'semantic'
                ? 'bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 font-semibold'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Vector Only
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-2.5" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search emails, invoices, agreements, or tasks..."
            className="w-full bg-[#09090b] border border-white/[0.08] rounded-lg pl-9 pr-3 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-cyan-500/60 transition"
          />
        </div>
        <button
          type="submit"
          disabled={isLoading}
          className="bg-cyan-500 hover:bg-cyan-400 text-black text-xs px-4 py-2 rounded-lg font-semibold transition-all duration-200 ease-out disabled:opacity-50 shadow-[0_0_16px_-4px_rgba(6,182,212,0.45)] active:scale-[0.99]"
        >
          {isLoading ? 'Searching...' : 'Search'}
        </button>
      </form>

      {/* Search Results */}
      {(hasSearched || results.length > 0) && !isLoading && (
        <div className="flex items-center justify-between pt-1">
          <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">
            Retrieved Snippets
          </span>
          <span className="text-[10px] text-zinc-400 tabular-mono">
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
                className={`bg-[#09090b] rounded-lg p-3 space-y-2 text-xs border transition-all duration-200 ${
                  isHighlighted
                    ? 'border-cyan-400/70 shadow-[0_0_20px_-3px_rgba(6,182,212,0.35)]'
                    : 'border-white/[0.06] hover:border-cyan-500/30'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] tabular-mono uppercase shrink-0 ${
                        item.source_type === 'DOCUMENT'
                          ? 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/30'
                          : 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/25'
                      }`}
                    >
                      {item.source_type}
                    </span>
                    <span className="font-medium text-zinc-200 truncate">{item.source_name}</span>
                    {item.page_number && (
                      <span className="text-[10px] bg-white/[0.04] text-zinc-400 px-1.5 py-0.5 rounded tabular-mono shrink-0">
                        p.{item.page_number}
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] tabular-mono text-emerald-300 font-medium bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/25 shrink-0">
                    {Math.round(item.similarity_score * 100)}% match
                  </div>
                </div>
                <p className="text-zinc-300 tabular-mono text-[11px] leading-relaxed line-clamp-3 bg-[#0f0f12] p-2.5 rounded-md border border-white/[0.05]">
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
