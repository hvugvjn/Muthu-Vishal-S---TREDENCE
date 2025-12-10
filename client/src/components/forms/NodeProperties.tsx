import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useWorkflowStore } from '@/store/useWorkflowStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { X, Save, AlertCircle, Trash2 } from 'lucide-react';
import { getAutomations } from '@/services/api';
import { cn } from '@/lib/utils';
import { Alert, AlertDescription } from '@/components/ui/alert';

const NodeProperties = () => {
  const { nodes, selectedNodeId, setSelectedNodeId, updateNodeData, deleteNode } = useWorkflowStore();
  const selectedNode = nodes.find((n) => n.id === selectedNodeId);
  const [automations, setAutomations] = React.useState<any[]>([]);

  useEffect(() => {
    getAutomations().then(setAutomations);
  }, []);

  if (!selectedNode) {
    return (
      <div className="p-6 text-center text-muted-foreground flex flex-col items-center justify-center h-full">
        <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-4">
            <AlertCircle className="w-6 h-6 text-muted-foreground/50" />
        </div>
        <p>Select a node to configure properties</p>
      </div>
    );
  }

  const handleDelete = () => {
      deleteNode(selectedNode.id);
      setSelectedNodeId(null);
  };

  return (
    <div className="flex flex-col h-full bg-card border-l animate-in slide-in-from-right-10 duration-200">
      <div className="flex items-center justify-between p-4 border-b">
        <div>
           <h3 className="font-semibold text-lg">Properties</h3>
           <div className="flex items-center gap-2">
             <span className={cn(
                "w-2 h-2 rounded-full",
                selectedNode.type === 'start' && "bg-[hsl(var(--node-start))]",
                selectedNode.type === 'task' && "bg-[hsl(var(--node-task))]",
                selectedNode.type === 'approval' && "bg-[hsl(var(--node-approval))]",
                selectedNode.type === 'automated' && "bg-[hsl(var(--node-automated))]",
                selectedNode.type === 'end' && "bg-[hsl(var(--node-end))]",
             )} />
             <p className="text-xs text-muted-foreground uppercase tracking-wider">{selectedNode.type} Node</p>
           </div>
        </div>
        <Button variant="ghost" size="icon" onClick={() => setSelectedNodeId(null)}>
          <X className="w-4 h-4" />
        </Button>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4">
        {selectedNode.data.validationError && (
             <Alert variant="destructive" className="mb-4">
                 <AlertCircle className="h-4 w-4" />
                 <AlertDescription>
                     {selectedNode.data.validationError}
                 </AlertDescription>
             </Alert>
        )}

        <NodeForm 
          key={selectedNode.id} 
          node={selectedNode} 
          onUpdate={(data) => updateNodeData(selectedNode.id, data)}
          automations={automations}
        />
        
        <div className="mt-8 pt-6 border-t">
            <h4 className="text-sm font-medium text-destructive mb-2">Danger Zone</h4>
            <Button 
                variant="destructive" 
                className="w-full justify-start" 
                onClick={handleDelete}
            >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete Node
            </Button>
        </div>
      </div>
    </div>
  );
};

// --- Dynamic Form Component ---

