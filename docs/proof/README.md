# How this was built

Barrel is built with an AI coding agent (Claude) using the `aws-amplify`
skill from the Agent Toolkit for AWS. This log is added to after every task.

## Log

- 2026-12-29: Design agreed (revision 2) and build plan written. The agent
  loaded the `aws-amplify` skill through the AWS MCP server and read its
  references on getting started, grants and row level security, and the
  Amazon Bedrock integration to shape the plan.
- 2026-12-30: Project scaffolded with Vite, React and TypeScript. Tests run
  with Vitest.

## Proof files

- `installed-skills.txt`: output of `aws agent-toolkit list-installed-skills`
  (added once the toolkit is installed on the build machine).
