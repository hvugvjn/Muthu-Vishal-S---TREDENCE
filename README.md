
# HR Workflow Designer

A production-style visual workflow builder for designing, validating, and simulating HR automation processes. This application enables HR admins to visually model onboarding, approvals, and automated system actions with real-time validation, execution tracing, and full configuration control.

This project demonstrates frontend system design, state orchestration, graph-based workflows, and interactive simulation engines built with modern React architecture.

🚀 Live Setup & Local Run

1️⃣ Install Dependencies
npm install

2️⃣ Start Development Server
npm run dev

3️⃣ Open in Browser
http://localhost:5173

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

🔮 Future Enhancements (Product Roadmap)

If given additional time, I would extend this system with:

Workflow persistence with PostgreSQL + API layer

Branching condition nodes

Role-based access control

Version history per workflow

Export / Import as JSON

Execution replay engine

🧾 Submission Notes

Built with React + TypeScript

Uses mock APIs only (no backend required)

Follows production-grade validation rules

Structured for enterprise-scale extensibility