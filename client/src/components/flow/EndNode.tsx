import React, { memo } from 'react';
import { Flag } from 'lucide-react';
import BaseNode from './BaseNode';
import { NodeProps, Node } from '@xyflow/react';
import { NodeData } from '@/store/useWorkflowStore';

const EndNode = ({ id, data, selected }: NodeProps<Node<NodeData>>) => {
  return (
    <BaseNode
      id={id}
      label={data.label}
      icon={Flag}
      color="border-[hsl(var(--node-end))]"
      selected={selected}
      isEnd
      validationError={data.validationError}
      executionStatus={data.executionStatus}
    >
      <div className="space-y-1">
        <p className="italic">{data.endMessage || "Process Complete"}</p>
      </div>
    </BaseNode>
  );
};

export default memo(EndNode);
