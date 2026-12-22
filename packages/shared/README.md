# @adsapp/shared (copy)

A copy of the backend's `addsapp_BE/packages/shared`: the zod schemas, types, enums and error codes the API uses. It lives here so this repo builds on its own (Vercel builds only this repo).

**Don't edit `src/` here.** Change it in the backend, then copy it over:

```bash
pnpm sync:shared          # copy addsapp_BE/packages/shared/src here (the repos side by side)
pnpm sync:shared --check  # only report whether the copy is out of date
```

The server checks every rule itself, so an old copy can only make the forms' hints differ from the server. It never lets bad data through.

`tsconfig.json` repeats the backend's `@adsapp/config/tsconfig.base.json` options, because that package isn't in this repo.
