import React, { useEffect, useState } from 'react';
import { Sparkles, AlertCircle } from 'lucide-react';
import { BusinessDocumentExtractionResult, DocumentExtractionResult } from '../types/document';

interface DocumentViewerWidgetProps {
  filename: string;
  extraction?: DocumentExtractionResult;
  businessExtraction?: BusinessDocumentExtractionResult;
  onTriggerProcess?: () => void;
  onTriggerBusinessAnalysis?: () => void;
}

export const DocumentViewerWidget: React.FC<DocumentViewerWidgetProps> = ({
  filename,
  extraction,
  businessExtraction,
  onTriggerProcess,
  onTriggerBusinessAnalysis,
}) => {
  const [activeTab, setActiveTab] = useState<'text' | 'business'>('text');

  useEffect(() => {
    setActiveTab('text');
  }, [filename]);

  return (
    <div className="glass accent-top rounded-2xl p-4 sm:p-5 space-y-4 text-slate-100 font-sans">
      {/* Header Info */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b hairline pb-3">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Document Intelligence</span>
          <span className="text-xs tabular-mono font-medium glass-inset px-2.5 py-1 rounded-md text-slate-200">
            {filename}
          </span>
          {extraction?.is_ocr_applied ? (
            <span className="text-[10px] bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 px-2 py-0.5 rounded-full tabular-mono">
              OCR (Tesseract)
            </span>
          ) : extraction ? (
            <span className="text-[10px] bg-emerald-500/10 text-emerald-300 border border-emerald-500/25 px-2 py-0.5 rounded-full tabular-mono">
              Native Text
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          {(!extraction || extraction.status === 'FAILED') && (
            <button
              onClick={onTriggerProcess}
              className="btn-primary text-xs px-3 py-1.5"
            >
              <Sparkles className="w-3 h-3" />
              <span>{extraction?.status === 'FAILED' ? 'Retry Extraction' : 'Extract Text & OCR'}</span>
            </button>
          )}
          {extraction && !businessExtraction && (
            <button
              onClick={onTriggerBusinessAnalysis}
              className="btn-ghost text-xs px-3 py-1.5"
            >
              <Sparkles className="w-3 h-3 text-sky-400" />
              <span>Analyze Metadata</span>
            </button>
          )}
        </div>
      </div>

      {/* Status Warning if Failed */}
      {extraction?.status === 'FAILED' && (
        <div className="bg-rose-950/30 border border-rose-500/25 rounded-xl p-3 text-xs text-rose-300 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <span><strong>Extraction Error:</strong> {extraction.error_message || 'Document processing failed.'}</span>
        </div>
      )}

      {/* Tabs */}
      {extraction && (
        <>
          <div className="flex items-center gap-1.5 text-xs border-b hairline pb-2">
            <button
              onClick={() => setActiveTab('text')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-all duration-200 ${
                activeTab === 'text'
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-500/35 font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Extracted Text ({extraction.char_count} chars
              {extraction.page_count ? `, ${extraction.page_count} pages` : ''})
            </button>

            {businessExtraction && (
              <button
                onClick={() => setActiveTab('business')}
                className={`px-3 py-1.5 rounded-lg font-medium transition-all duration-200 ${
                  activeTab === 'business'
                    ? 'bg-sky-500/20 text-sky-300 border border-sky-500/35 font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Structured Metadata ({businessExtraction.document_category})
              </button>
            )}
          </div>

          {/* Tab Content: Extracted Text */}
          {activeTab === 'text' && (
            <div className="glass-inset p-4 rounded-xl max-h-80 overflow-y-auto font-mono text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
              {extraction.extracted_text || 'No text extracted.'}
            </div>
          )}

          {/* Tab Content: Business Metadata */}
          {activeTab === 'business' && businessExtraction && (
            <div className="glass-inset p-4 rounded-xl space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-2.5 pb-3 border-b hairline">
                <div className="bg-ink/50 p-3 rounded-xl border border-white/[0.06]">
                  <span className="text-slate-400 block text-[10px] uppercase font-medium">Party / Vendor</span>
                  <strong className="text-slate-100 text-xs mt-0.5 block">
                    {businessExtraction.vendor_or_party || 'N/A'}
                  </strong>
                </div>
                <div className="bg-ink/50 p-3 rounded-xl border border-white/[0.06]">
                  <span className="text-slate-400 block text-[10px] uppercase font-medium">Invoice / Ref #</span>
                  <strong className="text-slate-100 text-xs mt-0.5 block tabular-mono">
                    {businessExtraction.document_reference_number || 'N/A'}
                  </strong>
                </div>
                <div className="bg-ink/50 p-3 rounded-xl border border-white/[0.06]">
                  <span className="text-slate-400 block text-[10px] uppercase font-medium">Financial Total</span>
                  <strong className="text-emerald-400 text-xs mt-0.5 block tabular-mono">
                    {businessExtraction.financial_total !== undefined &&
                      businessExtraction.financial_total !== null
                      ? `$${businessExtraction.financial_total.toLocaleString(undefined, { minimumFractionDigits: 2 })}`
                      : 'N/A'}
                  </strong>
                </div>
                <div className="bg-ink/50 p-3 rounded-xl border border-white/[0.06]">
                  <span className="text-slate-400 block text-[10px] uppercase font-medium">Due Date</span>
                  <strong className="text-sky-300 text-xs mt-0.5 block tabular-mono">
                    {businessExtraction.due_or_expiration_date
                      ? new Date(businessExtraction.due_or_expiration_date).toLocaleDateString()
                      : 'N/A'}
                  </strong>
                </div>
              </div>

              {/* Raw JSON Details */}
              <div>
                <span className="text-slate-400 text-[10px] font-medium uppercase tracking-wider block mb-1">
                  Extracted Payload Attributes
                </span>
                <pre className="bg-ink/70 p-3 rounded-xl border border-white/[0.06] font-mono text-[11px] text-slate-300 overflow-x-auto leading-relaxed">
                  {JSON.stringify(businessExtraction.extracted_data, null, 2)}
                </pre>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
