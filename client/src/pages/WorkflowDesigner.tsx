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
import { Play, Plus, Box, LayoutGrid, CheckCircle2, AlertTriangle, XCircle, Terminal } from 'lucide-react';
import { simulateWorkflow } from '@/services/api';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";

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

  const [isLoading, setIsLoading] = useState(false);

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

      // Calculate simplified position - in real app use screenToFlowPosition
      const position = {
        x: event.clientX - 300 + (Math.random() * 20), 
        y: event.clientY - 100 + (Math.random() * 20), 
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
      setIsLoading(true);
      try {
          const logs = await simulateWorkflow(nodes, edges);
          setSimulationLog(logs);
          setSimulationOpen(true);
      } finally {
          setIsLoading(false);
      }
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
                <Button 
                    onClick={handleRunSimulation} 
                    disabled={isLoading}
                    className="shadow-lg gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
                >
                    {isLoading ? (
                        <span className="flex items-center gap-2">Simulating...</span>
                    ) : (
                        <>
                            <Play className="w-4 h-4 fill-current" /> Run Simulation
                        </>
                    )}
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
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Terminal className="w-5 h-5 text-primary" />
                        Simulation Results
                    </DialogTitle>
                    <DialogDescription>
                        Execution trace of the current workflow configuration.
                    </DialogDescription>
                </DialogHeader>
                
                <div className="mt-4 bg-muted/40 rounded-lg border">
                    <ScrollArea className="h-[400px] w-full p-4">
                        <div className="space-y-3 font-mono text-sm">
                            {simulationLog.map((log, i) => {
                                const isError = log.includes('❌') || log.includes('Error');
                                const isWarning = log.includes('⚠️');
                                const isSuccess = log.includes('✅') || log.includes('🏁');
                                
                                return (
                                    <div 
                                        key={i} 
                                        className={`pb-2 border-b border-border/40 last:border-0 last:pb-0 ${
                                            isError ? "text-destructive font-medium bg-destructive/5 p-2 rounded" : 
                                            isWarning ? "text-amber-600 dark:text-amber-400 bg-amber-500/5 p-2 rounded" : 
                                            isSuccess ? "text-emerald-600 dark:text-emerald-400" : 
                                            "text-foreground/80"
                                        }`}
                                    >
                                        {log}
                                    </div>
                                );
                            })}
                        </div>
                    </ScrollArea>
                </div>
                
                <DialogFooter className="sm:justify-between items-center">
                    <div className="text-xs text-muted-foreground">
                        {simulationLog.some(l => l.includes('❌')) 
                            ? <Badge variant="destructive" className="gap-1"><XCircle className="w-3 h-3" /> Failed</Badge>
                            : <Badge variant="outline" className="gap-1 text-emerald-600 border-emerald-200 bg-emerald-50"><CheckCircle2 className="w-3 h-3" /> Completed</Badge>
                        }
                    </div>
                    <Button variant="outline" onClick={() => setSimulationOpen(false)}>Close</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    </div>
  );
}
