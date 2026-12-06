import React, { useState } from 'react';
import {
  Calendar,
  Check,
  CheckCircle,
  X,
  ChevronDown,
  ChevronRight,
  Info,
  AlertTriangle,
  ExternalLink,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { AIAnalysisResult, ActionStatusEnum, ExtractedActionItem } from '../types/ai';
import { api } from '../services/api';

interface EmailAnalysisCardProps {
  analysis: AIAnalysisResult;
  onActionStatusChange?: (actionId: string, newStatus: ActionStatusEnum) => void;
  onReanalyze?: () => void;
  isReanalyzing?: boolean;
}

export const EmailAnalysisCard: React.FC<EmailAnalysisCardProps> = ({
  analysis,
  onActionStatusChange,
  onReanalyze,
  isReanalyzing = false,
}) => {
  const { toast } = useToast();
  const [showEvidence, setShowEvidence] = useState(false);
  const [showExplainability, setShowExplainability] = useState(false);
  const [schedulingId, setSchedulingId] = useState<string | null>(null);
  const [scheduledLinks, setScheduledLinks] = useState<Record<string, string>>({});

  const handleScheduleAction = async (item: ExtractedActionItem) => {
    try {
      setSchedulingId(item.id);
      const res = await api.scheduleActionItem(item.id, `[MailOps] ${item.description}`);
      setScheduledLinks((prev) => ({ ...prev, [item.id]: res.calendar_url }));
      if (onActionStatusChange) {
        onActionStatusChange(item.id, 'CONFIRMED');
      }
      toast.success('Action item successfully scheduled on Google Calendar!');
    } catch (err: any) {
      toast.error(`Scheduling error: ${err.message}`);
    } finally {
      setSchedulingId(null);
    }
  };

  const getPriorityBadge = (p: string) => {
    switch (p) {
      case 'HIGH':
        return 'bg-secondary-soft text-on-secondary-soft border-secondary/20 font-semibold';
      case 'MEDIUM':
        return 'bg-warning-container text-on-warning-container border-warning/20';
      case 'LOW':
        return 'bg-surface-container-low text-on-surface-variant border-outline-variant';
      default:
        return 'bg-surface-container-low text-on-surface-variant border-outline-variant';
    }
  };

  const getIntentBadge = (intent: string) => {
    switch (intent) {
      case 'WORK_REQUEST':
      case 'URGENT_ACTION':
        return 'bg-secondary-soft text-on-secondary-soft border-secondary/20 font-semibold';
      case 'FINANCIAL_INVOICE':
      case 'CONTRACT_LEGAL':
        return 'bg-primary-soft text-on-primary-soft border-primary/20 font-medium';
      default:
        return 'bg-surface-container-low text-on-surface-variant border-outline-variant';
    }
  };

  const getConfidenceLevel = (score: number) => {
    if (score >= 0.9) return { label: 'High Confidence', color: 'text-on-success-container', bg: 'bg-success-container border-success/25' };
    if (score >= 0.75) return { label: 'Moderate', color: 'text-on-primary-soft', bg: 'bg-primary-soft border-primary/25' };
    return { label: 'Needs Review', color: 'text-on-warning-container', bg: 'bg-warning-container border-warning/25' };
  };

  const conf = getConfidenceLevel(analysis.confidence_score);

  return (
    <div className="rounded border border-outline-variant bg-surface-container-lowest p-4 space-y-3.5 font-body text-on-surface overflow-hidden break-words">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-outline-variant pb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex items-center gap-1 mr-1 text-on-surface-variant text-[10px] uppercase tracking-wider font-semibold">
            <Sparkles className="w-3 h-3 text-primary" />
            <span>AI Intelligence</span>
          </div>

          <span className={`text-[11px] px-2 py-0.5 rounded border ${getIntentBadge(analysis.intent)}`}>
            {analysis.intent.replace('_', ' ')}
          </span>
          <span className={`text-[11px] px-2 py-0.5 rounded border ${getPriorityBadge(analysis.priority)}`}>
            {analysis.priority}
          </span>
          {analysis.sentiment && (
            <span className="text-[11px] px-2 py-0.5 rounded bg-surface-container-low text-on-surface-variant border border-outline-variant font-medium">
              {analysis.sentiment === 'NEGATIVE' ? 'Negative Risk' : analysis.sentiment === 'POSITIVE' ? 'Positive' : 'Neutral'}
            </span>
          )}
        </div>

        {/* Visual Confidence Gauge */}
        <div className="flex items-center gap-2 text-xs shrink-0">
          <div className={`flex items-center gap-1.5 px-2 py-0.5 rounded border ${conf.bg}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${analysis.confidence_score >= 0.9 ? 'bg-success' : 'bg-primary'}`} />
            <span className={`font-semibold text-xs ${conf.color} tabular-mono`}>
              {(analysis.confidence_score * 100).toFixed(0)}%
            </span>
            <span className="text-on-surface-variant text-[10px]">({conf.label})</span>
          </div>
          <button
            onClick={() => setShowExplainability(!showExplainability)}
            className="text-[11px] text-on-surface-variant hover:text-on-surface transition font-medium flex items-center gap-1"
          >
            <Info className="w-3 h-3" />
            {showExplainability ? 'Hide' : 'Details'}
          </button>
          {onReanalyze && (
            <button
              onClick={onReanalyze}
              disabled={isReanalyzing}
              title="Re-run AI extraction with live Gemini model"
              className="text-[11px] text-on-surface-variant hover:text-primary transition font-medium flex items-center gap-1 disabled:opacity-50"
            >
              <RefreshCw className={`w-3 h-3 ${isReanalyzing ? 'animate-spin text-primary' : ''}`} />
              <span>{isReanalyzing ? 'Updating...' : 'Re-analyze'}</span>
            </button>
          )}
        </div>
      </div>

      {/* AI Explainability & Verification Drawer */}
      {showExplainability && (
        <div className="bg-surface-container-low border border-outline-variant p-3 rounded space-y-2 text-xs">
          <div className="flex items-center justify-between text-on-surface font-medium border-b border-outline-variant pb-1.5">
            <span className="text-xs">Model Explainability Breakdown</span>
            <code className="text-[10px] text-primary tabular-mono">{analysis.model_name} (v{analysis.prompt_version})</code>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-on-surface-variant pt-1">
            <div>
              <strong className="text-on-surface block mb-0.5">Intent Reasoning:</strong>
              <span>Classified as <code className="text-on-surface tabular-mono">{analysis.intent}</code> based on explicit operational requests in text.</span>
            </div>
            <div>
              <strong className="text-on-surface block mb-0.5">Priority Calculation:</strong>
              <span>Weighted as <code className="text-on-surface tabular-mono">{analysis.priority}</code> based on detected deadlines and SLA commitments.</span>
            </div>
          </div>
        </div>
      )}

      {/* Executive Summary */}
      <div>
        <h4 className="text-[10px] font-semibold text-on-surface-variant uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-primary"></span>
          Executive Summary
        </h4>
        <p className="text-xs text-on-surface leading-relaxed bg-surface-container-low border border-outline-variant border-l-2 border-l-primary p-3 rounded-r">
          {analysis.summary}
        </p>
      </div>

      {/* Evidence-Grounded Rationale */}
      <div>
        <h4 className="text-[10px] font-semibold text-on-surface-variant uppercase tracking-wider mb-1">Rationale</h4>
        <p className="text-xs text-on-surface-variant italic">"{analysis.rationale}"</p>
      </div>

      {/* Extracted Actions & Intelligence Items */}
      {analysis.extracted_items && analysis.extracted_items.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-[10px] font-semibold text-on-surface-variant uppercase tracking-wider flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-primary"></span>
            Extracted Action Items ({analysis.extracted_items.length})
          </h4>
          <div className="space-y-1.5">
            {analysis.extracted_items.map((item: ExtractedActionItem) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-3 bg-surface-container-low p-3 rounded border border-outline-variant"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] tabular-mono tracking-wider px-1.5 py-0.5 rounded bg-primary-soft text-on-primary-soft">
                      {item.item_type}
                    </span>
                    <span className="text-xs font-medium text-on-surface truncate">{item.description}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-on-surface-variant">
                    {item.assignee && <span>Assignee: <strong className="text-on-surface">{item.assignee}</strong></span>}
                    {item.due_date && <span>Due: <strong className="text-primary tabular-mono">{new Date(item.due_date).toLocaleDateString()}</strong></span>}
                    {!item.is_evidence_valid && (
                      <span className="text-on-secondary-soft bg-secondary-soft px-1.5 py-0.5 rounded text-[10px] flex items-center gap-1" title="Evidence snippet not found verbatim in email text">
                        <AlertTriangle className="w-2.5 h-2.5" /> Invalid Evidence
                      </span>
                    )}
                  </div>
                </div>

                {/* Human-in-the-Loop Action Status Controls */}
                <div className="flex items-center gap-1.5 shrink-0">
                  {scheduledLinks[item.id] ? (
                    <a
                      href={scheduledLinks[item.id]}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] px-2.5 py-1 rounded bg-success-container text-on-success-container font-medium flex items-center gap-1"
                      title="Open in Google Calendar"
                    >
                      <Calendar className="w-3 h-3" />
                      <span>GCal</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  ) : (
                    <button
                      onClick={() => handleScheduleAction(item)}
                      disabled={schedulingId === item.id}
                      className="text-[11px] px-2.5 py-1 rounded bg-surface-container-lowest text-on-surface hover:bg-surface-container border border-outline-variant font-medium transition flex items-center gap-1 disabled:opacity-50"
                      title="Schedule Deadline into Google Calendar"
                    >
                      <Calendar className="w-3 h-3 text-primary" />
                      <span>{schedulingId === item.id ? 'Syncing...' : 'GCal'}</span>
                    </button>
                  )}

                  {item.status === 'PENDING' ? (
                    <>
                      <button
                        onClick={() => onActionStatusChange && onActionStatusChange(item.id, 'CONFIRMED')}
                        className="text-[11px] px-2.5 py-1 rounded bg-surface-container-lowest text-on-surface hover:bg-surface-container border border-outline-variant font-medium transition flex items-center gap-1"
                      >
                        <Check className="w-3 h-3" />
                        <span>Confirm</span>
                      </button>
                      <button
                        onClick={() => onActionStatusChange && onActionStatusChange(item.id, 'COMPLETED')}
                        className="text-[11px] px-2.5 py-1 rounded bg-primary hover:bg-primary-container text-on-primary font-medium transition flex items-center gap-1"
                        title="Mark Complete"
                      >
                        <CheckCircle className="w-3 h-3" />
                        <span>Complete</span>
                      </button>
                      <button
                        onClick={() => onActionStatusChange && onActionStatusChange(item.id, 'DISMISSED')}
                        className="text-[11px] px-2 py-1 rounded bg-surface-container-lowest text-on-surface-variant hover:text-on-surface border border-outline-variant font-medium transition"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </>
                  ) : (
                    <span className={`text-[10px] px-2 py-0.5 rounded tabular-mono font-medium border ${
                      item.status === 'COMPLETED' || item.status === 'CONFIRMED'
                        ? 'bg-success-container text-on-success-container border-success/25'
                        : 'bg-surface-container text-on-surface-variant border-outline-variant'
                    }`}>
                      {item.status}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Supporting Evidence Drawer Toggle */}
      {analysis.extracted_items && analysis.extracted_items.some((i) => i.evidence_snippet) && (
        <div className="border-t border-outline-variant pt-2.5">
          <button
            onClick={() => setShowEvidence(!showEvidence)}
            className="text-xs text-on-surface-variant hover:text-on-surface font-medium flex items-center gap-1.5 transition"
          >
            {showEvidence ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            <span>Grounding Evidence Snippets</span>
          </button>
          {showEvidence && (
            <div className="mt-2 space-y-2 bg-surface-container-low p-3 rounded border border-outline-variant text-xs">
              {analysis.extracted_items.map((item: ExtractedActionItem) =>
                item.evidence_snippet ? (
                  <div key={`ev-${item.id}`} className="space-y-1 border-b border-outline-variant pb-2 last:border-b-0 last:pb-0">
                    <span className="text-[11px] font-medium text-on-surface">{item.description}:</span>
                    <blockquote className="text-on-surface-variant italic border-l-2 border-primary pl-2.5 text-xs">
                      "{item.evidence_snippet}"
                    </blockquote>
                  </div>
                ) : null
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
