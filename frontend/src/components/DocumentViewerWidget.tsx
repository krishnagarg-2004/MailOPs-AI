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
    <div className="rounded border border-outline-variant bg-surface-container-low p-4 sm:p-5 space-y-4 text-on-surface font-body">
      {/* Header Info */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant pb-3">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">Document Intelligence</span>
          <span className="text-xs tabular-mono font-medium bg-surface-container-lowest px-2.5 py-1 rounded text-on-surface border border-outline-variant">
            {filename}
          </span>
          {extraction?.is_ocr_applied ? (
            <span className="text-[10px] bg-primary-soft text-on-primary-soft px-2 py-0.5 rounded tabular-mono">
              OCR (Tesseract)
            </span>
          ) : extraction ? (
            <span className="text-[10px] bg-success-container text-on-success-container px-2 py-0.5 rounded tabular-mono">
              Native Text
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          {(!extraction || extraction.status === 'FAILED') && (
            <button
              onClick={onTriggerProcess}
              className="bg-primary hover:bg-primary-container text-on-primary text-xs font-medium px-3 py-1.5 rounded flex items-center gap-1.5 transition-colors"
            >
              <Sparkles className="w-3 h-3" />
              <span>{extraction?.status === 'FAILED' ? 'Retry Extraction' : 'Extract Text & OCR'}</span>
            </button>
          )}
          {extraction && !businessExtraction && (
            <button
              onClick={onTriggerBusinessAnalysis}
              className="bg-surface-container-lowest hover:bg-surface-container text-on-surface border border-outline-variant text-xs font-medium px-3 py-1.5 rounded flex items-center gap-1.5 transition-colors"
            >
              <Sparkles className="w-3 h-3 text-primary" />
              <span>Analyze Metadata</span>
            </button>
          )}
        </div>
      </div>

      {/* Status Warning if Failed */}
      {extraction?.status === 'FAILED' && (
        <div className="bg-secondary-soft border border-secondary/25 rounded p-3 text-xs text-on-secondary-soft flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
          <span><strong>Extraction Error:</strong> {extraction.error_message || 'Document processing failed.'}</span>
        </div>
      )}

      {/* Tabs */}
      {extraction && (
        <>
          <div className="flex items-center gap-1.5 text-xs border-b border-outline-variant pb-2">
            <button
              onClick={() => setActiveTab('text')}
              className={`px-3 py-1.5 rounded font-medium transition-colors ${
                activeTab === 'text'
                  ? 'bg-primary-soft text-on-primary-soft font-semibold'
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
              }`}
            >
              Extracted Text ({extraction.char_count} chars
              {extraction.page_count ? `, ${extraction.page_count} pages` : ''})
            </button>

            {businessExtraction && (
              <button
                onClick={() => setActiveTab('business')}
                className={`px-3 py-1.5 rounded font-medium transition-colors ${
                  activeTab === 'business'
                    ? 'bg-primary-soft text-on-primary-soft font-semibold'
                    : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
                }`}
              >
                Structured Metadata ({businessExtraction.document_category})
              </button>
            )}
          </div>

          {/* Tab Content: Extracted Text */}
          {activeTab === 'text' && (
            <div className="bg-surface-container-lowest border border-outline-variant p-4 rounded max-h-80 overflow-y-auto font-mono text-xs text-on-surface leading-relaxed whitespace-pre-wrap">
              {extraction.extracted_text || 'No text extracted.'}
            </div>
          )}

          {/* Tab Content: Business Metadata */}
          {activeTab === 'business' && businessExtraction && (
            <div className="bg-surface-container-lowest border border-outline-variant p-4 rounded space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-2.5 pb-3 border-b border-outline-variant">
                <div className="bg-surface-container-low p-3 rounded border border-outline-variant">
                  <span className="text-on-surface-variant block text-[10px] uppercase font-medium">Party / Vendor</span>
                  <strong className="text-on-surface text-xs mt-0.5 block">
                    {businessExtraction.vendor_or_party || 'N/A'}
                  </strong>
                </div>
                <div className="bg-surface-container-low p-3 rounded border border-outline-variant">
                  <span className="text-on-surface-variant block text-[10px] uppercase font-medium">Invoice / Ref #</span>
                  <strong className="text-on-surface text-xs mt-0.5 block tabular-mono">
                    {businessExtraction.document_reference_number || 'N/A'}
                  </strong>
                </div>
                <div className="bg-surface-container-low p-3 rounded border border-outline-variant">
                  <span className="text-on-surface-variant block text-[10px] uppercase font-medium">Financial Total</span>
                  <strong className="text-success text-xs mt-0.5 block tabular-mono">
                    {businessExtraction.financial_total !== undefined &&
                      businessExtraction.financial_total !== null
                      ? `$${businessExtraction.financial_total.toLocaleString(undefined, { minimumFractionDigits: 2 })}`
                      : 'N/A'}
                  </strong>
                </div>
                <div className="bg-surface-container-low p-3 rounded border border-outline-variant">
                  <span className="text-on-surface-variant block text-[10px] uppercase font-medium">Due Date</span>
                  <strong className="text-primary text-xs mt-0.5 block tabular-mono">
                    {businessExtraction.due_or_expiration_date
                      ? new Date(businessExtraction.due_or_expiration_date).toLocaleDateString()
                      : 'N/A'}
                  </strong>
                </div>
              </div>

              {/* Raw JSON Details */}
              <div>
                <span className="text-on-surface-variant text-[10px] font-medium uppercase tracking-wider block mb-1">
                  Extracted Payload Attributes
                </span>
                <pre className="bg-surface-container-low p-3 rounded border border-outline-variant font-mono text-[11px] text-on-surface overflow-x-auto leading-relaxed">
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
