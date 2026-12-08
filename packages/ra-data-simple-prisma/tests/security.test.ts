import { describe, expect, jest, test } from "@jest/globals";
import { extractOrderBy } from "../src/extractOrderBy";
import { extractSkipTake } from "../src/extractSkipTake";
import { extractWhere } from "../src/extractWhere";
import { getInfiniteListHandler } from "../src/getInfiniteListHandler";
import { getListHandler } from "../src/getListHandler";
import { getManyReferenceHandler } from "../src/getManyReferenceHandler";
import { getModel } from "../src/getModel";
import type {
  GetListRequest,
  GetManyReferenceRequest,
  RaPayload,
} from "../src/Http";
import { RDSPError } from "../src/RDSPError";

const listReq = (
  params: Partial<GetListRequest["params"]>,
): GetListRequest => ({
  method: "getList",
  resource: "post",
  params: {
    pagination: { page: 1, perPage: 10 },
    sort: { field: "id", order: "ASC" },
    filter: {},
    ...params,
  },
});

const referenceReq = (
  params: Partial<GetManyReferenceRequest["params"]>,
): GetManyReferenceRequest => ({
  method: "getManyReference",
  resource: "post",
  params: {
    target: "authorId",
    id: 1,
    filter: {},
    sort: { field: "id", order: "ASC" },
    pagination: { page: 1, perPage: 10 },
    ...params,
  },
});

const makeModel = () => ({
  findMany: jest.fn().mockResolvedValue([] as never),
  count: jest.fn().mockResolvedValue(0 as never),
});

test.each([
  [
    "filter key",
    () => extractWhere(listReq({ filter: { "a.__proto__.p1": 1 } })),
  ],
  [
    "sort field",
    () =>
      extractOrderBy(
        listReq({ sort: { field: "__proto__.p1", order: "ASC" } }),
      ),
  ],
  [
    "reference target",
    () =>
      getManyReferenceHandler(referenceReq({ target: "__proto__.p1" }), {
        post: makeModel(),
      } as any),
  ],
])(
  "a __proto__ %s is refused without polluting Object.prototype",
  async (_, run) => {
    await expect(async () => run()).rejects.toThrow("unsafe path");
    expect("p1" in Object.prototype).toBe(false);
  },
);

test("an invalid sort order is rejected", () => {
  expect(() =>
    extractOrderBy(
      listReq({ sort: { field: "id", order: "sideways" as any } }),
    ),
  ).toThrow("invalid sort order");
});

test.each([["$queryRawUnsafe"], ["constructor"]])(
  "the client member %s is never resolved as a model",
  (resource) => {
    const client = { $queryRawUnsafe: jest.fn() } as any;
    expect(() =>
      getModel({ ...listReq({}), resource } as RaPayload, client),
    ).toThrow(RDSPError);
  },
);

describe("pagination", () => {
  test.each([
    [
      "getListHandler",
      () =>
        getListHandler(listReq({ pagination: undefined }), {
          post: makeModel(),
        } as any),
    ],
    [
      "getInfiniteListHandler",
      () =>
        getInfiniteListHandler(listReq({ pagination: undefined }), {
          post: makeModel(),
        } as any),
    ],
    [
      "getManyReferenceHandler",
      () =>
        getManyReferenceHandler(
          referenceReq({ pagination: undefined as any }),
          { post: makeModel() } as any,
        ),
    ],
  ])("%s refuses a request without pagination", async (_, run) => {
    await expect(run()).rejects.toThrow("pagination is required");
  });

  test.each([
    [{ page: 0, perPage: 10 }],
    [{ page: 1.5, perPage: 10 }],
    [{ page: "1", perPage: 10 }],
    [{ page: 1, perPage: 1001 }],
  ])("invalid pagination %j is rejected", (pagination) => {
    expect(() =>
      extractSkipTake(listReq({ pagination: pagination as any })),
    ).toThrow(RDSPError);
  });

  test("perPage up to 1000 (react-admin's export) is allowed", () => {
    expect(
      extractSkipTake(listReq({ pagination: { page: 2, perPage: 1000 } })),
    ).toEqual({ skip: 1000, take: 1000 });
  });

  test("maxPerPage can be lowered per handler", async () => {
    await expect(
      getListHandler(
        listReq({ pagination: { page: 1, perPage: 100 } }),
        { post: makeModel() } as any,
        { maxPerPage: 50 },
      ),
    ).rejects.toThrow("exceeds the maximum of 50");
  });
});

test("a filter on the target field cannot replace the reference scope", async () => {
  const model = makeModel();
  await getManyReferenceHandler(referenceReq({ filter: { authorId: 999 } }), {
    post: model,
  } as any);

  const where = { AND: [{ authorId: 1 }, { authorId: 999 }] };
  expect(model.findMany).toHaveBeenCalledWith(
    expect.objectContaining({ where }),
  );
  expect(model.count).toHaveBeenCalledWith({ where });
});

describe("filterableFields / sortableFields", () => {
  const filterableFields = ["title", "status", "author.name"];

  test.each([
    [{ title: "x" }],
    [{ title_contains: "x" }],
    [{ author: { name: "x" } }],
    [{ OR: [{ author: { is: { name: "x" } } }, { status: "DRAFT" }] }],
  ])("allowed filter %j passes", (filter) => {
    expect(() =>
      extractWhere(listReq({ filter }), { filterableFields }),
    ).not.toThrow();
  });

  test.each([
    [{ passwordHash_startsWith: "$2" }],
    [{ OR: [{ passwordHash: { startsWith: "$2" } }] }],
    [{ AND: [{ title: "x" }, { NOT: [{ secret: { equals: 1 } }] }] }],
    [{ author: { email: "x" } }],
    [{ title_not: { secret: "x" } }],
    [{ title_OR: [{ hidden: 1 }] }],
  ])("disallowed filter %j is rejected", (filter) => {
    expect(() =>
      extractWhere(listReq({ filter }), { filterableFields }),
    ).toThrow("is not allowed");
  });

  test("without an allowlist, raw OR filters keep working", () => {
    const filter = { OR: [{ amount: { gte: 1000 } }, { status: "A" }] };
    expect(extractWhere(listReq({ filter }))).toEqual(filter);
  });

  test("getListHandler applies both lists", async () => {
    const run = (params: Partial<GetListRequest["params"]>) =>
      getListHandler(listReq(params), { post: makeModel() } as any, {
        filterableFields,
        sortableFields: ["id", "title"],
      });
    await expect(
      run({ filter: { passwordHash_startsWith: "$2" } }),
    ).rejects.toThrow('filtering on "passwordHash" is not allowed');
    await expect(
      run({ sort: { field: "passwordHash", order: "ASC" } }),
    ).rejects.toThrow('sorting on "passwordHash" is not allowed');
  });
});
