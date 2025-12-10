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
import { X, Save } from 'lucide-react';
import { getAutomations } from '@/services/api';

const NodeProperties = () => {
  const { nodes, selectedNodeId, setSelectedNodeId, updateNodeData } = useWorkflowStore();
  const selectedNode = nodes.find((n) => n.id === selectedNodeId);
  const [automations, setAutomations] = React.useState<any[]>([]);

  useEffect(() => {
    getAutomations().then(setAutomations);
  }, []);

  if (!selectedNode) {
    return (
      <div className="p-6 text-center text-muted-foreground">
        <p>Select a node to configure</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-card border-l">
      <div className="flex items-center justify-between p-4 border-b">
        <div>
           <h3 className="font-semibold text-lg">Properties</h3>
           <p className="text-xs text-muted-foreground uppercase tracking-wider">{selectedNode.type} Node</p>
        </div>
        <Button variant="ghost" size="icon" onClick={() => setSelectedNodeId(null)}>
          <X className="w-4 h-4" />
        </Button>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4">
        <NodeForm 
          key={selectedNode.id} 
          node={selectedNode} 
          onUpdate={(data) => updateNodeData(selectedNode.id, data)}
          automations={automations}
        />
      </div>
    </div>
  );
};

// --- Dynamic Form Component ---

const NodeForm = ({ node, onUpdate, automations }: { node: any; onUpdate: (data: any) => void, automations: any[] }) => {
  const { register, handleSubmit, watch, reset, setValue } = useForm({
    defaultValues: node.data,
  });

  // Auto-save on blur or change could be implemented here, 
  // but for simplicity we'll use a "Save" button or `onBlur` on inputs.
  // Actually, let's watch for changes and debounce update? 
  // For this prototype, I'll just update on blur of individual fields or have a save button.
  // The requirement says: "Changes must update the React Flow node data in real-time or on blur."
  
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
          {...register("label")} 
          onBlur={handleBlur}
          className="font-medium"
        />
      </div>

      {node.type === 'start' && (
        <div className="space-y-2">
            <Label>Metadata keys (comma separated)</Label>
            <Input 
                placeholder="e.g. employeeId, department" 
                onBlur={(e) => {
                    const keys = e.target.value.split(',').map(k => k.trim()).filter(Boolean);
                    // Mock converting to object structure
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
            <Label htmlFor="assignee">Assignee</Label>
            <Input id="assignee" {...register("assignee")} onBlur={handleBlur} placeholder="john.doe@example.com" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="dueDate">Due Date</Label>
            <Input id="dueDate" type="date" {...register("dueDate")} onBlur={handleBlur} />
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
            <Label htmlFor="approverRole">Approver Role</Label>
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
            <Label htmlFor="actionType">Action Type</Label>
            <Select 
                onValueChange={(val) => { setValue('actionType', val); handleSubmit(onSubmit)(); }}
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
          </div>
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
