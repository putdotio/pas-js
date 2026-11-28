import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import Cookies from "js-cookie";
import type { PutioAnalyticsAPI } from "./api";
import type { PutioAnalyticsCache } from "./cache";
import { createClientFactory, createClientFactoryWithDependencies } from "./client";
import type { PutioAnalyticsClient } from "./client";
import createUser from "./user";

const anonymousId = "fcdfa284-6ce1-47b4-b2d4-1d5186fc6f14";

vi.mock("uuid", () => ({ v4: vi.fn(() => anonymousId) }));

const mockCacheGet = vi.fn();
const mockCacheSet = vi.fn();
const mockCacheClear = vi.fn();

type CachedValue = Parameters<PutioAnalyticsCache["set"]>[1];

const mockCacheFactory = () => {
  const cache = new Map<string, CachedValue>();

  return {
    clear: mockCacheClear.mockImplementation((key: string) => cache.delete(key)),
    get: mockCacheGet.mockImplementation((key: string) => cache.get(key)),
    set: mockCacheSet.mockImplementation((key: string, value: CachedValue) => {
      cache.set(key, value);

      return value;
    }),
  };
};

const mockAPI: PutioAnalyticsAPI = {
  dispose: vi.fn(),
  post: vi.fn(),
};

const mockAPIFactory = vi.fn(() => mockAPI);

describe("Client", () => {
  const createClient = createClientFactoryWithDependencies(
    mockCacheFactory,
    createUser,
    mockAPIFactory,
  );

  let client: PutioAnalyticsClient;

  beforeEach(() => {
    window.history.replaceState(
      {},
      "",
      "/files?utm_source=UTM_SOURCE&utm_medium=UTM_MEDIUM&utm_campaign=UTM_CAMPAIGN",
    );

    client = createClient({
      apiURL: "https://dev.put.io:8000/api",
      cache: {
        domain: ".put.io",
        expires: 365,
      },
    });
  });

  afterEach(() => {
    Cookies.remove("pas_js_retry_queue", { domain: ".put.io" });
    vi.clearAllMocks();
    window.history.replaceState({}, "", "/");
  });

  it("initializes with default params", () => {
    expect(createClientFactory()()).toBeTruthy();
    expect(createClient()).toBeTruthy();
  });

  it.each(
    [
      {},
      null,
      7,
      "stale",
      [null, {}, { id: 1, path: "/events", body: {} }, { id: "bad", path: "/events", body: null }],
    ].map((value) => [value]),
  )("recovers from malformed retry-cookie state: %j", (value) => {
    Cookies.set("pas_js_retry_queue", JSON.stringify(value), { domain: ".put.io" });
    expect(() => createClientFactory()()).not.toThrow();
    expect(JSON.parse(Cookies.get("pas_js_retry_queue") ?? "null")).toEqual([]);
    Cookies.remove("pas_js_retry_queue", { domain: ".put.io" });
  });

  it("initializes with given params", () => {
    expect(mockAPIFactory).toHaveBeenCalledWith(
      "https://dev.put.io:8000/api",
      expect.objectContaining({
        clear: expect.any(Function),
        get: expect.any(Function),
        set: expect.any(Function),
      }),
    );

    expect(mockCacheGet).toHaveBeenCalledWith("pas_js_user");
    expect(mockCacheSet).toHaveBeenCalledWith(
      "pas_js_user",
      expect.objectContaining({ anonymousId }),
    );
  });

  it("calls api.post with correct params for alias", () => {
    client.alias({ id: 7, hash: "user_hash" });
    expect(mockAPI.post).toHaveBeenCalledWith("/alias", {
      previous_id: anonymousId,
      user_hash: "user_hash",
      user_id: "7",
    });
  });

  it("calls api.post with correct params for identify", () => {
    client.identify({ id: 7, hash: "user_hash", properties: { foo: "bar" } });

    expect(mockAPI.post).toHaveBeenCalledWith("/users", {
      users: [
        {
          hash: "user_hash",
          id: "7",
          properties: { foo: "bar" },
        },
      ],
    });
  });

  it("calls api.post with correct params for track", () => {
    client.track("event_name");
    expect(mockAPI.post).toHaveBeenCalledWith("/events", {
      events: [
        {
          name: "event_name",
          properties: {},
          user_hash: undefined,
          user_id: anonymousId,
        },
      ],
    });
  });

  it("calls track with correct params for pageView", () => {
    client.alias({ id: 7, hash: "user_hash" });
    client.pageView();

    expect(mockAPI.post).toHaveBeenNthCalledWith(2, "/events", {
      events: [
        {
          name: "page_viewed",
          properties: {
            domain: "https://app.put.io",
            path: "/files",
            referrer: "",
            utm_campaign: "UTM_CAMPAIGN",
            utm_medium: "UTM_MEDIUM",
            utm_source: "UTM_SOURCE",
          },
          user_hash: "user_hash",
          user_id: "7",
        },
      ],
    });
  });

  it("sends the given path instead of the page's for pageView", () => {
    client.pageView({ path: "/files/user/FILTERED" });

    expect(mockAPI.post).toHaveBeenCalledWith("/events", {
      events: [
        expect.objectContaining({
          properties: expect.objectContaining({ path: "/files/user/FILTERED" }),
        }),
      ],
    });
  });

  it.each([
    ["https://www.google.com/search?q=secret+movie#top", "https://www.google.com"],
    ["https://torrents.example/search/secret-movie/1/", "https://torrents.example"],
    ["https://app.put.io/search?phrase=secret%20movie", "https://app.put.io"],
    ["https://app.put.io/files?search=secret+movie", "https://app.put.io"],
    [
      "android-app://com.google.android.googlequicksearchbox/https/www.google.com",
      "android-app://com.google.android.googlequicksearchbox",
    ],
    ["", ""],
  ])("sends only the referrer origin for pageView: %s", (referrer, expected) => {
    vi.spyOn(document, "referrer", "get").mockReturnValueOnce(referrer);
    client.pageView();

    expect(mockAPI.post).toHaveBeenCalledWith("/events", {
      events: [
        expect.objectContaining({
          properties: expect.objectContaining({ referrer: expected }),
        }),
      ],
    });
    expect(JSON.stringify(vi.mocked(mockAPI.post).mock.calls)).not.toContain("secret");
  });

  it("clears cached user state", () => {
    client.alias({ id: 7, hash: "user_hash" });
    client.clear();
    expect(mockCacheSet).toHaveBeenCalledWith("pas_js_user", {
      anonymousId,
      hash: undefined,
      id: undefined,
    });
  });
});
