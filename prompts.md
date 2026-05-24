# IssueFlow – AI Usage Documentation

## 1. AI Usage Overview

AI was used throughout this assignment as an **assistance tool** to support requirement analysis, implementation planning, code development, testing, and debugging.

The AI assisted with:
- Analyzing and clarifying assignment requirements
- Generating initial project structure and boilerplate code
- Implementing business logic for core and extended features
- Writing and fixing tests
- Debugging implementation issues
- Explaining technical concepts and best practices

## 2. Models Used

Different AI models were selected for specific phases of the work:

- **GPT-5.5**: Initial requirement analysis and planning
- **Claude Opus 4.6**: Initial project structure and entity scaffolding
- **Claude Sonnet 4.5**: Feature implementation, testing, debugging, and code review

## 3. Main Prompts

Below are the key prompts that demonstrate how AI was used responsibly throughout the assignment.

### 3.1 Requirement Analysis

```
Read the assignment requirements PDF and the README API contract. 
Help me identify:
- All required entities and their relationships
- All API endpoints and their specifications
- Business rules and validation constraints
- Extended features and their implementation requirements

Cross-reference the PDF requirements with the README to identify any ambiguities 
or missing specifications.
```

### 3.2 Initial Implementation Planning

```
Based on the IssueFlow requirements, create the initial NestJS project structure 
with TypeORM entities for:
- User management with role-based access
- JWT authentication with logout support
- Project and ticket management
- Comment system with mentions
- Audit logging for state changes

Include proper relationships, validation decorators, and basic CRUD operations.
Match the exact API contract from README.md.
```

### 3.3 Extended Feature Implementation

```
Implement the following extended features according to the requirements:
- Ticket dependencies with cycle detection
- File attachments (10MB limit, type validation)
- CSV import/export for tickets
- Soft delete with restore capability
- Auto-escalation for overdue tickets
- Auto-assignment based on developer workload

Ensure all features integrate with the existing codebase and follow NestJS best practices.
```

### 3.4 Concurrency Control Implementation

```
The requirements state that tickets and comments cannot be updated simultaneously 
by multiple users. Implement concurrency control using TypeORM features. 
Handle conflicts with appropriate error responses.
```

### 3.5 Testing Support

```
Write comprehensive tests covering:
- Core functionality (users, auth, projects, tickets, comments)
- Extended features (dependencies, attachments, mentions, auto-assignment)
- Edge cases (circular dependencies, concurrent updates, validation errors)

Follow NestJS testing conventions and ensure all tests are reliable and maintainable.
```

### 3.6 Debugging and Issue Resolution

```
The e2e tests are failing with [specific error]. Review the test expectations 
and the implementation to identify the issue. Explain the root cause and provide 
a fix.
```

### 3.7 Code Review and Documentation

```
Review the implementation for:
- Compliance with the README API contract
- Proper error handling and validation
- Code clarity and maintainability
- Adherence to NestJS and TypeScript best practices

Identify any issues or improvements needed before submission.
```

## 4. Responsible AI Usage

I followed these principles to ensure responsible AI usage:

### 4.1 Understanding and Ownership
- I read and understood the complete requirements document before implementation
- I reviewed all AI-generated code for correctness and clarity
- I made all final decisions on architecture and implementation approach
- I understand every part of the submitted code and can explain it in detail

### 4.2 Verification and Testing
- I ran the full build process to ensure compilation succeeds
- I executed all tests (unit and e2e) and verified they pass
- I manually tested critical features using the API endpoints
- I cross-checked the implementation against the PDF requirements and README contract

### 4.3 Quality Assurance
- I reviewed AI suggestions and selected appropriate solutions
- I debugged issues myself when tests failed
- I ensured code follows TypeScript and NestJS conventions
- I verified input validation and error handling meet requirements

### 4.4 Accountability
- I take full responsibility for the submitted implementation
- I am prepared to explain any design decision or code section
- I acknowledge that AI was used as a tool, not as a replacement for my own work
- I verified that all 16 functional areas from the requirements are correctly implemented

## 5. Summary

AI was used effectively throughout this assignment to accelerate development while maintaining quality and understanding. The submitted solution represents my work, reviewed and verified at each step. I am confident in the implementation and ready to discuss any aspect of the code or the development process.
