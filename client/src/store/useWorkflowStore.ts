import { create } from 'zustand';
import { temporal, TemporalState } from 'zundo';
import { shallow } from 'zustand/shallow';
import {
  Connection,
  Edge,
  EdgeChange,
  Node,
  NodeChange,
  addEdge,
  OnNodesChange,
  OnEdgesChange,
  OnConnect,
  applyNodeChanges,
  applyEdgeChanges,
} from '@xyflow/react';
import { validateWorkflow } from '@/services/api';

export type NodeData = {
  label: string;
  description?: string;
  assignee?: string;
  dueDate?: string;
  approverRole?: string;
  autoApproveThreshold?: number;
  actionType?: string;
  actionParams?: Record<string, string>;
  endMessage?: string;
  isSummary?: boolean;
  metadata?: Record<string, string>;
  // Validation & Execution State
  validationError?: string;
  executionStatus?: 'pending' | 'running' | 'completed' | 'failed' | 'waiting';
  [key: string]: any;
};

interface WorkflowState {
  nodes: Node<NodeData>[];
  edges: Edge[];
  selectedNodeId: string | null;
  simulationLog: string[];
  isSimulationOpen: boolean;
  isDragging: boolean;
  
  onNodesChange: OnNodesChange;
  onEdgesChange: OnEdgesChange;
  onConnect: OnConnect;
  addNode: (node: Node) => void;
  deleteNode: (id: string) => void;
  setSelectedNodeId: (id: string | null) => void;
  updateNodeData: (id: string, data: Partial<NodeData>) => void;
  setSimulationLog: (logs: string[]) => void;
  setSimulationOpen: (isOpen: boolean) => void;
  setIsDragging: (isDragging: boolean) => void;
  
  // New actions
  validateGraph: () => boolean;
  setNodeStatus: (id: string, status: NodeData['executionStatus']) => void;
  resetSimulation: () => void;
}

export const useWorkflowStore = create<WorkflowState>()(
  temporal((set, get) => ({
    nodes: [
      {
        id: '1',
        type: 'start',
        position: { x: 250, y: 50 },
        data: { label: 'Start Workflow' },
      },
    ],
    edges: [],
    selectedNodeId: null,
    simulationLog: [],
    isSimulationOpen: false,
    isDragging: false,

    onNodesChange: (changes) => {
      set({
        nodes: applyNodeChanges(changes, get().nodes) as Node<NodeData>[],
      });
      // Clear errors on change
      // get().validateGraph(); // Optional: real-time validation
    },
    onEdgesChange: (changes) => {
      set({
        edges: applyEdgeChanges(changes, get().edges),
      });
    },
    onConnect: (connection) => {
      set({
        edges: addEdge(connection, get().edges),
      });
    },
    addNode: (node) => {
      set({
        nodes: [...get().nodes, node as Node<NodeData>],
      });
    },
    deleteNode: (id) => {
      const { nodes, edges, selectedNodeId } = get();
      set({
        nodes: nodes.filter((n) => n.id !== id),
        edges: edges.filter((e) => e.source !== id && e.target !== id),
        selectedNodeId: selectedNodeId === id ? null : selectedNodeId,
      });
    },
    setSelectedNodeId: (id) => {
      set({ selectedNodeId: id });
    },
    updateNodeData: (id, data) => {
      set({
        nodes: get().nodes.map((node) =>
          node.id === id ? { ...node, data: { ...node.data, ...data } } : node
        ),
      });
    },
    setSimulationLog: (logs) => {
      set({ simulationLog: logs });
    },
    setSimulationOpen: (isOpen) => {
      set({ isSimulationOpen: isOpen });
    },
    setIsDragging: (isDragging) => {
        set({ isDragging });
    },
    
    validateGraph: () => {
        const { nodes, edges } = get();
        const errors = validateWorkflow(nodes, edges);
        
        // Reset all errors first
        const resetNodes = nodes.map(n => ({
            ...n, 
            data: { ...n.data, validationError: undefined }
        }));

        // Apply new errors
        // Currently validateWorkflow returns a list of errors, some general, some specific.
        // We need to parse messages to find node IDs if possible, or just re-run node-level checks here.
        // For simplicity, let's just re-map the errors to nodes if we can match labels or IDs.
        // Actually, let's update validateWorkflow to return nodeIds if possible.
        // For now, I'll do a simple check here for specific node errors.

        const newNodes = resetNodes.map(node => {
            let error = undefined;
            
            // Re-implement basic checks for visual feedback
            if (node.type === 'start') {
                const incoming = edges.filter(e => e.target === node.id);
                if (incoming.length > 0) error = "Start node cannot have incoming connections";
            }
            if (node.type === 'end') {
                const outgoing = edges.filter(e => e.source === node.id);
                if (outgoing.length > 0) error = "End node cannot have outgoing connections";
            }
            
            // Required fields
            if (node.type === 'task' && !node.data.assignee) error = "Missing Assignee";
            if (node.type === 'approval' && !node.data.approverRole) error = "Missing Role";
            if (node.type === 'automated' && !node.data.actionType) error = "Missing Action";

            // Connectivity
            if (node.type !== 'start') {
                 const incoming = edges.filter(e => e.target === node.id);
                 if (incoming.length === 0) error = "Node is unreachable";
            }

            return {
                ...node,
                data: { ...node.data, validationError: error }
            };
        });

        set({ nodes: newNodes });
        return errors.length === 0;
    },

    setNodeStatus: (id, status) => {
        set({
            nodes: get().nodes.map(n => 
                n.id === id ? { ...n, data: { ...n.data, executionStatus: status } } : n
            )
        });
    },

    resetSimulation: () => {
        set({
            nodes: get().nodes.map(n => ({
                ...n,
                data: { ...n.data, executionStatus: undefined }
            })),
            simulationLog: []
        });
    }

  }), {
    // Partialize: Track nodes, edges AND isDragging
    // We include isDragging so we can check it in the equality function
    partialize: (state) => ({
      nodes: state.nodes,
      edges: state.edges,
      isDragging: state.isDragging
    }),
    // Custom Equality: Ignore history updates if isDragging is true
    // This effectively bundles all drag updates into one history step (the one that happens after drag stops)
    equality: (pastState, currentState) => {
        // If we are currently dragging, return true (meaning "equal", so don't update history)
        if (currentState.isDragging) {
            return true;
        }
        
        // Otherwise use standard shallow comparison for nodes/edges
        // We only care about nodes and edges changes
        const nodesChanged = pastState.nodes !== currentState.nodes;
        const edgesChanged = pastState.edges !== currentState.edges;
        
        // If neither changed, they are equal
        return !nodesChanged && !edgesChanged;
    },
    limit: 100 // Limit history stack size
  })
);
