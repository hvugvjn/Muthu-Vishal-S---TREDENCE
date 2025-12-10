
# HR Workflow Designer

A React-based visual workflow builder for HR processes. This application allows HR admins to visually create, configure, and simulate internal workflows such as onboarding, leave approvals, and automated tasks.

## 🚀 How to Run

1.  **Install Dependencies:**
    ```bash
    npm install
    ```
2.  **Start Development Server:**
    ```bash
    npm run dev:client
    ```
3.  **Open Application:**
    Navigate to `http://localhost:5000` (or the URL provided by Replit).

## 🏗️ Architecture

The application follows a **Modular Architecture** with a clear separation of concerns:

*   **Frontend Framework:** React (Vite) + TypeScript for type safety.
*   **Canvas Engine:** `@xyflow/react` (React Flow) handles the interactive graph, drag-and-drop, and node connections.
*   **State Management:** `Zustand` (`useWorkflowStore.ts`) manages the global state of the workflow (nodes, edges, selection) and simulation logs. This avoids prop drilling and keeps the canvas logic clean.
*   **Form Management:** `React Hook Form` + `Zod` manages the property configuration panel. Forms are dynamic and update based on the selected node type.
*   **Styling:** `Tailwind CSS` for utility-first styling and `Shadcn/UI` (customized) for a polished, professional SaaS aesthetic.
*   **Mock API:** A service layer (`services/api.ts`) simulates backend interactions for fetching automation options and running workflow simulations.

### Folder Structure

```
src/
├── components/
│   ├── flow/           # Custom React Flow Node components (Start, Task, Approval, etc.)
│   ├── forms/          # Property configuration forms
│   └── ui/             # Reusable UI components (Buttons, Inputs, Dialogs)
├── services/           # Mock API and Simulation logic
├── store/              # Global Zustand store
├── pages/              # Main page views
└── lib/                # Utilities (Tailwind class merger, etc.)
```

## ✅ Completed Features

1.  **Visual Canvas:**
    *   Drag-and-drop node library.
    *   Infinite grid canvas with zoom/pan controls.
    *   Custom styled nodes (Start, Task, Approval, Automated, End).

2.  **Node Configuration:**
    *   Dynamic properties panel that changes based on selection.
    *   Form validation and real-time/on-blur updates.
    *   Dynamic parameter fields for Automated nodes (fetched from Mock API).

3.  **Mock API Integration:**
    *   `GET /automations`: Simulates fetching available system actions.
    *   `POST /simulate`: Validates the graph and returns a step-by-step execution trace.

4.  **Workflow Validation & Simulation:**
    *   **Connectivity Checks:** Ensures all nodes are connected and flow logic is valid.
    *   **Rule Validation:**
        *   Start Node must have 0 incoming edges.
        *   End Node must have 0 outgoing edges.
        *   No cycles allowed.
    *   **Execution Trace:** Visual log of the simulated workflow run.

## 🔮 Future Improvements

If I had more time, I would implement:

1.  **Backend Integration:** Connect to a real Node.js/Express backend to persist workflows to a database (PostgreSQL).
2.  **Advanced Branching:** Support "Condition" nodes that split the workflow path based on variable values (e.g., "If Salary > 50k").
3.  **User Roles:** Add authentication and separate views for "Admin" (Designer) and "Employee" (User).
4.  **Version Control:** Allow saving simulation drafts and version history of workflows.
5.  **Export/Import:** Export workflows as JSON/YAML for backup or migration.

## 🛠️ Tech Choices

*   **React Flow (@xyflow/react):** Chosen for its robustness, performance, and customization capabilities for node-based editors.
*   **Zustand:** Selected over Redux for its simplicity and minimal boilerplate, which is perfect for this scope.
*   **Tailwind CSS:** Enables rapid UI development with a consistent design system.
*   **TypeScript:** Essential for maintaining code quality and preventing runtime errors in complex graph logic.
