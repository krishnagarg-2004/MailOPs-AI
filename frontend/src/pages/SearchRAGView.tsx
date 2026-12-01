import React, { useMemo, useState } from 'react';
import { RefreshCw, MessageSquare, CheckCircle2, X, Search, Sparkles } from 'lucide-react';
import { RAGChatWidget } from '../components/RAGChatWidget';
import { SemanticSearchWidget } from '../components/SemanticSearchWidget';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { RAGQueryResponse, SearchResultItem } from '../types/search';

type FilterChip = 'All' | 'Actions' | 'OCR Docs' | 'High Confidence';

export const SearchRAGView: React.FC = () => {
  const { toast } = useToast();
  const [searchResults, setSearchResults] = useState<SearchResultItem[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);

  const [ragResponse, setRagResponse] = useState<RAGQueryResponse | undefined>(undefined);
  const [isRAGLoading, setIsRAGLoading] = useState<boolean>(false);
  const [isIndexing, setIsIndexing] = useState<boolean>(false);
  const [indexMessage, setIndexMessage] = useState<string | null>(null);

  const [commandQuery, setCommandQuery] = useState<string>('');
  const [activeFilter, setActiveFilter] = useState<FilterChip>('All');
  const [highlightedSource, setHighlightedSource] = useState<string | null>(null);

  const handleSearch = async (query: string, mode: 'semantic' | 'hybrid') => {
    try {
      setIsSearching(true);
      const results = await api.searchSemantic(query, mode);
      setSearchResults(results);
    } catch (err: any) {
      toast.error(`Search Error: ${err.message}`);
    } finally {
      setIsSearching(false);
    }
  };

  const handleAskRAG = async (question: string) => {
    try {
      setRagResponse(undefined);
      setHighlightedSource(null);
      setIsRAGLoading(true);

      const res = await api.queryRAG(question);
      setRagResponse(res);
    } catch (err: any) {
      toast.error(`RAG Synthesis Error: ${err.message}`);
    } finally {
      setIsRAGLoading(false);
    }
  };

  const handleCommandSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = commandQuery.trim();
    if (!trimmed) return;
    handleSearch(trimmed, 'hybrid');
    handleAskRAG(trimmed);
  };

  const handleReindex = async () => {
    try {
      setIsIndexing(true);
      setIndexMessage(null);
      const res = await api.reindexAll();
      const successMsg = `Indexed ${res.indexed_emails} emails & ${res.indexed_documents} documents (${res.total_chunks} vector chunks).`;
      setIndexMessage(successMsg);
      toast.success(successMsg);
    } catch (err: any) {
      toast.error(`Indexing Error: ${err.message}`);
    } finally {
      setIsIndexing(false);
    }
  };

  const filteredResults = useMemo(() => {
    return searchResults.filter((item) => {
      if (activeFilter === 'OCR Docs') return item.source_type === 'DOCUMENT';
      if (activeFilter === 'High Confidence') return item.similarity_score >= 0.8;
      if (activeFilter === 'Actions') {
        const txt = item.chunk_text.toLowerCase();
        return txt.includes('action') || txt.includes('due') || txt.includes('approve') || txt.includes('invoice') || txt.includes('deadline');
      }
      return true;
    });
  }, [searchResults, activeFilter]);

  const sampleQueries = [
    'What workflow run or CI/CD failures occurred?',
    'Are there any pending invoice payments or due dates?',
    'What are the urgent action items and blockers?',
    'Summarize recent conversations and next steps',
  ];

  const filterChips: FilterChip[] = ['All', 'Actions', 'OCR Docs', 'High Confidence'];

  return (
    <div className="space-y-5 font-sans">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between border-b border-white/[0.06] pb-3.5 gap-3">
        <div>
          <h2 className="text-sm font-semibold text-white flex items-center gap-2 tracking-tight">
            <span>Semantic Search & Grounded RAG Terminal</span>
            <span className="text-[10px] tabular-mono px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 tracking-wider">
              pgvector 768-d
            </span>
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Query indexed email messages and attachments with pgvector cosine similarity and source-linked citation synthesis.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleReindex}
            disabled={isIndexing}
            className="flex items-center gap-1.5 bg-white/[0.03] hover:bg-white/[0.07] text-zinc-200 border border-white/[0.08] hover:border-cyan-500/35 text-xs px-3 py-1.5 rounded-lg transition-all duration-200 ease-out font-medium disabled:opacity-50 active:scale-[0.99]"
          >
            <RefreshCw className={`w-3 h-3 text-cyan-400 ${isIndexing ? 'animate-spin' : ''}`} />
            <span>{isIndexing ? 'Indexing...' : 'Re-Index Mailbox'}</span>
          </button>
        </div>
      </div>

      {/* Top Floating Prompt / Hybrid Search Bar */}
      <div className="space-y-2.5">
        <form
          onSubmit={handleCommandSubmit}
          className="relative flex items-center gap-2 glass-strong focus-within:border-sky-500/60 focus-within:ring-2 focus-within:ring-sky-500/20 rounded-full px-4 py-2 transition-all duration-200"
        >
          <Search className="w-4 h-4 text-sky-400 shrink-0" />
          <input
            type="text"
            value={commandQuery}
            onChange={(e) => setCommandQuery(e.target.value)}
            placeholder="Run hybrid search & grounded AI synthesis across emails and OCR docs..."
            className="flex-1 bg-transparent text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none"
          />
          <kbd className="hidden sm:inline-flex items-center text-[10px] tabular-mono bg-white/[0.06] text-slate-300 px-2 py-0.5 rounded-full border border-white/[0.09]">
            ⌘K
          </kbd>
          <button
            type="submit"
            disabled={isSearching || isRAGLoading}
            className="btn-primary text-xs px-3.5 py-1.5 rounded-full shrink-0"
          >
            <Sparkles className="w-3 h-3" />
            <span>{isSearching || isRAGLoading ? 'Running...' : 'Execute'}</span>
          </button>
        </form>

        {/* Compact Filter Chips & Suggested Queries */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {filterChips.map((chip) => (
              <button
                key={chip}
                onClick={() => setActiveFilter(chip)}
                className={`text-[11px] px-2.5 py-1 rounded-full border transition-all duration-200 ease-out active:scale-[0.99] ${
                  activeFilter === chip
                    ? 'bg-sky-500/20 text-sky-300 border-sky-500/35 font-semibold'
                    : 'bg-white/[0.03] text-slate-400 hover:text-slate-200 border-white/[0.07]'
                }`}
              >
                {chip}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-slate-500 text-[10px] font-medium uppercase tracking-wider mr-0.5">Prompts:</span>
            {sampleQueries.slice(0, 2).map((q, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setCommandQuery(q);
                  handleAskRAG(q);
                }}
                className="bg-white/[0.03] hover:bg-white/[0.06] text-slate-400 hover:text-sky-300 border border-white/[0.07] hover:border-sky-500/35 px-2.5 py-1 rounded-full transition-all duration-200 text-[11px] flex items-center gap-1 active:scale-[0.99]"
              >
                <MessageSquare className="w-3 h-3 text-indigo-400" />
                <span className="truncate max-w-[200px]">{q}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {indexMessage && (
        <div className="glass border-emerald-500/30 text-emerald-300 text-xs px-3.5 py-2.5 rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span className="tabular-mono">{indexMessage}</span>
          </div>
          <button onClick={() => setIndexMessage(null)} className="text-slate-400 hover:text-white p-1">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Bento 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Left Column: Semantic & Hybrid Search Widget */}
        <SemanticSearchWidget
          onSearch={handleSearch}
          results={filteredResults}
          isLoading={isSearching}
          highlightedSource={highlightedSource}
        />

        {/* Right Column: Grounded RAG Chat Widget */}
        <RAGChatWidget
          onAskRAG={handleAskRAG}
          ragResponse={ragResponse}
          isLoading={isRAGLoading}
          onHighlightSource={setHighlightedSource}
        />
      </div>
    </div>
  );
};