const NodeForm = ({ node, onUpdate, automations }: { node: any; onUpdate: (data: any) => void, automations: any[] }) => {
  const { register, handleSubmit, watch, reset, setValue, formState: { errors } } = useForm({
    defaultValues: node.data,
    mode: "onBlur"
  });

  const selectedActionType = watch('actionType');

  // Find the full action object to get its params
  const selectedActionDef = automations.find(a => a.label === selectedActionType);

  const onSubmit = (data: any) => {
    onUpdate(data);
  };

  const handleBlur = (e: any) => {
      // Simple sync on blur
      handleSubmit(onSubmit)();
  };

  return (
    <form className="space-y-6" onSubmit={handleSubmit(onSubmit)}>
      <div className="space-y-2">
        <Label htmlFor="label">Label</Label>
        <Input 
          id="label" 
          {...register("label", { required: "Label is required" })} 
          onBlur={handleBlur}
          className="font-medium"
        />
        {errors.label && <p className="text-xs text-destructive">{errors.label.message as string}</p>}
      </div>

      {node.type === 'start' && (
        <div className="space-y-2">
            <Label>Metadata keys (comma separated)</Label>
            <Input 
                placeholder="e.g. employeeId, department" 
                onBlur={(e) => {
                    const keys = e.target.value.split(',').map(k => k.trim()).filter(Boolean);
                    const metadata = keys.reduce((acc: any, key: string) => ({...acc, [key]: ""}), {});
                    onUpdate({ metadata });
                }}
            />
            <p className="text-xs text-muted-foreground">Simulated meta inputs</p>
        </div>
      )}

      {node.type === 'task' && (
        <>
          <div className="space-y-2">
            <Label htmlFor="assignee">Assignee <span className="text-destructive">*</span></Label>
            <Input 
                id="assignee" 
                {...register("assignee", { required: "Assignee is required" })} 
                onBlur={handleBlur} 
                placeholder="john.doe@example.com" 
            />
            {errors.assignee && <p className="text-xs text-destructive">{errors.assignee.message as string}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="dueDate">Due Date <span className="text-destructive">*</span></Label>
            <Input 
                id="dueDate" 
                type="date" 
                {...register("dueDate", { required: "Due date is required" })} 
                onBlur={handleBlur} 
            />
             {errors.dueDate && <p className="text-xs text-destructive">{errors.dueDate.message as string}</p>}
          </div>
           <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" {...register("description")} onBlur={handleBlur} />
          </div>
        </>
      )}

      {node.type === 'approval' && (
        <>
          <div className="space-y-2">
            <Label htmlFor="approverRole">Approver Role <span className="text-destructive">*</span></Label>
            <Select 
                onValueChange={(val) => { setValue('approverRole', val); handleSubmit(onSubmit)(); }}
                defaultValue={node.data.approverRole}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Manager">Manager</SelectItem>
                <SelectItem value="HRBP">HRBP</SelectItem>
                <SelectItem value="Director">Director</SelectItem>
              </SelectContent>
            </Select>
            {!node.data.approverRole && <p className="text-xs text-destructive mt-1">Approver role is required</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="autoApproveThreshold">Auto-approve Threshold ($)</Label>
            <Input 
                id="autoApproveThreshold" 
                type="number" 
                {...register("autoApproveThreshold", { valueAsNumber: true })} 
                onBlur={handleBlur} 
            />
          </div>
        </>
      )}

      {node.type === 'automated' && (
        <>
           <div className="space-y-2">
            <Label htmlFor="actionType">Action Type <span className="text-destructive">*</span></Label>
            <Select 
                onValueChange={(val) => { 
                    setValue('actionType', val); 
                    // Reset params when action changes
                    setValue('actionParams', {});
                    handleSubmit(onSubmit)(); 
                }}
                defaultValue={node.data.actionType}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select action" />
              </SelectTrigger>
              <SelectContent>
                {automations.map(a => (
                    <SelectItem key={a.id} value={a.label}>{a.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {!node.data.actionType && <p className="text-xs text-destructive mt-1">Action type is required</p>}
          </div>

          {/* Dynamic Parameters */}
          {selectedActionDef && selectedActionDef.params && selectedActionDef.params.length > 0 && (
             <div className="space-y-3 p-3 bg-muted/50 rounded-md border border-dashed border-border/60">
                <Label className="text-xs font-semibold uppercase text-muted-foreground">Action Parameters</Label>
                {selectedActionDef.params.map((param: string) => (
                    <div key={param} className="space-y-1">
                        <Label htmlFor={`param-${param}`} className="text-xs capitalize">{param}</Label>
                        <Input 
                            id={`param-${param}`}
                            placeholder={`Value for ${param}`}
                            defaultValue={node.data.actionParams?.[param] || ''}
                            onBlur={(e) => {
                                const currentParams = node.data.actionParams || {};
                                onUpdate({
                                    actionParams: {
                                        ...currentParams,
                                        [param]: e.target.value
                                    }
                                });
                            }}
                            className="h-8 text-xs"
                        />
                    </div>
                ))}
             </div>
          )}
        </>
      )}

      {node.type === 'end' && (
        <div className="space-y-2">
            <Label htmlFor="endMessage">End Message</Label>
            <Textarea id="endMessage" {...register("endMessage")} onBlur={handleBlur} />
        </div>
      )}
      
      <Separator />
      <div className="text-xs text-muted-foreground">
        ID: {node.id}
      </div>
    </form>
  );
};

export default NodeProperties;
