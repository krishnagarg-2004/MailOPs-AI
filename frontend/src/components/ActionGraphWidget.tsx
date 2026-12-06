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
        return 'bg-secondary-soft text-on-secondary-soft border-secondary/30';
      case 'EMAIL_MESSAGE':
      case 'EMAIL_THREAD':
        return 'bg-surface-container-lowest text-on-surface border-outline-variant';
      case 'INVOICE':
        return 'bg-success-container text-on-success-container border-success/30';
      case 'CONTRACT':
        return 'bg-primary-soft text-on-primary-soft border-primary/25';
      case 'PERSON':
        return 'bg-surface-container-low text-on-surface border-outline-variant';
      default:
        return 'bg-surface-container-lowest text-on-surface border-outline-variant';
    }
  };

  const handleNodeSelect = (node: GraphNodeResult) => {
    setSelectedNode(node);
    if (onNodeClick) {
      onNodeClick(node);
    }
  };

  return (
    <div className="rounded border border-outline-variant bg-surface-container-low p-4 sm:p-5 space-y-3.5 text-on-surface font-body">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant pb-3">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-on-surface flex items-center gap-1.5">
            <Grid className="w-3.5 h-3.5 text-primary" />
            <span>Action Graph Grid</span>
            <span className="text-[10px] text-on-surface-variant tabular-mono">
              ({nodes.length} nodes, {edges.length} edges)
            </span>
          </h3>
          <p className="text-xs text-on-surface-variant mt-0.5">
            Relational dependency inventory across emails, actions, documents, and risks.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="bg-surface-container-lowest border border-outline-variant rounded text-xs px-2.5 py-1.5 text-on-surface focus:outline-none focus:border-primary transition"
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
            className="bg-surface-container-lowest hover:bg-surface-container text-on-surface border border-outline-variant text-xs px-3 py-1.5 rounded font-medium disabled:opacity-50 flex items-center gap-1.5 transition-colors"
          >
            <RefreshCw className={`w-3 h-3 text-primary ${isLoading ? 'animate-spin' : ''}`} />
            <span>{isLoading ? 'Rebuilding...' : 'Rebuild'}</span>
          </button>
        </div>
      </div>

      {/* Node Grid Layout */}
      {filteredNodes.length === 0 ? (
        <div className="text-center py-10 text-xs text-on-surface-variant">
          No nodes found for this filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-96 overflow-y-auto pr-1">
          {filteredNodes.map((node) => (
            <div
              key={node.id}
              onClick={() => handleNodeSelect(node)}
              className={`border rounded p-3 cursor-pointer transition-colors ${getNodeColor(node.node_type)} ${
                selectedNode?.id === node.id ? 'ring-2 ring-primary' : 'hover:border-primary/50'
              }`}
            >
              <div className="flex items-center justify-between text-[10px] tabular-mono tracking-wider uppercase mb-1 opacity-75">
                <span>{node.node_type}</span>
              </div>
              <div className="font-medium text-xs text-on-surface truncate">{node.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Selected Node Drawer */}
      {selectedNode && (
        <div className="bg-surface-container-lowest p-3.5 rounded border border-outline-variant space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-primary text-xs">Node Properties ({selectedNode.node_type})</span>
            <button
              onClick={() => setSelectedNode(null)}
              className="text-on-surface-variant hover:text-on-surface p-1 rounded transition"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="font-medium text-on-surface">{selectedNode.label}</p>
          <pre className="bg-surface-container-low p-2.5 rounded font-mono text-[11px] text-on-surface overflow-x-auto leading-relaxed border border-outline-variant">
            {JSON.stringify(selectedNode.properties, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
};
