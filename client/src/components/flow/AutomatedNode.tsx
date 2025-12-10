import React, { memo } from 'react';
import { Bot } from 'lucide-react';
import BaseNode from './BaseNode';
import { NodeProps, Node } from '@xyflow/react';
import { NodeData } from '@/store/useWorkflowStore';

const AutomatedNode = ({ id, data, selected }: NodeProps<Node<NodeData>>) => {
  return (
    <BaseNode
      id={id}
      label={data.label}
      icon={Bot}
      color="border-[hsl(var(--node-automated))]"
      selected={selected}
      validationError={data.validationError}
      executionStatus={data.executionStatus}
    >
      <div className="space-y-1">
        <p className="font-medium text-foreground">{data.actionType || "Select Action"}</p>
      </div>
    </BaseNode>
  );
};

export default memo(AutomatedNode);
