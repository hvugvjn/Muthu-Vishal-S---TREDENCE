import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';

interface BaseNodeProps {
  label: string;
  icon: LucideIcon;
  color: string; // Tailwind class for border/icon color (e.g., 'border-emerald-500', 'text-emerald-500')
  selected?: boolean;
  children?: React.ReactNode;
  isStart?: boolean;
  isEnd?: boolean;
}

const BaseNode = ({ label, icon: Icon, color, selected, children, isStart, isEnd }: BaseNodeProps) => {
  return (
    <div
      className={cn(
        "min-w-[200px] rounded-lg border-2 bg-card shadow-sm transition-all duration-200",
        selected ? "ring-2 ring-primary ring-offset-2" : "",
        color
      )}
    >
      {/* Header */}
      <div className={cn("flex items-center gap-2 px-4 py-2 border-b bg-muted/30 rounded-t-lg")}>
        <Icon className={cn("w-4 h-4", color.replace('border-', 'text-'))} />
        <span className="font-semibold text-sm text-foreground/80">{label}</span>
      </div>

      {/* Content */}
      <div className="p-3 text-xs text-muted-foreground">
        {children}
      </div>

      {/* Handles */}
      {!isStart && (
        <Handle
          type="target"
          position={Position.Left}
          className="w-3 h-3 bg-muted-foreground border-2 border-background"
        />
      )}
      {!isEnd && (
        <Handle
          type="source"
          position={Position.Right}
          className="w-3 h-3 bg-primary border-2 border-background"
        />
      )}
    </div>
  );
};

export default memo(BaseNode);
