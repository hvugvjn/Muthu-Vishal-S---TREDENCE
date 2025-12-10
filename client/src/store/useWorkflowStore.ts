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
      get().validateGraph();
    },
    onConnect: (connection) => {
      set({
        edges: addEdge(connection, get().edges),
      });
      get().validateGraph();
    },
    addNode: (node) => {
      set({
        nodes: [...get().nodes, node as Node<NodeData>],
      });
      get().validateGraph();
    },
    deleteNode: (id) => {
      const { nodes, edges, selectedNodeId } = get();
      set({
        nodes: nodes.filter((n) => n.id !== id),
        edges: edges.filter((e) => e.source !== id && e.target !== id),
        selectedNodeId: selectedNodeId === id ? null : selectedNodeId,
      });
      get().validateGraph();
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
      get().validateGraph();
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
        // Reset all errors first
        const resetNodes = nodes.map(n => ({
            ...n, 
            data: { ...n.data, validationError: undefined }
        }));

        const newNodes = resetNodes.map(node => {
            let error = undefined;
            const incoming = edges.filter(e => e.target === node.id);
            const outgoing = edges.filter(e => e.source === node.id);

            // 1. Structural Validation
            if (node.type === 'start') {
                if (incoming.length > 0) error = "Start node cannot have incoming connections";
                // Check if multiple start nodes exist (global check, but we mark the node)
                const startNodes = nodes.filter(n => n.type === 'start');
                if (startNodes.length > 1) error = "Only one Start node allowed";
            } else if (node.type === 'end') {
                if (outgoing.length > 0) error = "End node cannot have outgoing connections";
                if (incoming.length === 0) error = "Missing Incoming Connection";
            } else {
                // Task, Approval, Automated
                if (incoming.length === 0) error = "Missing Incoming Connection";
                else if (outgoing.length === 0) error = "Unconnected Node";
            }
            
            // 2. Required Fields Validation (Hard Enforcement)
            if (!error) { // Only check fields if structure is okay, or show field errors too? Requirement says "Red border" for both. Let's prioritize field errors if structure is okay, or maybe just overwrite.
                if (node.type === 'task') {
                    if (!node.data.assignee) error = "Missing Assignee";
                    else if (!node.data.dueDate) error = "Missing Due Date";
                } else if (node.type === 'approval') {
                    if (!node.data.approverRole) error = "Missing Role";
                    else if (!node.data.autoApproveThreshold) error = "Missing Threshold";
                } else if (node.type === 'automated') {
                    if (!node.data.actionType) error = "Missing Action";
                    // Check if params are required? Requirement says "All Action Parameters filled"
                    // We assume actionParams is a record. If actionType is selected, we might need to check params.
                    // For now, let's assume if actionType is there, we check if params object exists and has keys if needed.
                    // Simplified: just check actionType for now as params might depend on type.
                    // But requirement says "All Action Parameters filled".
                    // Let's check if actionParams has values corresponding to the keys for the selected action.
                    // Since we don't have the action definition here easily, we'll check if actionParams is not empty if actionType is set.
                    else if (node.data.actionType && (!node.data.actionParams || Object.keys(node.data.actionParams).length === 0)) error = "Missing Parameters";
                 } else if (node.type === 'end') {
                    if (!node.data.endMessage) error = "Missing End Message";
                }
            }

            return {
                ...node,
                data: { ...node.data, validationError: error }
            };
        });

        // Global checks that might affect specific nodes or just return false
        const startNodes = newNodes.filter(n => n.type === 'start');
        const endNodes = newNodes.filter(n => n.type === 'end');
        
        // If no start node, we can't really mark a node, but validateGraph should return false.
        // If no end node, same.
        
        set({ nodes: newNodes });

        const hasErrors = newNodes.some(n => n.data.validationError);
        const hasStart = startNodes.length === 1;
        const hasEnd = endNodes.length > 0;

        return !hasErrors && hasStart && hasEnd;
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
