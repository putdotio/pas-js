import { BehaviorSubject } from "rxjs";
import { v4 as uuid } from "uuid";
import type { PutioAnalyticsCache } from "./cache";

export interface IPutioAnalyticsUserAttributes {
  anonymousId: string;
  id?: string;
  hash?: string;
  properties?: Record<string, unknown>;
}

interface ICachedUserAttributes {
  anonymousId?: string;
  id?: string | null;
  hash?: string | null;
}

const isJsonObject = (value: unknown): value is object =>
  Object.prototype.toString.call(value) === "[object Object]";

const isCachedString = (value: unknown): value is string =>
  Object.prototype.toString.call(value) === "[object String]";

const isCachedUserAttributes = (value: unknown): value is ICachedUserAttributes =>
  isJsonObject(value) &&
  (!("anonymousId" in value) || isCachedString(value.anonymousId)) &&
  (!("id" in value) || value.id === null || isCachedString(value.id)) &&
  (!("hash" in value) || value.hash === null || isCachedString(value.hash));

const createAttributes = (
  cachedAttributes: ICachedUserAttributes = {},
): IPutioAnalyticsUserAttributes => ({
  anonymousId: cachedAttributes.anonymousId ?? uuid(),
  id: cachedAttributes.id ?? undefined,
  hash: cachedAttributes.hash ?? undefined,
  properties: {},
});

export interface IPutioAnalyticsUser {
  attributes: BehaviorSubject<IPutioAnalyticsUserAttributes>;
  alias: (params: { id: string | number; hash: string }) => IPutioAnalyticsUserAttributes;
  identify: (params: {
    id: string | number;
    hash: string;
    properties: Record<string, unknown>;
  }) => IPutioAnalyticsUserAttributes;
  clear: () => IPutioAnalyticsUserAttributes;
}

const createUser = (cache: PutioAnalyticsCache): IPutioAnalyticsUser => {
  const CACHE_KEY = "pas_js_user";
  const cachedAttributes = cache.get(CACHE_KEY);

  const attributes = new BehaviorSubject(
    createAttributes(isCachedUserAttributes(cachedAttributes) ? cachedAttributes : undefined),
  );

  attributes.subscribe({
    next: (nextAttributes) =>
      cache.set(CACHE_KEY, {
        id: nextAttributes.id,
        anonymousId: nextAttributes.anonymousId,
        hash: nextAttributes.hash,
      }),
  });

  const alias = ({ id, hash }: { id: string | number; hash: string }) => {
    attributes.next({ ...attributes.getValue(), id: String(id), hash });

    return attributes.getValue();
  };

  const identify = ({
    id,
    hash,
    properties,
  }: {
    id: string | number;
    hash: string;
    properties: Record<string, unknown>;
  }) => {
    attributes.next({
      ...attributes.getValue(),
      id: String(id),
      hash,
      properties,
    });

    return attributes.getValue();
  };

  const clear = () => {
    attributes.next(createAttributes());

    return attributes.getValue();
  };

  return {
    attributes,
    alias,
    identify,
    clear,
  };
};

export default createUser;
