import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { readReplicas } from "@prisma/extension-read-replicas";

declare global {
  var prismaClient: PrismaClient;
}

export const prismaClient: PrismaClient =
  global.prismaClient ||
  new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
    errorFormat: "pretty",
  });

if (process.env.NODE_ENV !== "production") global.prismaClient = prismaClient;

export const prismaReadClient = prismaClient
  .$extends(
    readReplicas({
      replicas: [
        new PrismaClient({
          adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
        }),
      ],
    })
  )
  .$replica();
