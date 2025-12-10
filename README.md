
# HR Workflow Designer

A production-style visual workflow builder for designing, validating, and simulating HR automation processes. This application enables HR admins to visually model onboarding, approvals, and automated system actions with real-time validation, execution tracing, and full configuration control.

This project demonstrates frontend system design, state orchestration, graph-based workflows, and interactive simulation engines built with modern React architecture.

🚀 Live Setup & Local Run

1️⃣ Install Dependencies
npm install

2️⃣ Start Development Server
npm run dev

3️⃣ Open in Browser
http://localhost:5000

🏗️ High-Level Architecture

The system is designed using a modular, scalable frontend architecture inspired by real-world internal tools.

🔹 Core Design Principles

Separation of concerns between UI, state, validation, and simulation logic

Graph-based workflow modeling

Single source of truth with state isolation

Strict pre-execution validation

Deterministic simulation engine

🔹 Technology Stack

Frontend Framework: React + Vite + TypeScript

Graph Engine: React Flow (@xyflow/react)

State Management: Zustand (global workflow + history store)

Form System: React Hook Form + Zod

Styling: Tailwind CSS + Shadcn UI

Mock API Layer: In-app API abstraction for actions & simulation

🗂️ Scalable Folder Structure
src/
├── components/
│   ├── flow/           # Custom React Flow nodes
│   ├── forms/          # Dynamic configuration panels
│   └── ui/             # Shared design system components
├── services/           # Mock API + Simulation engine
├── store/              # Zustand global workflow store
├── pages/              # Main application layout
└── lib/                # Shared utility functions


This structure allows independent scaling of UI, logic, and workflow rules.

✅ Core Features Implemented
1️⃣ Visual Workflow Canvas

Drag & drop node system

Infinite zoomable grid

Edge linking with direction enforcement

Custom styled nodes:

Start

Task

Approval

Automated

End

2️⃣ Dynamic Node Configuration Engine

Each node exposes a real-time editable property panel:

Node Type	Configured Fields
Start	Trigger type
Task	Title, Description, Assignee, Due Date
Approval	Role, Auto-Approval Threshold
Automated	Action Type + Dynamic Parameters
End	Completion Message

All inputs are:

Runtime validated

Type-safe via Zod

Synced directly to the graph state

3️⃣ Workflow Validation Engine (Hard Enforcement)

Before simulation, the full workflow is validated for:

✅ Graph rules

Exactly one Start node

At least one End node

No orphan nodes

No illegal edge directions

No incomplete chains

No cycles

✅ Node rules

Required fields for each node type

Action parameter completeness

Approval threshold correctness

❌ Invalid nodes are:

Auto-highlighted in red

Labeled with specific error reasons

Accompanied by tooltips explaining how to fix

4️⃣ Execution Simulation Engine

Once validated, workflows are executed using a real step-by-step state machine:

Each node enters:

⏳ Running

✅ Completed

❌ Failed (if validation is bypassed internally)

Simulation logs are displayed in real time

Execution order strictly follows graph topology

Final status is only marked ✅ when all nodes complete

5️⃣ Canvas-Only Undo / Redo System

Multi-step undo & redo

Snapshot-based history tracking

Reverts:

Node creation

Edge linking

Node movement

Property updates

Strictly scoped to canvas actions (no page navigation)

6️⃣ Professional UX Enhancements

Zoom-to-fit

Validation summary indicator

Inline field errors

Animated action buttons

Guided onboarding hints

Danger zone node deletion

🧠 Engineering Highlights

Graph traversal engine for validation & execution

Deterministic simulation guard (simulation blocked on errors)

State-driven rendering architecture

Zero prop drilling with global store isolation

Fully type-safe workflow modeling

🔐 What This Project Demonstrates to Recruiters

✅ Complex state management
✅ Graph-based UI systems
✅ Real-time validation frameworks
✅ Simulation engines
✅ Scalable frontend architecture
✅ Clean UX engineering
✅ Tool-level product design

This is not a CRUD app — it is an interactive system design project.

✅ What I Completed vs. What I Would Add with More Time
✅ What I Completed

In the given time, I was able to complete all the core requirements of the assignment:

Built a visual workflow canvas using React Flow with drag-and-drop support

Implemented all required node types:

Start

Task

Approval

Automated

End

Added a dynamic properties panel for configuring each node type

Implemented real-time field validation for all node inputs

Built a graph-level validation system:

Only one Start node allowed

At least one End node required

No orphan or unconnected nodes

No invalid edge directions

Added a strict simulation guard so workflows cannot run if any node is incomplete

Built a step-by-step execution simulator with running and completed states

Implemented multi-step Undo and Redo only for the canvas (no page navigation)

Added visual error indicators on invalid nodes with clear messages

Included node deletion with a danger zone

Added basic UX improvements like zoom controls, validation status indicator, and animated action buttons

🔮 What I Would Add with More Time

If I had more time to continue improving this project, I would focus on making it more production-ready:

Add backend integration to save, update, and load workflows from a database

Implement conditional branching nodes (if/else type logic)

Add workflow version history and rollback support

Support export and import of workflows as JSON

Add role-based access control for Admin vs User views

Improve the simulation engine with pauses, manual approvals, and error retry handling

Add activity logs and execution history

Add analytics dashboard for tracking workflow performance

🧾 Submission Notes

Built with React + TypeScript

Uses mock APIs only (no backend required)

Follows production-grade validation rules

Structured for enterprise-scale extensibility
