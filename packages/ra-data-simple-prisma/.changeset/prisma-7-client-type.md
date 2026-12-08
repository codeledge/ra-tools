---
"ra-data-simple-prisma": patch
---

Support Prisma 7 in the published types. The `prismaClient` parameter type no longer imports `@prisma/client/runtime/library`, which Prisma 7 removed, so the package's types build and typecheck on Prisma 5, 6 and 7. It now accepts any client, plain or extended, including the read-replicas client that the old type rejected.
