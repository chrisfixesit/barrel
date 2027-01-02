# Will it fit?

Will it fit? packs what you're sending home into a shipping
barrel or box in 3D, on your phone, and tells you plainly whether it fits.

Try it at https://will-it-fit.amplify.app

Built for the AWS Builder Center "Amplify Your Ideas" competition, in the
Daily life enhancement category.

## Why

Sending a barrel home is a ritual in Caribbean families abroad. You shop for
weeks, then find out on packing day whether it all goes in. If it doesn't,
something stays behind or you pay for a second barrel you didn't plan for.
Will it fit? answers that before you buy.

## What it does

The front page (`/`) shows an example barrel, packed and turning slowly, that
you can add things to. Your own list lives at `/pack` and starts empty, and a
list someone shares opens at `/l`.

- Pick what you're packing into: a 55 gallon barrel, the common E-size
  boxes, or your own measurements, with an optional weight limit.
- Add what you're sending four ways: a screenshot of an online order,
  plain words ("4 bags of rice 10 lb, clothes for three children"), one tap
  on a common item such as a case of luncheon meat or a bag of rice, or by
  hand with its exact size. Each size is marked as from your order, a guess,
  or yours, and every one can be changed.
- Keep the list in order. Plus and minus change how many, a search finds a
  line on a long list, and a removal can be undone. Each line says where it
  ended up: in the barrel, or left out.
- See it packed in 3D. Rigid things are placed every way up; clothes and
  towels fill the gaps, the way people really pack. Each box carries the
  letter of its line on the list. Turn the view and zoom in and out, and
  search for something to see its boxes stand out from the rest.
- Get a plain answer: fits with room to spare, tight, or doesn't all fit,
  with what was left out and the size that would take the rest.
- Hear about trouble early. Things a shipper may refuse or will want to
  know about, such as glass, are marked on their line.
- Share and print. A link carries the whole list, so nothing is stored on
  a server. The packing list prints on its own.
- You don't need an account. Your list is kept on your phone.

## How it works

```
Phone (React + three.js)                 AWS Amplify Gen 3
┌──────────────────────────┐   /api/read   ┌──────────────────────────────┐
│ list, packing engine in  │ ───────────▶ │ Node.js reader (server/)      │
│ a Web Worker, 3D view    │              │  1. check the request         │
│ list kept on the phone   │ ◀─────────── │  2. count it (Postgres)       │
└──────────────────────────┘    items     │  3. read it (Amazon Bedrock)  │
          ▲ static files                  │  4. convert units, check all  │
          └────────────────────────────── │ static site from dist/        │
                                          └──────────────────────────────┘
```

- Packing (`src/packing/`) runs on the phone. A height-map placer tries
  each rigid item every way up and keeps it supported; soft items are poured
  into the space left. Nothing about your list leaves the phone unless you
  ask the reader to read something.
- The reader (`server/`) is the only server code. It takes up to four
  screenshots (shrunk on the phone first) or a few lines of words, and asks
  Claude Haiku 4.5 on Amazon Bedrock to list the items. The model only reads:
  it copies sizes as printed, with their unit, and the code converts them
  (`server/metric.ts`). Everything it returns is checked before it reaches
  the packer (`server/validate.ts`). Screenshots are read once and not kept.
- Limits live in the app's Amplify Postgres database: each day 15 reads
  per phone, 60 per network address and 300 for everyone (`migrations/`,
  `server/cap.ts`). One database function checks the limits and counts the
  read under a lock, so a burst of requests cannot slip past them. The
  address comes from a header the platform sets (an IPv6 visitor is counted
  by their /64 block), and only a hash of it is kept, for a week. The table
  has row level security and no grants for visitors; only the server reaches
  it. Sign-up is switched off because there are no accounts.
- Hosting is one Amplify Gen 3 app: the site is served from `dist/`, and
  requests under `/api` go to the reader through the Node.js adapter
  (`amplify.jsonc`).

## Run it

Needs Node.js 22.12 or later. For the screenshot reader you also need Docker
(for the local Amplify stack), the AWS CLI, and AWS credentials that can call
Amazon Bedrock.

```bash
npm install
npm test        # the tests
npm run dev     # the app alone; the reader says it can't read just now
```

With the reader:

```bash
AWS_PROFILE=your-profile BEDROCK_REGION=us-east-1 \
AI_MODEL_ID=us.anthropic.claude-haiku-4-5-20251001-v1:0 \
aws amplifygen3 local run
```

That starts the local database, applies the migration, and starts the app
with the reader connected to both. To try the reader on its own:

```bash
AWS_PROFILE=your-profile BEDROCK_REGION=us-east-1 \
AI_MODEL_ID=us.anthropic.claude-haiku-4-5-20251001-v1:0 \
node scripts/try-reader.ts "" server/fixtures/order.jpg
```

## Deploy it

```bash
aws amplifygen3 create --name your-app-name
aws amplifygen3 integration connect bedrock --name barrel_reader \
  --app your-app-name --env preview --env production \
  --arn <the inference profile ARN for the model>
aws amplifygen3 deploy                 # preview
aws amplifygen3 deploy -e production   # when preview looks right
```

## What it costs to run

- Amplify hosting and the database run on the Amplify free Basic plan.
- The reader is the only part that costs money. Measured on the sample
  order in `server/fixtures/`: about 2,480 tokens in and 430 out for a
  screenshot, 2,010 in and 470 out for a typed list. At Bedrock's published
  price for Claude Haiku 4.5 in us-east-1 on 30 December 2026 ($1.10 per
  million tokens in, $5.50 out) that is about half a US cent per read.
  Measured again on 2 January 2027, after the reader's instructions grew.
- The ceiling is 300 reads a day for everyone, so about $1.50 a day if every
  read were used at that size. Large screenshots cost more per read; the cap
  on reads still holds.
- Packing, sharing and printing cost nothing: they run on the phone.

## How this was built

With an AI coding agent (Claude) using the `aws-amplify` skill from the Agent
Toolkit for AWS. The log and the proof are in
[docs/proof/README.md](docs/proof/README.md).

## Good to know

Sizes are typical and every one can be changed. Check your shipper's own
limits before you seal it.

## Licence

MIT. See [LICENSE](LICENSE).
