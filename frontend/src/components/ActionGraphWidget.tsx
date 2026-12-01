import React, { useEffect, useState } from 'react';
import { Grid, RefreshCw, X } from 'lucide-react';
import { GraphEdgeResult, GraphNodeResult } from '../types/graph';

interface ActionGraphWidgetProps {
  nodes?: GraphNodeResult[];
  edges?: GraphEdgeResult[];
  onNodeClick?: (node: GraphNodeResult) => void;
  onRebuildGraph?: () => void;
  isLoading?: boolean;
}

export const ActionGraphWidget: React.FC<ActionGraphWidgetProps> = ({
  nodes = [],
  edges = [],
  onNodeClick,
  onRebuildGraph,
  isLoading = false,
}) => {
  const [selectedNode, setSelectedNode] = useState<GraphNodeResult | null>(null);
  const [filterType, setFilterType] = useState<string>('ALL');

  useEffect(() => {
    if (
      selectedNode &&
      !nodes.some((node) => node.id === selectedNode.id)
    ) {
      setSelectedNode(null);
    }
  }, [nodes, selectedNode]);

  const filteredNodes = filterType === 'ALL'
    ? nodes
    : nodes.filter((n) => n.node_type === filterType);

  const getNodeColor = (type: string) => {
    switch (type) {
      case 'ACTION_ITEM':
        return 'bg-cyan-500/10 text-cyan-200 border-cyan-500/30';
      case 'EMAIL_MESSAGE':
      case 'EMAIL_THREAD':
        return 'bg-white/[0.04] text-zinc-200 border-white/[0.08]';
      case 'INVOICE':
        return 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30';
      case 'CONTRACT':
        return 'bg-indigo-500/10 text-indigo-300 border-indigo-500/30';
      case 'PERSON':
        return 'bg-white/[0.03] text-zinc-300 border-white/[0.06]';
      default:
        return 'bg-white/[0.03] text-zinc-300 border-white/[0.06]';
    }
  };

  const handleNodeSelect = (node: GraphNodeResult) => {
    setSelectedNode(node);
    if (onNodeClick) {
      onNodeClick(node);
    }
  };

  return (
    <div className="glass accent-top rounded-2xl p-4 sm:p-5 space-y-3.5 text-slate-100 font-sans">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b hairline pb-3">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-white flex items-center gap-1.5">
            <Grid className="w-3.5 h-3.5 text-sky-400" />
            <span>Action Graph Grid</span>
            <span className="text-[10px] text-slate-400 tabular-mono">
              ({nodes.length} nodes, {edges.length} edges)
            </span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Relational dependency inventory across emails, actions, documents, and risks.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="glass-inset rounded-xl text-xs px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-sky-500/60 transition"
          >
            <option value="ALL">All Types</option>
            <option value="ACTION_ITEM">Action Tasks</option>
            <option value="EMAIL_MESSAGE">Emails</option>
            <option value="INVOICE">Invoices</option>
            <option value="CONTRACT">Contracts</option>
            <option value="PERSON">People</option>
          </select>

          <button
            onClick={onRebuildGraph}
            disabled={isLoading}
            className="btn-ghost text-xs px-3 py-1.5 disabled:opacity-50"
          >
            <RefreshCw className={`w-3 h-3 text-sky-400 ${isLoading ? 'animate-spin' : ''}`} />
            <span>{isLoading ? 'Rebuilding...' : 'Rebuild'}</span>
          </button>
        </div>
      </div>

      {/* Node Grid Layout */}
      {filteredNodes.length === 0 ? (
        <div className="text-center py-10 text-xs text-slate-500">
          No nodes found for this filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-96 overflow-y-auto pr-1">
          {filteredNodes.map((node) => (
            <div
              key={node.id}
              onClick={() => handleNodeSelect(node)}
              className={`border rounded-xl p-3 cursor-pointer transition-all duration-200 ${getNodeColor(node.node_type)} ${
                selectedNode?.id === node.id ? 'ring-1 ring-sky-400 shadow-[0_0_20px_-4px_rgba(56,189,248,0.45)]' : 'hover:border-sky-500/35'
              }`}
            >
              <div className="flex items-center justify-between text-[10px] tabular-mono tracking-wider uppercase mb-1 opacity-75">
                <span>{node.node_type}</span>
              </div>
              <div className="font-medium text-xs text-slate-100 truncate">{node.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Selected Node Drawer */}
      {selectedNode && (
        <div className="glass-inset p-3.5 rounded-xl space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-medium text-sky-400 text-xs">Node Properties ({selectedNode.node_type})</span>
            <button
              onClick={() => setSelectedNode(null)}
              className="text-slate-400 hover:text-white p-1 rounded-md transition"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="font-medium text-slate-200">{selectedNode.label}</p>
          <pre className="bg-ink/70 p-2.5 rounded-xl font-mono text-[11px] text-slate-300 overflow-x-auto leading-relaxed border border-white/[0.06]">
            {JSON.stringify(selectedNode.properties, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
};
