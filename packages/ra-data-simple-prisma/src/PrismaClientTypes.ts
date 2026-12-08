/**
 * Any Prisma client: a plain `PrismaClient`, or one returned by `$extends`
 * (read replicas, custom extensions). Models are looked up by name at runtime
 * (see getModel), so no Prisma type is needed here. Importing none keeps the
 * published types working on every supported Prisma version: Prisma 7 no
 * longer exports `@prisma/client/runtime/library`.
 */
export type PrismaClientOrDynamicClientExtension = object;
