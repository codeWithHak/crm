# Income

One read-only income page inside Twenty. Twenty is the CRM: all clients, deals, retainers, projects and payments are entered and changed in Twenty. This app only reads them.

It adds three things:

- **Income** in the sidebar: MRR, income this month, active clients, pipeline value, income per month and the client list.
- A client view on the same page (`?client=<company id>`): contacts, retainers, projects with phases, and payments.
- An **Income** tab on each Company page, with the same client view.

MRR (monthly retainers) and project income are always two separate numbers. Amounts are in US dollars, as received after fees.

## What the workspace needs

The app does not create tables. It reads the custom objects `retainer`, `project`, `phase` and `payment`, the company field `source`, and these deal stages: Lead, Talking, Proposal sent, Won, Lost. A deal in another stage is listed under "Data to fix" and is not counted.

Rupee amounts use a daily rate from `@fawazahmed0/currency-api`. Only the date and the currency go out, no amounts and no names.

## Install or update

```bash
yarn install
export TWENTY_API_URL=http://localhost:3000
export TWENTY_API_KEY=...
npx twenty@2.73.0 app apply --create
```

Leave out `--create` for an update. Run `npx twenty@2.73.0 app plan` first to see what will change.

## Check

```bash
yarn test
yarn typecheck
yarn lint
```

The money, rate and client rules are in `src/rules`. This is the copy in use. The tests use made-up data.

## Font

`public/space-grotesk-latin.woff2` is Space Grotesk, Copyright 2020 The Space Grotesk Project Authors, under the SIL Open Font License 1.1 (https://openfontlicense.org).
