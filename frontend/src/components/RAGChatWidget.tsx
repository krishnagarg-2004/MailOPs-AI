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
    <div className="specular-card rounded-xl p-4 sm:p-5 space-y-3.5 text-[#f4f4f5] font-sans">
      <div className="border-b border-white/[0.06] pb-3 flex items-center justify-between">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-white flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span>Grounded RAG Assistant</span>
          </h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            Ask questions grounded strictly in your emails and OCR documents with interactive source citations.
          </p>
        </div>
        {isLoading && (
          <span className="flex items-center gap-1.5 text-[10px] tabular-mono text-cyan-300">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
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
          className="flex-1 bg-[#09090b] border border-white/[0.08] rounded-lg px-3.5 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-cyan-500/60 transition"
        />
        <button
          type="submit"
          disabled={isLoading}
          className="bg-indigo-500 hover:bg-indigo-400 text-white text-xs px-4 py-2 rounded-lg font-semibold transition-all duration-200 ease-out disabled:opacity-50 shadow-[0_0_16px_-4px_rgba(99,102,241,0.45)] active:scale-[0.99] flex items-center gap-1.5"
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
        <div className="bg-[#09090b] p-3.5 rounded-lg border border-white/[0.07] space-y-3 animate-fadeIn">
          <div className="text-xs text-zinc-200 leading-relaxed font-sans">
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
                            ? 'bg-cyan-500 text-black border-cyan-400 font-bold shadow-[0_0_10px_rgba(6,182,212,0.5)]'
                            : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35 hover:bg-cyan-500/25'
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
            <p className="bg-[#0f0f12] p-3 rounded-lg border border-white/[0.06] text-zinc-200 leading-relaxed">
              {ragResponse.answer}
            </p>
          </div>

          {/* Interactive Source Citations & Linked Snippets */}
          {ragResponse.citations.length > 0 && (
            <div className="pt-2 border-t border-white/[0.06] space-y-2">
              <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider block">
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
                      className={`p-2.5 rounded-lg border text-xs cursor-pointer transition-all duration-200 ${
                        isActive
                          ? 'bg-cyan-500/[0.08] border-cyan-400/70 shadow-[0_0_20px_-3px_rgba(6,182,212,0.35)]'
                          : 'bg-[#0f0f12] border-white/[0.06] hover:border-cyan-500/35'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-[10px] tabular-mono px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 shrink-0">
                            [{num}]
                          </span>
                          <FileText className="w-3 h-3 text-cyan-400 shrink-0" />
                          <strong className="text-zinc-200 truncate">{cit.source_name}</strong>
                          {cit.page_number && (
                            <span className="text-[10px] tabular-mono text-zinc-500 shrink-0">p.{cit.page_number}</span>
                          )}
                        </div>
                        <span className="text-[10px] tabular-mono text-emerald-300 shrink-0">
                          {Math.round(cit.similarity_score * 100)}%
                        </span>
                      </div>
                      {matchingChunk && (
                        <p className="mt-1.5 text-[11px] text-zinc-400 line-clamp-2 tabular-mono leading-relaxed">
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
