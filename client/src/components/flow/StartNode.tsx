import React, { memo } from 'react';
import { Play } from 'lucide-react';
import BaseNode from './BaseNode';
import { NodeProps, Node } from '@xyflow/react';
import { NodeData } from '@/store/useWorkflowStore';

const StartNode = ({ id, data, selected }: NodeProps<Node<NodeData>>) => {
  return (
    <BaseNode
      id={id}
      label={data.label}
      icon={Play}
      color="border-[hsl(var(--node-start))]"
      selected={selected}
      isStart
      validationError={data.validationError}
      executionStatus={data.executionStatus}
    >
      <div className="space-y-1">
        <p>Trigger: Manual</p>
        {data.metadata && Object.keys(data.metadata).length > 0 && (
           <p className="italic opacity-70">{Object.keys(data.metadata).length} params configured</p>
        )}
      </div>
    </BaseNode>
  );
};

export default memo(StartNode);
