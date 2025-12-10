export const getAutomations = async () => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 500));
  
  return [
    { id: "send_email", label: "Send Email", params: ["to", "subject", "body"] },
    { id: "generate_doc", label: "Generate Document", params: ["template_id", "output_format"] },
    { id: "slack_notify", label: "Slack Notification", params: ["channel", "message"] },
    { id: "create_ticket", label: "Create Jira Ticket", params: ["project", "summary", "priority"] },
  ];
};

interface ValidationError {
    type: 'error' | 'warning';
    message: string;
}

export const validateWorkflow = (nodes: any[], edges: any[]): ValidationError[] => {
    const errors: ValidationError[] = [];
    const startNodes = nodes.filter(n => n.type === 'start');
    const endNodes = nodes.filter(n => n.type === 'end');

    // 1. Start Node Validation
    if (startNodes.length === 0) {
        errors.push({ type: 'error', message: 'Workflow must have at least one Start node.' });
    } else if (startNodes.length > 1) {
        errors.push({ type: 'error', message: 'Workflow can only have one Start node.' });
    }

    startNodes.forEach(node => {
        const incoming = edges.filter(e => e.target === node.id);
        if (incoming.length > 0) {
            errors.push({ type: 'error', message: `Start node "${node.data.label}" cannot have incoming connections.` });
        }
    });

    // 2. End Node Validation
    if (endNodes.length === 0) {
        errors.push({ type: 'warning', message: 'Workflow has no End node. It may run indefinitely.' });
    }

    endNodes.forEach(node => {
        const outgoing = edges.filter(e => e.source === node.id);
        if (outgoing.length > 0) {
            errors.push({ type: 'error', message: `End node "${node.data.label}" cannot have outgoing connections.` });
        }
    });

    // 3. Connectivity & Cycle Detection
    // Simple DFS for cycle detection
    const visited = new Set<string>();
    const recursionStack = new Set<string>();
    let hasCycle = false;

    function detectCycle(nodeId: string): boolean {
        visited.add(nodeId);
        recursionStack.add(nodeId);

        const outgoingEdges = edges.filter(e => e.source === nodeId);
        for (const edge of outgoingEdges) {
            if (!visited.has(edge.target)) {
                if (detectCycle(edge.target)) return true;
            } else if (recursionStack.has(edge.target)) {
                return true;
            }
        }

        recursionStack.delete(nodeId);
        return false;
    }

    startNodes.forEach(node => {
        if (detectCycle(node.id)) {
            hasCycle = true;
        }
    });

    if (hasCycle) {
        errors.push({ type: 'error', message: 'Cycle detected in workflow. Loops are not currently supported.' });
    }

    // 4. Disconnected Nodes check (simplified)
    // Check if any non-start node has no incoming edges
    nodes.forEach(node => {
        if (node.type !== 'start') {
            const incoming = edges.filter(e => e.target === node.id);
            if (incoming.length === 0) {
                errors.push({ type: 'warning', message: `Node "${node.data.label}" is unreachable (no incoming connections).` });
            }
        }
    });

    // 5. Required Fields
    nodes.forEach(node => {
        if (node.type === 'task' && !node.data.assignee) {
            errors.push({ type: 'error', message: `Task node "${node.data.label}" is missing an Assignee.` });
        }
        if (node.type === 'approval' && !node.data.approverRole) {
            errors.push({ type: 'error', message: `Approval node "${node.data.label}" is missing an Approver Role.` });
        }
        if (node.type === 'automated' && !node.data.actionType) {
            errors.push({ type: 'error', message: `Automated node "${node.data.label}" is missing an Action Type.` });
        }
    });

    return errors;
};

export const simulateWorkflow = async (nodes: any[], edges: any[]) => {
    // 1. Validate
    const validationErrors = validateWorkflow(nodes, edges);
    const blockingErrors = validationErrors.filter(e => e.type === 'error');
    
    if (blockingErrors.length > 0) {
        return [
            "❌ Simulation Aborted: Validation Failed",
            ...blockingErrors.map(e => `   - ${e.message}`)
        ];
    }

    // 2. Simulate
    await new Promise(resolve => setTimeout(resolve, 800)); // Simulate network latency

    const logs: string[] = [];
    const startNode = nodes.find((n: any) => n.type === 'start');
    
    // This should be caught by validation, but double check
    if (!startNode) return ["❌ Critical Error: No Start Node."];

    // Build the request payload that WOULD be sent to the backend
    const payload = {
        nodes: nodes.map(n => ({ id: n.id, type: n.type, data: n.data })),
        edges: edges.map(e => ({ source: e.source, target: e.target })),
        config: { timestamp: new Date().toISOString() }
    };

    logs.push(`🚀 POST /simulate with ${nodes.length} nodes and ${edges.length} edges`);
    logs.push(`✅ 1. [START] Workflow Initiated: "${startNode.data.label}"`);

    let currentNode = startNode;
    let step = 2;
    // We reuse the cycle protection from before just in case, though validation covers it.
    const visited = new Set<string>();

    while (currentNode) {
        if (visited.has(currentNode.id)) break;
        visited.add(currentNode.id);

        const outEdges = edges.filter((e: any) => e.source === currentNode.id);
        
        if (outEdges.length === 0) {
            if (currentNode.type === 'end') {
                 logs.push(`🏁 Workflow Completed Successfully.`);
            } else {
                 logs.push(`⚠️ Workflow stopped at "${currentNode.data.label}" (Dead end).`);
            }
            break;
        }

        // Mock traversal logic
        const nextEdge = outEdges[0];
        const nextNode = nodes.find((n: any) => n.id === nextEdge.target);
        
        if (!nextNode) break;

        let actionLog = "";
        switch (nextNode.type) {
            case 'task':
                actionLog = `👤 Task assigned to ${nextNode.data.assignee}`;
                break;
            case 'approval':
                actionLog = `⚖️ Request sent to ${nextNode.data.approverRole}`;
                if (nextNode.data.autoApproveThreshold) {
                    actionLog += ` (Auto-approve < $${nextNode.data.autoApproveThreshold})`;
                }
                break;
            case 'automated':
                actionLog = `⚙️ Triggered Action: ${nextNode.data.actionType}`;
                if (nextNode.data.actionParams) {
                    actionLog += ` with params ${JSON.stringify(nextNode.data.actionParams)}`;
                }
                break;
            case 'end':
                actionLog = `🏁 Process Finished: ${nextNode.data.endMessage || 'Done'}`;
                break;
        }

        logs.push(`${step}. [${nextNode.type.toUpperCase()}] ${nextNode.data.label}`);
        if (actionLog) logs.push(`   ${actionLog}`);
        
        currentNode = nextNode;
        step++;
    }
    
    return logs;
}
