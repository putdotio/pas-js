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
  id?: string;
  hash?: string;
}

const isJsonObject = (value: unknown): value is object =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isCachedString = (value: unknown): value is string => typeof value === "string";

const isCachedFiniteNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

const readCachedAttributes = (value: object | undefined): ICachedUserAttributes => {
  if (!isJsonObject(value)) {
    return {};
  }

  const id = "id" in value ? value.id : undefined;

  return {
    anonymousId:
      "anonymousId" in value && isCachedString(value.anonymousId) ? value.anonymousId : undefined,
    id: isCachedString(id) ? id : isCachedFiniteNumber(id) ? String(id) : undefined,
    hash: "hash" in value && isCachedString(value.hash) ? value.hash : undefined,
  };
};

const createAttributes = (
  cachedAttributes: ICachedUserAttributes = {},
): IPutioAnalyticsUserAttributes => ({
  anonymousId: cachedAttributes.anonymousId ?? uuid(),
  id: cachedAttributes.id,
  hash: cachedAttributes.hash,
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

  const attributes = new BehaviorSubject(
    createAttributes(readCachedAttributes(cache.get(CACHE_KEY))),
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
