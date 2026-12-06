import React, { useEffect, useState } from 'react';
import {
  Network,
  RefreshCw,
  Search,
  Zap,
  Grid,
  GitCommit,
} from 'lucide-react';
import { ActionGraphWidget } from '../components/ActionGraphWidget';
import { InteractiveActionGraph } from '../components/InteractiveActionGraph';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { DependencyChainResponse, GraphEdgeResult, GraphNodeResult } from '../types/graph';

export const ActionGraphView: React.FC = () => {
  const { toast } = useToast();
  const [nodes, setNodes] = useState<GraphNodeResult[]>([]);
  const [edges, setEdges] = useState<GraphEdgeResult[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'canvas' | 'grid'>('canvas');
  const [dependencyChain, setDependencyChain] = useState<DependencyChainResponse | null>(null);

  // Node Filters
  const [nodeTypeFilter, setNodeTypeFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const fetchGraphData = async () => {
    try {
      setIsLoading(true);
      const res = await api.getGraphVisual();
      setNodes(res.nodes);
      setEdges(res.edges);
    } catch {
      // Ignore background errors
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchGraphData();
  }, []);

  const handleRebuildGraph = async () => {
    try {
      setIsLoading(true);
      await api.rebuildGraph();
      await fetchGraphData();
      toast.success('Action graph successfully rebuilt!');
    } catch (err: any) {
      const msg = err?.message === 'Failed to fetch'
        ? 'Connection to backend failed (service may be waking up or restarting). Please retry in a few moments.'
        : (err?.message || 'Rebuild failed');
      toast.error(`Graph Rebuild Error: ${msg}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleNodeClick = async (node: GraphNodeResult) => {
    setSelectedNodeId(node.id);
    if (node.node_type === 'ACTION_ITEM' && node.entity_reference_id) {
      try {
        const chain = await api.getGraphDependencies(node.entity_reference_id);
        setDependencyChain(chain);
      } catch {
        setDependencyChain(null);
      }
    } else {
      setDependencyChain(null);
    }
  };

  // Filter nodes by selected type and search query
  const filteredNodes = nodes.filter((n) => {
    const matchesSearch =
      !searchQuery ||
      n.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.node_type.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    if (nodeTypeFilter === 'ALL') return true;
    return n.node_type === nodeTypeFilter;
  });

  const visibleNodeIds = new Set(filteredNodes.map((n) => n.id));

  // Edges are visible only if both source and target are visible
  const filteredEdges = edges.filter(
    (e) => visibleNodeIds.has(e.source_node_id) && visibleNodeIds.has(e.target_node_id)
  );

  return (
    <div className="flex-1 bg-surface-container-lowest border-x border-outline-variant p-6 font-body space-y-5">
      <div className="flex flex-wrap items-center justify-between border-b border-outline-variant pb-4 gap-3">
        <div>
          <h2 className="font-headline text-2xl font-bold text-on-surface flex items-center gap-2">
            <span>Operational Action Graph</span>
            <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-primary-soft text-on-primary-soft tracking-wider font-medium">
              BFS Dependency Engine
            </span>
          </h2>
          <p className="text-xs text-on-surface-variant mt-0.5">
            Visualize relational dependencies across email threads, action items, documents, and risks with BFS traversal.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleRebuildGraph}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 rounded bg-primary hover:bg-primary-container text-on-primary text-xs font-medium px-3 py-1.5 disabled:opacity-50 transition-colors"
            title="Scan all synced emails and actions to construct the dependency graph"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>{isLoading ? 'Syncing...' : 'Auto-Generate Graph'}</span>
          </button>

          <div className="inline-flex gap-1 rounded bg-surface-container-low p-0.5 border border-outline-variant text-xs">
            <button
              onClick={() => setViewMode('canvas')}
              className={`px-2.5 py-1 rounded font-medium transition-colors flex items-center gap-1 ${
                viewMode === 'canvas'
                  ? 'bg-primary-soft text-on-primary-soft font-semibold'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <Network className="w-3 h-3 text-primary" />
              <span>Canvas</span>
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`px-2.5 py-1 rounded font-medium transition-colors flex items-center gap-1 ${
                viewMode === 'grid'
                  ? 'bg-primary-soft text-on-primary-soft font-semibold'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <Grid className="w-3 h-3 text-primary" />
              <span>Grid</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 bg-surface-container-low border border-outline-variant p-3 rounded">
        <div className="flex flex-wrap items-center gap-1 text-xs">
          <span className="text-on-surface-variant text-[10px] uppercase font-semibold tracking-wider mr-1">Filter:</span>
          {[
            { id: 'ALL', label: 'All' },
            { id: 'ACTION_ITEM', label: 'Actions' },
            { id: 'EMAIL_THREAD', label: 'Threads' },
            { id: 'DOCUMENT', label: 'Documents' },
            { id: 'DECISION', label: 'Decisions' },
            { id: 'RISK', label: 'Risks' },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setNodeTypeFilter(cat.id)}
              className={`px-2.5 py-1 rounded font-medium transition-colors ${
                nodeTypeFilter === cat.id
                  ? 'bg-primary-soft text-on-primary-soft font-semibold'
                  : 'bg-surface-container-lowest text-on-surface-variant hover:text-on-surface border border-outline-variant'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3 h-3 text-on-surface-variant absolute left-2.5 top-2" />
            <input
              type="text"
              placeholder="Search nodes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-surface-container-lowest border border-outline-variant rounded text-xs pl-7 pr-3 py-1.5 text-on-surface placeholder-outline focus:outline-none focus:border-primary w-44 transition"
            />
          </div>
          <span className="text-[10px] text-on-surface-variant tabular-mono px-2 py-0.5 rounded bg-surface-container-lowest border border-outline-variant">
            {filteredNodes.length}/{nodes.length}
          </span>
        </div>
      </div>

      {/* Visual Canvas or Empty State */}
      {nodes.length === 0 && !isLoading ? (
        <div className="rounded border border-outline-variant bg-surface-container-low p-10 text-center space-y-4">
          <div className="mx-auto w-12 h-12 rounded bg-surface-container-lowest border border-outline-variant flex items-center justify-center text-primary">
            <Network className="w-6 h-6" />
          </div>
          <div className="max-w-xl mx-auto space-y-1">
            <h3 className="font-headline text-base font-semibold text-on-surface">Action Graph Not Yet Generated</h3>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              Action Graph automatically maps relationships between your emails, extracted action items, stakeholders, decisions, and risks into a navigable knowledge and dependency graph.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 max-w-3xl mx-auto text-left pt-2">
            <div className="bg-surface-container-lowest p-3.5 rounded border border-outline-variant">
              <Zap className="w-4 h-4 text-primary" />
              <h4 className="text-xs font-semibold text-on-surface mt-2">Action Dependencies</h4>
              <p className="text-[11px] text-on-surface-variant mt-0.5">
                Identifies which tasks depend on prerequisites before processing.
              </p>
            </div>
            <div className="bg-surface-container-lowest p-3.5 rounded border border-outline-variant">
              <Search className="w-4 h-4 text-secondary" />
              <h4 className="text-xs font-semibold text-on-surface mt-2">BFS Path Traversal</h4>
              <p className="text-[11px] text-on-surface-variant mt-0.5">
                Walks multi-hop dependency chains to find root-cause blockers.
              </p>
            </div>
            <div className="bg-surface-container-lowest p-3.5 rounded border border-outline-variant">
              <GitCommit className="w-4 h-4 text-success" />
              <h4 className="text-xs font-semibold text-on-surface mt-2">Stakeholder Mapping</h4>
              <p className="text-[11px] text-on-surface-variant mt-0.5">
                Links senders, recipients, and assignees directly to their tasks.
              </p>
            </div>
          </div>

          <div className="pt-2">
            <button
              onClick={handleRebuildGraph}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 rounded bg-primary hover:bg-primary-container text-on-primary px-5 py-2 text-xs font-medium transition-colors"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Auto-Generate Action Graph from Mailbox</span>
            </button>
          </div>
        </div>
      ) : viewMode === 'canvas' ? (
        <InteractiveActionGraph
          nodes={filteredNodes}
          edges={filteredEdges}
          onNodeClick={handleNodeClick}
          selectedNodeId={selectedNodeId}
        />
      ) : (
        <ActionGraphWidget
          nodes={filteredNodes}
          edges={filteredEdges}
          onNodeClick={handleNodeClick}
          onRebuildGraph={handleRebuildGraph}
          isLoading={isLoading}
        />
      )}

      {/* BFS Dependency Chain Resolution Drawer */}
      {dependencyChain && (
        <div className="bg-surface-container-low border border-outline-variant rounded p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-outline-variant pb-2">
            <h3 className="font-headline text-xs font-semibold text-on-surface flex items-center gap-1.5">
              <Network className="w-3.5 h-3.5 text-primary" />
              <span>BFS Dependency Chain Resolution</span>
            </h3>
            <span className="text-[10px] bg-primary-soft text-on-primary-soft tabular-mono px-2 py-0.5 rounded">
              Action: {dependencyChain.action_label}
            </span>
          </div>

          <div className="space-y-1.5 text-xs">
            <span className="text-on-surface-variant font-medium block text-[11px]">
              Blocking Prerequisite Nodes ({dependencyChain.blocking_nodes.length}):
            </span>

            {dependencyChain.blocking_nodes.length === 0 ? (
              <p className="text-on-surface-variant italic">No prerequisite blocking nodes identified for this action item.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {dependencyChain.blocking_nodes.map((node) => (
                  <div key={node.id} className="bg-surface-container-lowest p-3 rounded border border-outline-variant space-y-0.5">
                    <span className="text-[10px] tabular-mono text-primary uppercase tracking-wider block">
                      {node.node_type}
                    </span>
                    <p className="font-medium text-on-surface">{node.label}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
