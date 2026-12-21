# AGENTS.md — Krikbuzz Live

## 1. Project Context

Read `PROJECT_SPEC.md` before starting any task. Treat it as the source of truth for assignment requirements.

## 2. Development Workflow

- Work on one task at a time.
- Read `PROGRESS.md` before starting.
- Explain the implementation plan before modifying code.
- Do not implement unrelated features.
- Ask for clarification when requirements are unclear.
- Do not change the technology stack without approval.

## 3. Code Quality

- Write clean, modular and maintainable code.
- Follow the required API and WebSocket contracts exactly.
- Implement proper validation and error handling.
- Never hardcode API keys, passwords or secrets.
- Keep the application simple and interview-friendly.

## 4. Testing

- Test every implemented feature.
- Verify edge cases and error scenarios.
- Never mark a task as completed without verification.
- Report test failures and unresolved bugs.

## 5. Progress and Restore Points

Update `PROGRESS.md` after every completed task with:

- Current phase
- Completed tasks
- Pending tasks
- Modified files
- Test results
- Known bugs
- Next action

If development is interrupted by a doubt or debugging session, resume from the last recorded restore point.

## 6. Git Workflow

- Use meaningful commit messages.
- Keep commits focused on individual tasks.
- Never commit secrets.
- Do not commit or push automatically without approval.

## 7. Documentation

- Keep `README.md` and `ARCHITECTURE.md` updated.
- Document important technical decisions.
- Maintain an AI usage log.
- Explain implemented features so the developer can understand and defend them during the interview.

## 8. Priorities

1. Mandatory requirements
2. Correct functionality
3. Testing and reliability
4. User experience
5. Optional and bonus features

Do not start optional features until mandatory requirements are completed and tested.

## 9. Chosen Stack. 

1. Frontend: React. 
2. Backend: Node.js with Express. 
3. Database: PostgreSQL. 
4. Real-time: native WebSocket. 