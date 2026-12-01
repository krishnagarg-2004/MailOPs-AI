import React, { useState } from 'react';
import { Sparkles, Send, FileText } from 'lucide-react';
import { RAGQueryResponse } from '../types/search';

interface RAGChatWidgetProps {
  onAskRAG?: (question: string) => void;
  ragResponse?: RAGQueryResponse;
  isLoading?: boolean;
  onHighlightSource?: (sourceName: string | null) => void;
}

export const RAGChatWidget: React.FC<RAGChatWidgetProps> = ({
  onAskRAG,
  ragResponse,
  isLoading = false,
  onHighlightSource,
}) => {
  const [question, setQuestion] = useState('');
  const [hasAsked, setHasAsked] = useState(false);
  const [activeCitationIdx, setActiveCitationIdx] = useState<number | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (question.trim() && onAskRAG) {
      setHasAsked(true);
      setActiveCitationIdx(null);
      onHighlightSource?.(null);
      onAskRAG(question.trim());
    }
  };

  const handleCitationActivate = (idx: number, sourceName: string) => {
    const nextIdx = activeCitationIdx === idx ? null : idx;
    setActiveCitationIdx(nextIdx);
    onHighlightSource?.(nextIdx !== null ? sourceName : null);
  };

  return (
    <div className="glass accent-top rounded-2xl p-4 sm:p-5 space-y-3.5 text-slate-100 font-sans">
      <div className="border-b hairline pb-3 flex items-center justify-between">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-white flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span>Grounded RAG Assistant</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Ask questions grounded strictly in your emails and OCR documents with interactive source citations.
          </p>
        </div>
        {isLoading && (
          <span className="flex items-center gap-1.5 text-[10px] tabular-mono text-sky-300">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-soft-pulse" />
            Synthesizing
          </span>
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask e.g. What is the due date and total amount for the Acme invoice?"
          className="flex-1 glass-inset rounded-xl px-3.5 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500/60 transition"
        />
        <button
          type="submit"
          disabled={isLoading}
          className="bg-indigo-500 hover:bg-indigo-400 text-white text-xs px-4 py-2 rounded-xl font-semibold transition-all duration-200 ease-out disabled:opacity-50 shadow-[0_0_20px_-4px_rgba(99,102,241,0.5)] active:scale-[0.98] flex items-center gap-1.5"
        >
          {isLoading ? (
            <span>Synthesizing...</span>
          ) : (
            <>
              <Send className="w-3 h-3" />
              <span>Ask AI</span>
            </>
          )}
        </button>
      </form>

      {/* Answer & Interactive Source-Linked Citations */}
      {(hasAsked || ragResponse) && !isLoading && ragResponse && (
        <div className="glass-inset p-3.5 rounded-xl space-y-3">
          <div className="text-xs text-slate-200 leading-relaxed font-sans">
            <div className="flex items-center justify-between mb-1.5">
              <span className="font-semibold text-indigo-300 uppercase tracking-wider text-[10px]">
                Grounded Synthesis
              </span>
              {ragResponse.citations.length > 0 && (
                <div className="flex items-center gap-1">
                  {ragResponse.citations.map((cit, idx) => {
                    const num = String(idx + 1).padStart(2, '0');
                    const isActive = activeCitationIdx === idx;
                    return (
                      <button
                        key={`pill-${idx}`}
                        type="button"
                        onMouseEnter={() => {
                          setActiveCitationIdx(idx);
                          onHighlightSource?.(cit.source_name);
                        }}
                        onMouseLeave={() => {
                          setActiveCitationIdx(null);
                          onHighlightSource?.(null);
                        }}
                        onClick={() => handleCitationActivate(idx, cit.source_name)}
                        className={`text-[10px] tabular-mono px-1.5 py-0.5 rounded border transition-all duration-200 ${
                          isActive
                            ? 'bg-sky-400 text-ink border-sky-300 font-bold shadow-[0_0_12px_rgba(56,189,248,0.6)]'
                            : 'bg-sky-500/15 text-sky-300 border-sky-500/35 hover:bg-sky-500/25'
                        }`}
                        title={`Highlight source: ${cit.source_name}`}
                      >
                        [{num}]
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            <p className="bg-ink/50 p-3 rounded-lg border border-white/[0.06] text-slate-200 leading-relaxed">
              {ragResponse.answer}
            </p>
          </div>

          {/* Interactive Source Citations & Linked Snippets */}
          {ragResponse.citations.length > 0 && (
            <div className="pt-2 border-t hairline space-y-2">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                Source Citations ({ragResponse.citations.length}) — hover or click to highlight
              </span>
              <div className="space-y-1.5">
                {ragResponse.citations.map((cit, idx) => {
                  const num = String(idx + 1).padStart(2, '0');
                  const isActive = activeCitationIdx === idx;
                  const matchingChunk = ragResponse.retrieved_chunks?.find(
                    (c) => c.source_name === cit.source_name && (!cit.page_number || c.page_number === cit.page_number)
                  );
                  return (
                    <div
                      key={idx}
                      onMouseEnter={() => {
                        setActiveCitationIdx(idx);
                        onHighlightSource?.(cit.source_name);
                      }}
                      onMouseLeave={() => {
                        setActiveCitationIdx(null);
                        onHighlightSource?.(null);
                      }}
                      onClick={() => handleCitationActivate(idx, cit.source_name)}
                      className={`p-2.5 rounded-xl border text-xs cursor-pointer transition-all duration-200 ${
                        isActive
                          ? 'bg-sky-500/[0.1] border-sky-400/75 shadow-[0_0_24px_-4px_rgba(56,189,248,0.4)]'
                          : 'bg-ink/50 border-white/[0.06] hover:border-sky-500/35'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-[10px] tabular-mono px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30 shrink-0">
                            [{num}]
                          </span>
                          <FileText className="w-3 h-3 text-sky-400 shrink-0" />
                          <strong className="text-slate-200 truncate">{cit.source_name}</strong>
                          {cit.page_number && (
                            <span className="text-[10px] tabular-mono text-slate-500 shrink-0">p.{cit.page_number}</span>
                          )}
                        </div>
                        <span className="text-[10px] tabular-mono text-emerald-300 shrink-0">
                          {Math.round(cit.similarity_score * 100)}%
                        </span>
                      </div>
                      {matchingChunk && (
                        <p className="mt-1.5 text-[11px] text-slate-400 line-clamp-2 tabular-mono leading-relaxed">
                          {matchingChunk.chunk_text}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
