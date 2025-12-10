import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { cn } from '@/lib/utils';
import { LucideIcon, AlertCircle, Loader2, CheckCircle2 } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@/components/ui/tooltip";

interface BaseNodeProps {
  label: string;
  icon: LucideIcon;
  color: string;
  selected?: boolean;
  children?: React.ReactNode;
  isStart?: boolean;
  isEnd?: boolean;
  // New props passed from data
  validationError?: string;
  executionStatus?: 'pending' | 'running' | 'completed' | 'failed' | 'waiting';
}

const BaseNode = ({ 
    label, 
    icon: Icon, 
    color, 
    selected, 
    children, 
    isStart, 
    isEnd,
    validationError,
    executionStatus
}: BaseNodeProps) => {
  
  // Determine border color based on state
  let statusClasses = "";
  if (validationError) {
      statusClasses = "border-destructive ring-destructive/50 ring-2";
  } else if (executionStatus === 'running') {
      statusClasses = "border-amber-400 ring-amber-400/50 ring-4 animate-pulse";
  } else if (executionStatus === 'completed') {
      statusClasses = "border-emerald-500 ring-emerald-500/50 ring-2";
  } else if (executionStatus === 'failed') {
      statusClasses = "border-destructive ring-destructive/50 ring-2";
  } else if (executionStatus === 'pending') {
      statusClasses = "opacity-50";
  }

  return (
    <TooltipProvider>
        <Tooltip open={!!validationError}>
            <TooltipTrigger asChild>
                <div
                  className={cn(
                    "min-w-[200px] rounded-lg border-2 bg-card shadow-sm transition-all duration-200 relative",
                    selected ? "ring-2 ring-primary ring-offset-2" : "",
                    !validationError && !executionStatus && color,
                    statusClasses
                  )}
                >
                  {/* Status Indicator Badge */}
                  {executionStatus === 'running' && (
                      <div className="absolute -top-3 -right-3 bg-amber-100 text-amber-600 p-1 rounded-full shadow-sm border border-amber-200 z-10">
                          <Loader2 className="w-4 h-4 animate-spin" />
                      </div>
                  )}
                  {executionStatus === 'completed' && (
                      <div className="absolute -top-3 -right-3 bg-emerald-100 text-emerald-600 p-1 rounded-full shadow-sm border border-emerald-200 z-10">
                          <CheckCircle2 className="w-4 h-4" />
                      </div>
                  )}
                  
                  {/* Validation Error Badge */}
                  {validationError && (
                      <div className="absolute -top-3 -right-3 bg-destructive text-destructive-foreground p-1 rounded-full shadow-sm z-10 animate-bounce">
                          <AlertCircle className="w-4 h-4" />
                      </div>
                  )}

                  {/* Header */}
                  <div className={cn("flex items-center gap-2 px-4 py-2 border-b bg-muted/30 rounded-t-lg")}>
                    <Icon className={cn("w-4 h-4", !validationError && color.replace('border-', 'text-'))} />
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
            </TooltipTrigger>
            <TooltipContent side="top" className="bg-destructive text-destructive-foreground border-destructive">
                <p>{validationError}</p>
            </TooltipContent>
        </Tooltip>
    </TooltipProvider>
  );
};

export default memo(BaseNode);
