# Database Migrations — How It Works Now

We used to run SQL by hand on whatever machine needed a schema change. That caused drift — local DBs and prod ended up with different columns. We now use **node-pg-migrate** to track every schema change as a file in git.

There are only two commands you need.

## `npm run migrate:create describe_your_change`

Use this **only when you're the one making a schema change.** It creates an empty timestamped file in `backend/migrations/`. Open it and write the SQL yourself, e.g.:

```sql
ALTER TABLE public.loans ADD COLUMN lender_notes text;
```

## `npm run migrate:up`

Use this to **apply** migrations — both your own new one (to test it locally) and any pulled from a collaborator.

- After creating a migration → run this to apply and test it locally
- After `git pull` and someone else added a migration → run this, it applies whatever's new and skips whatever's already applied
- Always safe to run — does nothing if there's nothing new

## The full loop when you change the schema

```bash
npm run migrate:create describe_your_change   # 1. create the file
# 2. write the SQL inside it
npm run migrate:up                             # 3. apply + test locally
git add backend/migrations/
git commit -m "describe your change"
git push                                        # 4. deploy applies it to the VPS automatically
```

## The full loop when you just pull someone else's change

```bash
git pull
cd backend
npm run migrate:up
```

That's the whole thing.

## One database, two schemas

There is **one** database. Inside it:

- **`public`** schema — real business data (customers, loans, payments…) and the `users` table
- **`sandbox`** schema — the same tables with demo data, used by the testing account

`npm run migrate:up` (in `backend/`) does everything in the right order:

1. applies new migrations to `public`
2. creates the `sandbox` schema if it doesn't exist yet (`scripts/setupSandboxSchema.js` — clones `public`'s table structure; a no-op afterwards)
3. applies the same new migrations to `sandbox` (`node-pg-migrate up --schema sandbox`)

Each schema keeps its own `pgmigrations` table, so each knows what it has applied.
Deploy runs the same three steps on the VPS automatically.

### Rule for new migrations: don't write `public.`

Write table names **unqualified** (`ALTER TABLE loans …`, not `ALTER TABLE public.loans …`)
so the same file applies to both schemas. The four oldest migrations use `public.` — that's
fine, they were already applied before the sandbox schema existed and are never re-run.

A migration that changes the **`users`** table only makes sense in `public`. Guard it so
the sandbox run skips it, e.g. in a JS migration:

```js
export const up = (pgm) => {
  pgm.sql(`DO $$ BEGIN
    IF current_schema() = 'public' THEN
      ALTER TABLE users ADD COLUMN something text;
    END IF;
  END $$;`);
};
```

### Demo data

```bash
cd backend
npm run seed:sandbox                 # adds 750 demo customers to the sandbox schema
node seedSandbox.js --wipe           # clear the sandbox first, then seed
node seedSandbox.js --customers=200  # different size
```

The seeder only ever connects with `search_path = sandbox`, so it cannot touch real data.

## Rules of thumb

- Never edit an old migration file once it's pushed and applied anywhere — write a new one instead, even to fix a mistake.
- Never run raw SQL directly against the VPS database. If it's not a migration file, it didn't happen (as far as the rest of the team knows).
- If `migrate:up` ever fails with something like `relation already exists`, stop and ask — it usually means the DB you're pointing at is out of sync with what git thinks has been applied.
- If `migrate:up` says "No migrations to run!" but you expected changes, check your terminal doesn't have a leftover `DATABASE_URL` environment variable overriding `.env` — this actually happened during setup once. Run `node -e "require('dotenv').config(); console.log(process.env.DATABASE_URL)"` to see what it's really pointing at.