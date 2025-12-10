import React, { memo } from 'react';
import { ClipboardList } from 'lucide-react';
import BaseNode from './BaseNode';
import { NodeProps, Node } from '@xyflow/react';
import { NodeData } from '@/store/useWorkflowStore';

const TaskNode = ({ id, data, selected }: NodeProps<Node<NodeData>>) => {
  return (
    <BaseNode
      id={id}
      label={data.label}
      icon={ClipboardList}
      color="border-[hsl(var(--node-task))]"
      selected={selected}
      validationError={data.validationError}
      executionStatus={data.executionStatus}
    >
      <div className="space-y-1">
        <p className="font-medium text-foreground">{data.assignee || "Unassigned"}</p>
        <p>Due: {data.dueDate || "No date"}</p>
      </div>
    </BaseNode>
  );
};

export default memo(TaskNode);
