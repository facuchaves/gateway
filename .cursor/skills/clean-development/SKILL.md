---
name: clean-development
description: Develops features with clean code, good practices, no duplicated code, readable and maintainable structure, more than 85% coverage, and exclusions for files that do not need tests. Use when implementing, fixing, reviewing, or testing the gateway, microservice, React, or React Native apps, or when the user mentions clean code, coverage, tests, PRs, or development standards.
---

# Clean development

Use this skill for every code change in this app. A change is not done until the behavior works, the code is readable, and coverage stays above 85%.

## Clean code

- Keep names explicit. A function does one job.
- Prefer small functions and early returns over nested conditionals.
- Do not copy the same block. Extract a helper, mapper, or shared fixture.
- Keep controllers and screens thin. Put rules in services, mappers, or hooks.
- Normalize data in one place. Do not scatter `?? null`, date formatting, or DTO mapping.
- Type the values you pass around. Avoid `any` unless a test mock truly needs it.
- Leave the code easier to read than you found it. Remove dead comments and unused branches.

## Tests and coverage

Run the repo coverage command before finishing:

- Gateway / microservice: `yarn test --coverage`
- React: use the repo test script with coverage when it exists
- React Native: `yarn test --coverage`

Required result: statements, branches, functions, and lines all **above 85%**.

If coverage is below 85%:

1. Add tests for uncovered behavior, including error paths and branches.
2. Re-run coverage.
3. Do not lower the threshold to make the build pass.

Cover the logic that can break: services, mappers, storage, guards, pipes, hooks, and UI state. Prefer unit tests for branches and integration/e2e tests for the public contract.

## Files that do not need tests

Exclude these from coverage. They have no business logic, or they are already proven by e2e:

- App bootstrap: `main.ts`, `index`, `App.tsx` wiring
- Nest modules and React providers/config shells
- DTOs, entities, enums, and TypeScript-only types
- Thin repository wrappers around the ORM
- Param decorators
- Config and logger setup
- Demo Nest helpers that are not product behavior: exception filter, logging interceptor, roles middleware
- HTTP controllers and route screens when e2e already covers the contract

Do not exclude a file just to inflate the number. If a file has conditions, mapping, or side effects, test it.

Set the same exclusions in the coverage config and a global threshold of 85.

## Done checklist

- [ ] No duplicated logic
- [ ] Names and flow are readable
- [ ] Tests cover the new behavior and the error paths
- [ ] Coverage is above 85% on statements, branches, functions, and lines
- [ ] Excluded files are only the ones listed above
- [ ] Existing PRs keep the same standard: missing tests or coverage get fixed on those branches
