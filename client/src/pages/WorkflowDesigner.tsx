import React, { useCallback, useState } from 'react';
import {
  ReactFlow,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  Edge,
  Node,
  ReactFlowProvider,
  BackgroundVariant,
  Panel,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useWorkflowStore } from '@/store/useWorkflowStore';
import { nodeTypes } from '@/components/flow/nodeTypes';
import NodeProperties from '@/components/forms/NodeProperties';
import { Button } from '@/components/ui/button';
import { Play, Plus, Box, LayoutGrid } from 'lucide-react';
import { simulateWorkflow } from '@/services/api';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

const initialNodes = [
  { id: '1', type: 'start', position: { x: 250, y: 5 }, data: { label: 'Start Workflow' } },
];

const SidebarItem = ({ type, label, icon: Icon, color }: { type: string; label: string, icon: any, color: string }) => {
  const onDragStart = (event: React.DragEvent, nodeType: string) => {
    event.dataTransfer.setData('application/reactflow', nodeType);
    event.dataTransfer.effectAllowed = 'move';
  };

  return (
    <div
      className={`flex items-center gap-3 p-3 mb-2 bg-card border rounded-md cursor-grab hover:ring-2 hover:ring-primary/20 transition-all ${color}`}
      onDragStart={(event) => onDragStart(event, type)}
      draggable
    >
      <Icon className="w-4 h-4" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
};

export default function WorkflowDesigner() {
  const { 
      nodes, 
      edges, 
      onNodesChange, 
      onEdgesChange, 
      onConnect, 
      addNode, 
      setSelectedNodeId,
      setSimulationLog,
      setSimulationOpen,
      simulationLog,
      isSimulationOpen
  } = useWorkflowStore();

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();

      const type = event.dataTransfer.getData('application/reactflow');

      if (typeof type === 'undefined' || !type) {
        return;
      }

      // Get position relative to the viewport
      // In a real app we'd use reactFlowInstance.screenToFlowPosition
      // For this mock, we'll just drop it somewhat centrally or offset
      // Since we need the instance to do it properly, and I don't want to complicate the store with the instance right now,
      // I'll just use a random offset near the center for demo purposes or specific coordinate.
      // A better way is to use the project wrapper.
      
      const position = {
        x: event.clientX - 300, // Offset for sidebar
        y: event.clientY - 100, // Offset for header
      };
      
      const newNode: Node = {
        id: `${type}-${Date.now()}`,
        type,
        position,
        data: { label: `New ${type.charAt(0).toUpperCase() + type.slice(1)}` },
      };

      addNode(newNode);
    },
    [addNode],
  );

  const handleRunSimulation = async () => {
      const logs = await simulateWorkflow(nodes, edges);
      setSimulationLog(logs);
      setSimulationOpen(true);
  };

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden">
        {/* Left Sidebar: Node Library */}
        <div className="w-64 border-r bg-muted/10 p-4 flex flex-col">
            <div className="mb-6">
                <h1 className="text-xl font-bold flex items-center gap-2">
                    <LayoutGrid className="w-6 h-6 text-primary" />
                    Workflow
                </h1>
                <p className="text-xs text-muted-foreground mt-1">Drag nodes to canvas</p>
            </div>
            
            <div className="space-y-1">
                <p className="text-xs font-semibold text-muted-foreground uppercase mb-3">Nodes</p>
                <SidebarItem type="start" label="Start" icon={Play} color="border-l-4 border-l-[hsl(var(--node-start))]" />
                <SidebarItem type="task" label="Task" icon={Box} color="border-l-4 border-l-[hsl(var(--node-task))]" />
                <SidebarItem type="approval" label="Approval" icon={Box} color="border-l-4 border-l-[hsl(var(--node-approval))]" />
                <SidebarItem type="automated" label="Automated" icon={Box} color="border-l-4 border-l-[hsl(var(--node-automated))]" />
                <SidebarItem type="end" label="End" icon={Box} color="border-l-4 border-l-[hsl(var(--node-end))]" />
            </div>
        </div>

        {/* Center: Canvas */}
        <div className="flex-1 relative h-full">
            <div className="absolute top-4 right-4 z-10">
                <Button onClick={handleRunSimulation} className="shadow-lg gap-2">
                    <Play className="w-4 h-4" /> Run Simulation
                </Button>
            </div>

            <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onConnect={onConnect}
                nodeTypes={nodeTypes}
                onNodeClick={(_, node) => setSelectedNodeId(node.id)}
                onPaneClick={() => setSelectedNodeId(null)}
                onDragOver={onDragOver}
                onDrop={onDrop}
                fitView
                className="bg-muted/5"
            >
                <Background variant={BackgroundVariant.Dots} gap={12} size={1} />
                <Controls />
            </ReactFlow>
        </div>

        {/* Right Sidebar: Properties */}
        <div className="w-80 border-l bg-background h-full shadow-xl z-20">
            <NodeProperties />
        </div>

        {/* Simulation Modal */}
        <Dialog open={isSimulationOpen} onOpenChange={setSimulationOpen}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Simulation Results</DialogTitle>
                    <DialogDescription>
                        Execution trace of the current workflow configuration.
                    </DialogDescription>
                </DialogHeader>
                <div className="mt-4 max-h-[60vh] overflow-y-auto space-y-2 p-4 bg-muted rounded-md font-mono text-sm">
                    {simulationLog.map((log, i) => (
                        <div key={i} className="border-b border-border/50 last:border-0 pb-1 mb-1">
                            {log}
                        </div>
                    ))}
                </div>
            </DialogContent>
        </Dialog>
    </div>
  );
}
