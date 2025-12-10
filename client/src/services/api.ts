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

export const simulateWorkflow = async (nodes: any[], edges: any[]) => {
    await new Promise(resolve => setTimeout(resolve, 800)); // Simulate processing

    const logs: string[] = [];
    const startNode = nodes.find((n: any) => n.type === 'start');
    
    if (!startNode) {
        return ["❌ Error: No Start Node found. Every workflow must have an entry point."];
    }

    logs.push(`✅ 1. [START] Workflow Initiated: "${startNode.data.label || 'Untitled'}"`);
    logs.push(`   ℹ️ Metadata: ${JSON.stringify(startNode.data.metadata || {})}`);

    let currentNode = startNode;
    let step = 2;
    const visited = new Set<string>();

    // Basic DFS simulation for demo purposes
    while (currentNode) {
        if (visited.has(currentNode.id)) {
            logs.push(`⚠️ Loop detected at node "${currentNode.data.label}". Stopping simulation.`);
            break;
        }
        visited.add(currentNode.id);

        const outEdges = edges.filter((e: any) => e.source === currentNode.id);
        
        if (outEdges.length === 0) {
            if (currentNode.type !== 'end') {
                 logs.push(`⚠️ Workflow stopped unexpectedly at "${currentNode.data.label}" (No path forward).`);
            } else {
                 logs.push(`🏁 Workflow Completed Successfully.`);
            }
            break;
        }

        // For demo, just take the first path. Real simulation would handle branching.
        const nextEdge = outEdges[0];
        const nextNode = nodes.find((n: any) => n.id === nextEdge.target);
        
        if (!nextNode) break;

        let actionLog = "";
        switch (nextNode.type) {
            case 'task':
                actionLog = `👤 Task assigned to ${nextNode.data.assignee || 'Unassigned'}`;
                break;
            case 'approval':
                actionLog = `⚖️ Pending Approval from ${nextNode.data.approverRole || 'Manager'}`;
                break;
            case 'automated':
                actionLog = `⚙️ Executing System Action: ${nextNode.data.actionType || 'Unknown'}`;
                break;
            case 'end':
                actionLog = `🏁 Process Finished: ${nextNode.data.endMessage || 'Done'}`;
                break;
        }

        logs.push(`${step}. [${nextNode.type.toUpperCase()}] ${nextNode.data.label || 'Untitled'}`);
        if (actionLog) logs.push(`   ${actionLog}`);
        
        currentNode = nextNode;
        step++;
    }
    
    return logs;
}
