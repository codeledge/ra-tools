# ra-data-simple-prisma

## 9.0.0

### Major Changes

- Security hardening of the server handlers.

  - Fix prototype pollution: sort fields, filter keys (including dotted keys) and `getManyReference` targets with a `__proto__`, `prototype` or `constructor` segment are rejected.
  - `getModel` refuses `$`-prefixed client methods (`$queryRawUnsafe`, `$transaction`...) and inherited property names, so a request body can no longer resolve them as a model.
  - `getManyReferenceHandler` combines the reference scope and the request filter with `AND`, so a filter on the target field can no longer replace the scope.
  - New `filterableFields` and `sortableFields` options on the list handlers to allow-list filterable/sortable field paths (also enforced inside raw `OR`/`AND`/`NOT`). Sort order must be `asc`/`desc`.
  - Depends on `deverything` ^6.1.1, whose `setObjectPath` refuses those segments and throws an `Error` (not an `RDSPError`).
  - `RDSPError` is now exported and carries an HTTP `status` (400 for invalid requests, 404 for unknown models).

  ### Breaking changes

  - `getListHandler`, `getInfiniteListHandler` and `getManyReferenceHandler` now require pagination and throw `RDSPError` when it is missing (previously the query was unbounded).
  - `extractSkipTake` throws when `page`/`perPage` aren't positive integers or `perPage` is above `maxPerPage` (default 1000, react-admin's export size). Pass `maxPerPage` to the list handlers to change it.
  - Invalid sort orders and unsafe field paths throw instead of being passed to Prisma.
  - `getManyReferenceHandler` queries `where: { AND: [{ [target]: id }, filter] }` instead of a shallow merge.

  ### Migration

  1. Check `req.resource` against an allow-list of the resources your admin exposes before calling a handler (see README, Security).
  2. If you call list handlers server-side without pagination, add `pagination`; raise `maxPerPage` if you legitimately need pages over 1000 rows.
  3. Catch `RDSPError` and respond with `error.status`.

### Minor Changes

- 6066963: Add `ra-data-simple-prisma/server` subpath export for server-side use.

  The server entry contains only the Prisma request handlers and helpers
  and has no dependency on `react-admin` (and therefore no transitive
  dependency on `ra-core`, `ra-ui-materialui`, or `react-router-dom`).
  Importing from this subpath inside Next.js / Vercel serverless functions
  avoids tracing UI-only packages into the function bundle and fixes ESM
  resolution failures caused by `react-router-dom@7.x`'s `exports` field.

  The top-level `ra-data-simple-prisma` import is unchanged and still
  re-exports both the client-side `dataProvider` and the server-side
  handlers, so this is a non-breaking change. `react-admin` is now marked
  as an optional peer dependency for server-only consumers.

### Patch Changes

- Support Prisma 7 in the published types. The `prismaClient` parameter type no longer imports `@prisma/client/runtime/library`, which Prisma 7 removed, so the package's types build and typecheck on Prisma 5, 6 and 7. It now accepts any client, plain or extended, including the read-replicas client that the old type rejected.

## 8.0.1

### Patch Changes

- Fix bind handler TypeScript types so defaults can supply a partial audit config (e.g. the audit model) without requiring a full `AuditOptions` / `authProvider` at bind time. Call-site options use `BoundHandlerOptions` so overrides stay partial too.

## 8.0.0

### Major Changes

- `resourceToModelMap` is server-only. The frontend `dataProvider` no longer accepts it, and the request payload no longer includes `model`.
- Bind functions (`bindCreateHandler`, `bindGetListHandler`, …) so you can set shared handler defaults once.

### Migration

1. Remove `resourceToModelMap` from the client `dataProvider(...)` call.

```ts
// before
dataProvider("/api", {
  resourceToModelMap: { admin: "adminUser" },
});

// after
dataProvider("/api");
```

2. Pass `resourceToModelMap` on the server, on every handler (or once on `defaultHandler` if that is your catch-all).

```ts
await defaultHandler(body, prismaClient, {
  resourceToModelMap: { admin: "adminUser" },
});

await getListHandler(body, prismaClient, {
  resourceToModelMap: { admin: "adminUser" },
});
```

3. If you don't want to repeat that map (and the prisma client / audit defaults) on every call, bind the handlers once. Call-site options still override.

```ts
export const getListHandler = bindGetListHandler({
  prismaClient,
  resourceToModelMap: { admin: "adminUser" },
});

export const createHandler = bindCreateHandler({
  prismaClient,
  resourceToModelMap: { admin: "adminUser" },
  audit: { model: prismaClient.audit_log },
});

await getListHandler(body);
await createHandler(body, { audit: { authProvider } });
```

## 7.7.0

### Minor Changes

- transform rows

## 7.6.0

### Minor Changes

- transformRows

## 7.5.3

### Patch Changes

- no export

## 7.5.2

### Patch Changes

- delete audit payload

## 7.5.1

### Patch Changes

- feat: support Prisma's "omit" field

## 7.5.0

### Minor Changes

- drop `diff` property in audit payload
- NOTE: this could sound like a breaking change but the quality of the diff was so bad that relying on it by consumers would have been unlikely

## 7.4.0

### Minor Changes

- Types and custom primary key

## 7.3.0

### Minor Changes

- improvements on handlers

## 7.2.0

### Minor Changes

- trueOnly

## 7.1.1

### Patch Changes

- patch axios

## 7.1.0

### Minor Changes

- More options

## 7.0.0

### Major Changes

- allow orderBy in options to actually be applied
- remove `asTransaction` option
- the merge of `clientWhere` (ra payload) and server side options is:
  - shallow
  - server always wins

## 6.4.3

### Patch Changes

- in

## 6.4.2

### Patch Changes

- typo

## 6.4.0

### Minor Changes

- optional transaction

## 6.3.0

### Minor Changes

- transaction

## 6.2.0

### Minor Changes

- add "has" operator

## 6.1.0

### Minor Changes

- add hasFieldChanged

## 6.0.1

### Major Changes

- No need to provide model to any handler, it is inferred from the request. createHandler(,`prisma.post`) => createHandler(,`prisma`)

## 5.5.0

### Minor Changes

- fix: getManyReference total count

## 5.4.0

### Minor Changes

- Allow inline field perms
- whitelist ids

## 5.3.0

### Minor Changes

- whitelist ids

## 5.2.1

### Patch Changes

- allow extended client

## 5.1.0

### allowKeys in update

## 5.0.0

### Breaking changes: Infinite List and nested where

- nested where (default dot notation)
- \_pgjson operator to drill down a postgres json field
- getInfiniteListHandler

## 4.0.2

### Fix null not added to filter

- in extractWhere

## 4.0.1

### Fix missing transform on handlers

- getMany and getManyReference

## 4.0.0

### Breaking changes on getOneHandler and getListHandler options

- add changelog file
- transformRow and transform must return value
