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
- 2026-12-30: The build moved to Claude Code on the Mac. The `aws-amplify`
  skill (version 3) was installed with
  `aws agent-toolkit add-skill --skill-name aws-amplify --agent claude-code`;
  the output is in `installed-skills.txt`. The agent read the skill and its
  references on getting started, the backend, migrations, grants and row
  level security, the Node.js adapter, routes, the Bedrock integration and
  deploying, and followed them for everything below.
- 2026-12-30: The AWS side of the reader. `aws amplifygen3 local init --type
  fullstack` scaffolded the backend. One migration adds the `read_counts`
  table and an `add_read` function, with row level security on and no grants
  for visitors, so only the server reaches it. The reader is a small Node.js
  server packaged with the Amplify Node.js adapter: `/api` goes to it and the
  rest is the static site. Sign-up is switched off. Tested on the local
  stack: a visitor's key is refused on the table and the function, the
  server's calls count correctly, and bad requests are refused before they
  cost a read.
- 2026-12-30: A test with a made-up order screenshot caught the model
  turning 30.5 x 20.4 x 14.3 in into 305 x 204 x 143 mm. The reader was
  changed so the model only copies sizes as printed, with their unit, and
  the code does the conversion. The same screenshot now reads 775 x 518 x
  363 mm. Claude Haiku 4.5 was chosen over Amazon Nova 2 Lite after trying
  both on the same inputs. 148 tests pass.
- 2026-12-30: `aws amplifygen3 create` made the app, `aws amplifygen3
  integration connect bedrock --arn ...` connected Bedrock pinned to the one
  model, and `aws amplifygen3 deploy` put it on the preview environment.
- 2026-12-30: An automated security review of the pushed code found two
  weaknesses in the read limits: the check and the count were separate
  calls, so a burst could pass the check together, and the per-phone limit
  rested on an id the phone chooses. A second migration replaces them with
  one function that decides and counts under a lock, and adds a limit per
  network address taken from the `cloudfront-viewer-address` header the
  platform sets. Tested on the local stack with bursts: 40 reads at once
  from one phone counted exactly 15, and 100 at once from one address with
  made-up phone ids counted exactly 60. 160 tests pass.

## Proof files

- [`installed-skills.txt`](installed-skills.txt): the install command and the
  output of `aws agent-toolkit list-installed-skills` on the build machine.
- `amplify.jsonc`, `migrations/` and `server/` in this repository are what
  the skill's guidance produced.
