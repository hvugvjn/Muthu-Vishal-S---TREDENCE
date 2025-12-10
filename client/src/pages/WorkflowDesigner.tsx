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
  useReactFlow,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useWorkflowStore } from '@/store/useWorkflowStore';
import { useStore } from 'zustand';
import { nodeTypes } from '@/components/flow/nodeTypes';
import NodeProperties from '@/components/forms/NodeProperties';
import { Button } from '@/components/ui/button';
import { Play, Plus, Box, LayoutGrid, CheckCircle2, AlertTriangle, XCircle, Terminal, Undo, Redo, RefreshCw, Loader2, Maximize, AlertCircle } from 'lucide-react';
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
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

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

const WorkflowCanvas = () => {
    const { 
      nodes, 
      edges, 
      onNodesChange, 
      onEdgesChange, 
      onConnect, 
      addNode, 
      deleteNode,
      setSelectedNodeId,
      selectedNodeId,
      setSimulationLog,
      setSimulationOpen,
      simulationLog,
      isSimulationOpen,
      validateGraph,
      setNodeStatus,
      resetSimulation,
      setIsDragging
    } = useWorkflowStore();

    // Fix: Use useStore to subscribe to the temporal store (which is a vanilla store in this setup)
    // This makes the undo/redo buttons reactive to state changes
    const temporalStore = (useWorkflowStore as any).temporal;
    const { undo, redo, pastStates, futureStates } = useStore(temporalStore, (state: any) => state);
    
    const [isLoading, setIsLoading] = useState(false);
    const [validationStatus, setValidationStatus] = useState<'idle' | 'valid' | 'invalid'>('idle');
    const [isTipVisible, setIsTipVisible] = useState(true);
    
    const reactFlowInstance = useReactFlow();
    const { toast } = useToast();
    
    // Count errors for the validation summary
    const errorCount = nodes.filter(n => n.data.validationError).length;

    // Reset validation status on graph changes
    useEffect(() => {
        if (validationStatus !== 'idle') {
            setValidationStatus('idle');
        }
        if (nodes.length > 1 && isTipVisible) {
            setIsTipVisible(false);
        }
    }, [nodes.length, edges.length]);

    // Keyboard Shortcuts (Delete, Undo, Redo)
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            // Delete
            if (e.key === 'Delete' || e.key === 'Backspace') {
                if (selectedNodeId) {
                    // Don't delete if editing text input
                    const activeElement = document.activeElement;
                    const isInput = activeElement instanceof HTMLInputElement || activeElement instanceof HTMLTextAreaElement;
                    if (!isInput) {
                        deleteNode(selectedNodeId);
                    }
                }
            }
            
            // Undo (Prevent during simulation or if blocked)
            if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
                e.preventDefault();
                if (!isSimulationOpen && pastStates.length > 0) {
                    undo();
                }
            }
            // Redo (Prevent during simulation or if blocked)
            if ((e.metaKey || e.ctrlKey) && e.key === 'y') {
                e.preventDefault();
                if (!isSimulationOpen && futureStates.length > 0) {
                    redo();
                }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [undo, redo, selectedNodeId, deleteNode, isSimulationOpen, pastStates.length, futureStates.length]);

    const onDragOver = useCallback((event: React.DragEvent) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
    }, []);

    const onDrop = useCallback(
        (event: React.DragEvent) => {
            event.preventDefault();
            const type = event.dataTransfer.getData('application/reactflow');
            if (typeof type === 'undefined' || !type) return;

            const position = reactFlowInstance.screenToFlowPosition({
                x: event.clientX,
                y: event.clientY,
            });

            const newNode: Node = {
                id: `${type}-${Date.now()}`,
                type,
                position,
                data: { label: `New ${type.charAt(0).toUpperCase() + type.slice(1)}` },
            };

            addNode(newNode);
            setIsTipVisible(false); // Hide tip on drop
        },
        [addNode, reactFlowInstance],
    );

    const onConnectHandler = useCallback((connection: Connection) => {
        onConnect(connection);
        setIsTipVisible(false); // Hide tip on connect
    }, [onConnect]);

    const handleRunSimulation = async () => {
        resetSimulation();
        const isValid = validateGraph();
        
        if (!isValid) {
            setValidationStatus('invalid');
            
            // Get latest nodes to count errors
            const currentNodes = useWorkflowStore.getState().nodes;
            const errorCount = currentNodes.filter(n => n.data.validationError).length;
            
            toast({
                title: "🛑 Simulation Blocked",
                description: `Cannot Proceed: Fix ${errorCount} validation errors marked in red to run the simulation.`,
                className: "bg-gradient-to-br from-red-600 to-rose-600 text-white border-2 border-red-800 shadow-[0_10px_40px_-10px_rgba(220,38,38,0.6)] rounded-xl p-5 data-[state=open]:animate-in data-[state=closed]:animate-out data-[swipe=end]:animate-out data-[state=closed]:fade-out-80 data-[state=closed]:slide-out-to-right-full data-[state=open]:slide-in-from-top-full data-[state=open]:sm:slide-in-from-bottom-full",
                duration: 5000,
            });
            
            // Focus first error
            const firstErrorNode = currentNodes.find(n => n.data.validationError);
            if(firstErrorNode) {
                reactFlowInstance.fitView({ nodes: [firstErrorNode], duration: 500, padding: 2 });
            }
            return;
        }

        setIsLoading(true);
        setSimulationOpen(true);
        setSimulationLog(["🚀 Initializing Simulation..."]);
        
        try {
            const startNode = nodes.find(n => n.type === 'start');
            if (!startNode) throw new Error("No Start Node");

            // Define structured logs instead of strings for better UI rendering
            // But state expects strings, so we will use a convention:
            // "PENDING|message"
            // "COMPLETED|message"
            // "ERROR|message"
            // "INFO|message"
            
            const logs: string[] = [];
            const pushLog = (msg: string) => {
                logs.push(msg);
                // Correctly passing a new array reference
                setSimulationLog([...logs]);
            };

            let currentNode = startNode;
            let step = 1;
            const visited = new Set<string>();

            while (currentNode) {
                if (visited.has(currentNode.id)) {
                    pushLog(`ERROR|⚠️ Loop detected at ${currentNode.data.label}`);
                    setNodeStatus(currentNode.id, 'failed');
                    break;
                }
                visited.add(currentNode.id);

                setNodeStatus(currentNode.id, 'running');
                pushLog(`PENDING|${step}. [${currentNode.type?.toUpperCase() || 'NODE'}] Executing: ${currentNode.data.label}...`);
                
                await new Promise(r => setTimeout(r, 1000));

                setNodeStatus(currentNode.id, 'completed');
                
                // Update the last log to be completed (replace the pending one)
                logs.pop();
                pushLog(`COMPLETED|${step}. [${currentNode.type?.toUpperCase() || 'NODE'}] Completed: ${currentNode.data.label}`);
                
                const outEdges = edges.filter(e => e.source === currentNode.id);
                if (outEdges.length === 0) {
                    if (currentNode.type === 'end') {
                        pushLog("SUCCESS|🏁 Workflow Completed Successfully");
                    } else {
                        pushLog("ERROR|⚠️ Dead end reached");
                        setNodeStatus(currentNode.id, 'failed');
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
            // Correctly passing a new array reference, but we need to access previous logs from state or closure
            // Since we can't use functional update with string[] type in store, we rely on closure logs array here which is safe in this scope
            // However, to be extra safe and avoid TS error, let's just push to logs array and update
            // Note: `logs` array is local to this function execution, so it maintains the history correctly for this run
             setSimulationLog([...(useWorkflowStore.getState().simulationLog), "ERROR|❌ Critical Error: Simulation Failed"]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleZoomToFit = () => {
        reactFlowInstance.fitView({ duration: 500 });
    };

    const handleValidate = () => {
        setIsTipVisible(false); // Hide tip on validate
        const isValid = validateGraph();
        
        if (isValid) {
            setValidationStatus('valid');
             toast({
                title: "Workflow Valid",
                description: "Workflow is valid and ready to simulate.",
                className: "bg-emerald-50 border-emerald-200 text-emerald-800",
            });
        } else {
            setValidationStatus('invalid');
             toast({
                title: "Validation Issues Found",
                description: `${errorCount} issues found. Check nodes marked in red.`,
                variant: "destructive",
            });
            
            // Focus first error
            const firstErrorNode = nodes.find(n => n.data.validationError);
            if(firstErrorNode) {
                reactFlowInstance.fitView({ nodes: [firstErrorNode], duration: 500, padding: 2 });
            }
        }
    }

    return (
        <div className="flex-1 relative h-full">
            {/* Onboarding Banner - Refined Style & Visibility Logic */}
            {isTipVisible && nodes.length <= 1 && (
                <div className="absolute top-20 left-1/2 -translate-x-1/2 z-10 bg-gradient-to-r from-blue-100 to-blue-50 border-2 border-blue-500 text-blue-900 px-5 py-3 rounded-lg text-sm font-semibold shadow-lg animate-in fade-in slide-in-from-top-4 pointer-events-none">
                    💡 Tip: Drag a node, connect it from Start, then click ‘Validate’ to check your workflow.
                </div>
            )}

            {/* Top Left Toolbar (Undo/Redo) */}
            <div className="absolute top-4 left-4 z-10 flex gap-2">
                 <Tooltip>
                    <TooltipTrigger asChild>
                        <Button 
                            variant="outline" 
                            size="icon" 
                            onClick={() => undo()} 
                            disabled={isSimulationOpen || pastStates.length === 0}
                            className={cn(
                                "bg-background/80 backdrop-blur border-border/60 hover:bg-muted transition-all duration-200 hover:scale-105 active:scale-95 rounded-full shadow-sm",
                                (isSimulationOpen || pastStates.length === 0) && "opacity-50 cursor-not-allowed hover:scale-100"
                            )}
                        >
                            <Undo className="w-4 h-4" />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent>Undo (Ctrl+Z)</TooltipContent>
                 </Tooltip>
                 <Tooltip>
                    <TooltipTrigger asChild>
                         <Button 
                            variant="outline" 
                            size="icon" 
                            onClick={() => redo()} 
                            disabled={isSimulationOpen || futureStates.length === 0}
                            className={cn(
                                "bg-background/80 backdrop-blur border-border/60 hover:bg-muted transition-all duration-200 hover:scale-105 active:scale-95 rounded-full shadow-sm",
                                (isSimulationOpen || futureStates.length === 0) && "opacity-50 cursor-not-allowed hover:scale-100"
                            )}
                        >
                            <Redo className="w-4 h-4" />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent>Redo (Ctrl+Y)</TooltipContent>
                 </Tooltip>
            </div>

            {/* Top Right Toolbar (Actions) */}
            <div className="absolute top-4 right-4 z-10 flex gap-3 items-center">
                {/* Validation Status Chip - Only shows AFTER validation */}
                {validationStatus !== 'idle' && (
                    <div 
                        onClick={() => {
                            const firstErrorNode = nodes.find(n => n.data.validationError);
                            if(firstErrorNode) reactFlowInstance.fitView({ nodes: [firstErrorNode], duration: 500, padding: 2 });
                        }}
                        className={cn(
                            "hidden md:flex px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-all duration-200 border shadow-sm",
                            validationStatus === 'invalid'
                                ? "bg-destructive/10 text-destructive border-destructive/20 hover:bg-destructive/20" 
                                : "bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100"
                        )}
                    >
                        {validationStatus === 'invalid' ? (
                            <span className="flex items-center gap-1.5"><AlertCircle className="w-3.5 h-3.5" /> {errorCount} Issues</span>
                        ) : (
                            <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5" /> Ready</span>
                        )}
                    </div>
                )}

                <Button 
                    variant="outline" 
                    onClick={handleValidate} 
                    className="bg-primary text-primary-foreground border-primary hover:bg-primary/90 shadow-sm transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
                >
                    Validate
                </Button>

                <Button 
                    onClick={handleRunSimulation} 
                    disabled={isLoading}
                    className="shadow-lg gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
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

            {/* Bottom Right Controls */}
             <div className="absolute bottom-4 right-4 z-10">
                <Button 
                    variant="outline" 
                    size="icon" 
                    onClick={handleZoomToFit}
                    className="bg-background/80 backdrop-blur rounded-full shadow-md hover:scale-105 active:scale-95 transition-all"
                >
                    <Maximize className="w-4 h-4" />
                </Button>
             </div>

            <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onConnect={onConnectHandler}
                nodeTypes={nodeTypes}
                onNodeClick={(_, node) => setSelectedNodeId(node.id)}
                onPaneClick={() => setSelectedNodeId(null)}
                onDragOver={onDragOver}
                onDrop={onDrop}
                onNodeDragStart={() => setIsDragging(true)}
                onNodeDragStop={() => setIsDragging(false)}
                fitView
                className="bg-muted/5"
            >
                <Background variant={BackgroundVariant.Dots} gap={12} size={1} />
                <Controls showInteractive={false} className="!left-4 !bottom-4 !m-0" />
            </ReactFlow>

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
                                {simulationLog.map((logStr, i) => {
                                    // Parse log message
                                    let type = 'INFO';
                                    let message = logStr;
                                    
                                    if (logStr.includes('|')) {
                                        const parts = logStr.split('|');
                                        type = parts[0];
                                        message = parts.slice(1).join('|');
                                    } else if (logStr.includes('🚀')) {
                                        type = 'INFO';
                                    }

                                    const isError = type === 'ERROR';
                                    const isSuccess = type === 'SUCCESS';
                                    const isPending = type === 'PENDING';
                                    const isCompleted = type === 'COMPLETED';
                                    
                                    return (
                                        <div 
                                            key={i} 
                                            className={`pb-2 border-b border-border/40 last:border-0 last:pb-0 flex items-start gap-3 ${
                                                isError ? "text-destructive font-medium bg-destructive/5 p-2 rounded" : 
                                                isSuccess ? "text-emerald-600 dark:text-emerald-400 font-medium" : 
                                                isPending ? "text-blue-600" :
                                                isCompleted ? "text-emerald-600" :
                                                "text-foreground/80"
                                            }`}
                                        >
                                            <div className="mt-0.5 shrink-0">
                                                {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                                                {isCompleted && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />}
                                                {isError && <XCircle className="w-3.5 h-3.5" />}
                                                {isSuccess && <CheckCircle2 className="w-3.5 h-3.5" />}
                                            </div>
                                            <span>{message}</span>
                                        </div>
                                    );
                                })}
                                {isLoading && (
                                    <div className="text-xs text-muted-foreground animate-pulse pl-7">Processing next step...</div>
                                )}
                            </div>
                        </ScrollArea>
                    </div>
                    
                    <DialogFooter className="sm:justify-between items-center">
                        <div className="text-xs text-muted-foreground">
                            {isLoading ? <Badge variant="secondary" className="gap-1"><Loader2 className="w-3 h-3 animate-spin" /> Running</Badge> :
                             simulationLog.some(l => l.includes('ERROR')) 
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
};

export default function WorkflowDesigner() {
  return (
    <ReactFlowProvider>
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
            <WorkflowCanvas />

            {/* Right Sidebar: Properties */}
            <div className="w-80 border-l bg-background h-full shadow-xl z-20">
                <NodeProperties />
            </div>
        </div>
    </ReactFlowProvider>
  );
}
