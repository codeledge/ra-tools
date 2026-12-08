import { RDSPError } from "../RDSPError";

// Segments that would let a request reach Object.prototype via a path walk.
const FORBIDDEN_SEGMENTS = new Set(["__proto__", "prototype", "constructor"]);

// Prisma model and field names are identifiers. Anything else coming from the
// request (sort fields, filter keys, reference targets) is rejected.
const SEGMENT_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/;

export const isSafePathSegment = (segment: unknown): segment is string =>
  typeof segment === "string" &&
  SEGMENT_PATTERN.test(segment) &&
  !FORBIDDEN_SEGMENTS.has(segment);

export const assertSafePathSegment = (segment: unknown, context: string) => {
  if (!isSafePathSegment(segment)) {
    throw new RDSPError(`${context}: invalid field name "${String(segment)}"`);
  }
};
