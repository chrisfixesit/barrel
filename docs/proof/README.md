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
- 2026-12-30: Packing engine written test-first: shared types and unit
  conversion, the size catalogue (55 gallon barrel; EO, EH and E boxes), a
  height-map placer that tries every way up, soft-fill and the
  fits / tight / over answer, packing across several barrels or boxes, and
  the size suggestion. The checks on what the AI reader returns and the
  daily read caps are written and tested; the AWS side of the reader is next.
  64 tests pass.
- 2026-12-30: The phone-first screen is built: choose a barrel or box, add
  items from a screenshot, plain words or by hand, see the packed result in
  3D with the answer in words, and get a suggested size for what is left.
  The list is kept on the phone. Packing runs in a Web Worker. 98 tests pass.
  The screenshot and plain-words reader shows a clear message until its AWS
  side is connected.
- 2026-12-30: Christopher chose the "Madras" look from six design
  directions. The app now carries it: a madras band across the top in red,
  gold and green, Rubik lettering, and the same colours on the list badges
  and in the 3D view. 101 tests pass.
- 2026-12-30: Sharing and printing. "Share this list" opens the phone's
  share sheet or copies a link; the link carries the whole list after the #,
  so nothing is stored on a server. Opening it shows the packed result
  read-only with "Make my own copy". A damaged link says so plainly.
  "Print the packing list" prints the list on its own. 115 tests pass.
