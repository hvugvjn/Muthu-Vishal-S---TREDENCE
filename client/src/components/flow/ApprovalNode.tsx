import React, { memo } from 'react';
import { ShieldCheck } from 'lucide-react';
import BaseNode from './BaseNode';
import { NodeProps, Node } from '@xyflow/react';
import { NodeData } from '@/store/useWorkflowStore';

const ApprovalNode = ({ id, data, selected }: NodeProps<Node<NodeData>>) => {
  return (
    <BaseNode
      id={id}
      label={data.label}
      icon={ShieldCheck}
      color="border-[hsl(var(--node-approval))]"
      selected={selected}
      validationError={data.validationError}
      executionStatus={data.executionStatus}
    >
      <div className="space-y-1">
        <p className="font-medium text-foreground">Role: {data.approverRole || "Manager"}</p>
        {data.autoApproveThreshold && (
            <p>Auto-approve &lt; {data.autoApproveThreshold}</p>
        )}
      </div>
    </BaseNode>
  );
};

export default memo(ApprovalNode);
