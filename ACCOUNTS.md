# Accounts

The app uses real login accounts now, not a shared password.

## Creating a new account

```bash
cd backend
node createUser.js <username> <password> prod      # the shop owner's account (real data)
node createUser.js <username> <password> sandbox   # our testing account (demo data)
```

The account can log in immediately. The last argument defaults to `prod`.

There are only ever **two** accounts: the shop owner (`prod`) and one for us to test with
(`sandbox`). The portal is for the shop's internal use only — no signup, no customer logins.

## Changing a password — from the app

Log in, go to **Change password** in the header. Requires the current password.

## Changing a password — from the terminal

Use this if someone's locked out or you need to reset it directly:

```bash
cd backend
node resetPassword.js < username > < newPassword >
```

No current password needed — this is a direct database update, so only run it on a trusted machine/server.

## Test account

The testing account points at the **`sandbox` schema** (demo data) instead of the real data,
both inside the same database. This is set per account by the `db_target` column on `users`
(`'prod'` or `'sandbox'`). Photos are also separated: an account can only open photos that
belong to its own data.

## Notes

- No signup page — accounts are only created via `createUser.js`, on purpose.
- No self-service password recovery — use `resetPassword.js` from the terminal instead.

## Checking all the users

```bash
psql -U postgres -d <database name> -c "SELECT id, username, db_target FROM users;"
```

(Locally the database is `girvi_app`; on the VPS it is `girvi_db`.)

## Re-seeding the demo data

```bash
cd backend
node seedSandbox.js --wipe
```

## Switching an account to the demo data

```bash
psql -U postgres -d <database name> -c "UPDATE users SET db_target = 'sandbox' WHERE username = '<username>';"
```
