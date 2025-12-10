import { create } from 'zustand';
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
  [key: string]: any;
};

interface WorkflowState {
  nodes: Node<NodeData>[];
  edges: Edge[];
  selectedNodeId: string | null;
  simulationLog: string[];
  isSimulationOpen: boolean;
  
  onNodesChange: OnNodesChange;
  onEdgesChange: OnEdgesChange;
  onConnect: OnConnect;
  addNode: (node: Node) => void;
  setSelectedNodeId: (id: string | null) => void;
  updateNodeData: (id: string, data: Partial<NodeData>) => void;
  setSimulationLog: (logs: string[]) => void;
  setSimulationOpen: (isOpen: boolean) => void;
}

export const useWorkflowStore = create<WorkflowState>((set, get) => ({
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

  onNodesChange: (changes) => {
    set({
      nodes: applyNodeChanges(changes, get().nodes) as Node<NodeData>[],
    });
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
}));
