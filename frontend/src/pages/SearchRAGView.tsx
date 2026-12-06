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
    <div className="flex-1 bg-surface-container-lowest border-x border-outline-variant p-6 font-body space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between border-b border-outline-variant pb-4 gap-3">
        <div>
          <h2 className="font-headline text-2xl font-bold text-on-surface flex items-center gap-2">
            <span>Grounded RAG Search</span>
            <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-primary-soft text-on-primary-soft tracking-wider font-medium">
              pgvector 768-d
            </span>
          </h2>
          <p className="text-xs text-on-surface-variant mt-0.5">
            768-dimensional pgvector retrieval with cross-encoder re-ranking and verifiable thread citations.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleReindex}
            disabled={isIndexing}
            className="inline-flex items-center gap-1.5 rounded border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface text-xs px-3 py-1.5 font-medium disabled:opacity-50 transition-colors"
          >
            <RefreshCw className={`w-3 h-3 text-primary ${isIndexing ? 'animate-spin' : ''}`} />
            <span>{isIndexing ? 'Indexing...' : 'Re-Index Mailbox'}</span>
          </button>
        </div>
      </div>

      {/* Top Floating Prompt / Hybrid Search Bar */}
      <div className="space-y-2.5">
        <form
          onSubmit={handleCommandSubmit}
          className="flex items-center gap-2 rounded border border-outline-variant bg-surface-container-low px-3 py-2 focus-within:border-primary focus-within:bg-surface-container-lowest transition-colors"
        >
          <Search className="w-4 h-4 text-on-surface-variant shrink-0" />
          <input
            type="text"
            value={commandQuery}
            onChange={(e) => setCommandQuery(e.target.value)}
            placeholder="Ask Grounded RAG across threads, contracts, and invoices..."
            className="flex-1 bg-transparent border-0 p-0 text-sm text-on-surface placeholder-outline focus:outline-none focus:ring-0"
          />
          <kbd className="hidden sm:inline-flex items-center font-mono text-[10px] bg-surface-container-lowest text-on-surface-variant px-1.5 py-0.5 rounded border border-outline-variant">
            ⌘K
          </kbd>
          <button
            type="submit"
            disabled={isSearching || isRAGLoading}
            className="rounded bg-primary hover:bg-primary-container text-on-primary text-xs font-medium px-3 py-1.5 disabled:opacity-50 flex items-center gap-1.5 shrink-0 transition-colors"
          >
            <Sparkles className="w-3 h-3" />
            <span>{isSearching || isRAGLoading ? 'Running...' : 'Run Query'}</span>
          </button>
        </form>

        {/* Compact Filter Chips & Suggested Queries */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {filterChips.map((chip) => (
              <button
                key={chip}
                onClick={() => setActiveFilter(chip)}
                className={`text-xs px-2.5 py-1 rounded font-medium transition-colors ${
                  activeFilter === chip
                    ? 'bg-primary-soft text-on-primary-soft font-semibold'
                    : 'bg-surface-container-low border border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
                }`}
              >
                {chip}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-on-surface-variant text-[10px] font-semibold uppercase tracking-wider mr-0.5">Prompts:</span>
            {sampleQueries.slice(0, 2).map((q, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setCommandQuery(q);
                  handleAskRAG(q);
                }}
                className="bg-surface-container-low hover:bg-primary-soft text-on-surface hover:text-on-primary-soft border border-outline-variant px-2.5 py-1 rounded transition-colors text-xs flex items-center gap-1"
              >
                <MessageSquare className="w-3 h-3 text-primary" />
                <span className="truncate max-w-[200px]">{q}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {indexMessage && (
        <div className="bg-success-container border border-success/25 text-on-success-container text-xs px-3.5 py-2.5 rounded flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-success" />
            <span className="tabular-mono">{indexMessage}</span>
          </div>
          <button onClick={() => setIndexMessage(null)} className="text-on-success-container hover:opacity-75 p-1">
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
