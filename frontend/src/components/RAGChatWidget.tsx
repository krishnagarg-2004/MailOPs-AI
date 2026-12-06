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
    <div className="rounded border border-outline-variant bg-surface-container-low p-4 sm:p-5 space-y-3.5 text-on-surface font-body">
      <div className="border-b border-outline-variant pb-3 flex items-center justify-between">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-on-surface flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            <span>Grounded RAG Assistant</span>
          </h3>
          <p className="text-xs text-on-surface-variant mt-0.5">
            Ask questions grounded strictly in your emails and OCR documents with interactive source citations.
          </p>
        </div>
        {isLoading && (
          <span className="flex items-center gap-1.5 text-[10px] tabular-mono text-primary">
            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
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
          className="flex-1 bg-surface-container-lowest border border-outline-variant rounded px-3.5 py-2 text-xs text-on-surface placeholder-outline focus:outline-none focus:border-primary transition"
        />
        <button
          type="submit"
          disabled={isLoading}
          className="bg-primary hover:bg-primary-container text-on-primary text-xs px-4 py-2 rounded font-medium disabled:opacity-50 flex items-center gap-1.5 transition-colors"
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
        <div className="bg-surface-container-lowest p-3.5 rounded border border-outline-variant space-y-3">
          <div className="text-xs text-on-surface leading-relaxed font-body">
            <div className="flex items-center justify-between mb-1.5">
              <span className="font-semibold text-primary uppercase tracking-wider text-[10px]">
                Synthesized Answer · Grounded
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
                        className={`text-[10px] tabular-mono px-1.5 py-0.5 rounded border transition-colors ${
                          isActive
                            ? 'bg-primary text-on-primary border-primary font-bold'
                            : 'bg-primary-soft text-on-primary-soft border-primary/20 hover:bg-primary/20'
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
            <p className="bg-surface-container-low p-3 rounded border border-outline-variant text-on-surface leading-relaxed">
              {ragResponse.answer}
            </p>
          </div>

          {/* Interactive Source Citations & Linked Snippets */}
          {ragResponse.citations.length > 0 && (
            <div className="pt-2 border-t border-outline-variant space-y-2">
              <span className="text-[10px] font-semibold text-on-surface-variant uppercase tracking-wider block">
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
                      className={`p-2.5 rounded border text-xs cursor-pointer transition-colors ${
                        isActive
                          ? 'bg-primary-soft/60 border-primary'
                          : 'bg-surface-container-low border-outline-variant hover:border-primary/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-[10px] tabular-mono px-1.5 py-0.5 rounded bg-primary-soft text-on-primary-soft shrink-0">
                            [{num}]
                          </span>
                          <FileText className="w-3 h-3 text-primary shrink-0" />
                          <strong className="text-on-surface truncate">{cit.source_name}</strong>
                          {cit.page_number && (
                            <span className="text-[10px] tabular-mono text-on-surface-variant shrink-0">p.{cit.page_number}</span>
                          )}
                        </div>
                        <span className="text-[10px] tabular-mono text-on-success-container bg-success-container px-1.5 py-0.5 rounded shrink-0">
                          {Math.round(cit.similarity_score * 100)}%
                        </span>
                      </div>
                      {matchingChunk && (
                        <p className="mt-1.5 text-[11px] text-on-surface-variant line-clamp-2 tabular-mono leading-relaxed">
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
