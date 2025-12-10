import React, { useCallback, useState, useEffect } from 'react';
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
import { Play, Plus, Box, LayoutGrid, CheckCircle2, AlertTriangle, XCircle, Terminal, Undo, Redo, RefreshCw, Loader2 } from 'lucide-react';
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
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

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
      isSimulationOpen,
      validateGraph,
      setNodeStatus,
      resetSimulation
  } = useWorkflowStore();
  
  // Zundo temporal store access
  const { undo, redo, pastStates, futureStates } = useWorkflowStore.temporal.getState();

  const [isLoading, setIsLoading] = useState(false);

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
        e.preventDefault();
        undo();
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'y') {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo]);

  // Validate on change
  useEffect(() => {
      validateGraph();
  }, [nodes.length, edges.length]); // Simple trigger, or use a more granular selector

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
      resetSimulation();
      validateGraph();
      // Check for errors before running
      const hasErrors = nodes.some(n => n.data.validationError);
      if (hasErrors) {
          // Force open dialog to show validation error if wanted, or just toast. 
          // But visual indicators are already there.
          // Let's run anyway to show the failure in the log.
      }

      setIsLoading(true);
      setSimulationOpen(true);
      setSimulationLog(["🚀 Initializing Simulation..."]);
      
      try {
          // Interactive Step-by-Step Execution
          const startNode = nodes.find(n => n.type === 'start');
          if (!startNode) throw new Error("No Start Node");

          const logs: string[] = [];
          const pushLog = (msg: string) => {
              logs.push(msg);
              // Ensure we pass a new array reference that matches the store's expectation
              setSimulationLog([...logs]);
          };

          let currentNode = startNode;
          let step = 1;
          const visited = new Set<string>();

          while (currentNode) {
              if (visited.has(currentNode.id)) {
                  pushLog(`⚠️ Loop detected at ${currentNode.data.label}`);
                  setNodeStatus(currentNode.id, 'failed');
                  break;
              }
              visited.add(currentNode.id);

              // 1. Set to Running
              setNodeStatus(currentNode.id, 'running');
              pushLog(`${step}. [${currentNode.type?.toUpperCase() || 'NODE'}] Executing: ${currentNode.data.label}...`);
              
              // 2. Wait (Simulate processing)
              await new Promise(r => setTimeout(r, 1000));

              // 3. Complete
              setNodeStatus(currentNode.id, 'completed');
              
              // 4. Find next
              const outEdges = edges.filter(e => e.source === currentNode.id);
              if (outEdges.length === 0) {
                  if (currentNode.type === 'end') {
                      pushLog("🏁 Workflow Completed Successfully");
                  } else {
                      pushLog("⚠️ Dead end reached");
                      setNodeStatus(currentNode.id, 'failed'); // Mark dead end as failed for visibility
                  }
                  break;
              }

              const nextEdge = outEdges[0];
              const nextNode = nodes.find(n => n.id === nextEdge.target);
              if (!nextNode) break;
              
              currentNode = nextNode;
              step++;
          }

      } catch (e) {
          // Ensure we pass a new array reference that matches the store's expectation
          setSimulationLog((prev: string[]) => [...prev, "❌ Critical Error: Simulation Failed"]);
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
            {/* Toolbar */}
            <div className="absolute top-4 left-4 z-10 flex gap-2">
                 <Tooltip>
                    <TooltipTrigger asChild>
                        <Button variant="outline" size="icon" onClick={() => undo()} className="bg-background/80 backdrop-blur">
                            <Undo className="w-4 h-4" />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent>Undo (Ctrl+Z)</TooltipContent>
                 </Tooltip>
                 <Tooltip>
                    <TooltipTrigger asChild>
                         <Button variant="outline" size="icon" onClick={() => redo()} className="bg-background/80 backdrop-blur">
                            <Redo className="w-4 h-4" />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent>Redo (Ctrl+Y)</TooltipContent>
                 </Tooltip>
            </div>

            <div className="absolute top-4 right-4 z-10 flex gap-2">
                <Button variant="outline" onClick={validateGraph} className="bg-background/80 backdrop-blur">
                    <CheckCircle2 className="w-4 h-4 mr-2" /> Validate
                </Button>
                <Button 
                    onClick={handleRunSimulation} 
                    disabled={isLoading}
                    className="shadow-lg gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
                >
                    {isLoading ? (
                        <span className="flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Running...</span>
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
                        Real-time execution trace.
                    </DialogDescription>
                </DialogHeader>
                
                <div className="mt-4 bg-muted/40 rounded-lg border">
                    <ScrollArea className="h-[400px] w-full p-4">
                        <div className="space-y-3 font-mono text-sm">
                            {simulationLog.map((log, i) => {
                                const isError = log.includes('❌') || log.includes('Error') || log.includes('Dead end') || log.includes('Loop');
                                const isWarning = log.includes('⚠️');
                                const isSuccess = log.includes('✅') || log.includes('🏁');
                                const isExecuting = log.includes('Executing');
                                
                                return (
                                    <div 
                                        key={i} 
                                        className={`pb-2 border-b border-border/40 last:border-0 last:pb-0 flex items-start gap-2 ${
                                            isError ? "text-destructive font-medium bg-destructive/5 p-2 rounded" : 
                                            isWarning ? "text-amber-600 dark:text-amber-400 bg-amber-500/5 p-2 rounded" : 
                                            isSuccess ? "text-emerald-600 dark:text-emerald-400" : 
                                            isExecuting ? "text-blue-600 animate-pulse" :
                                            "text-foreground/80"
                                        }`}
                                    >
                                        {isExecuting && <Loader2 className="w-3 h-3 animate-spin mt-1" />}
                                        {log}
                                    </div>
                                );
                            })}
                            {isLoading && (
                                <div className="text-xs text-muted-foreground animate-pulse">Processing next step...</div>
                            )}
                        </div>
                    </ScrollArea>
                </div>
                
                <DialogFooter className="sm:justify-between items-center">
                    <div className="text-xs text-muted-foreground">
                        {isLoading ? <Badge variant="secondary" className="gap-1"><Loader2 className="w-3 h-3 animate-spin" /> Running</Badge> :
                         simulationLog.some(l => l.includes('❌') || l.includes('Dead end')) 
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
