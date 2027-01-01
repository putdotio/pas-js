import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import Cookies from "js-cookie";
import createCache from "./cache";

const mockCookies = vi.hoisted(() => ({
  get: vi.fn<(name: string) => string | undefined>(),
  remove: vi.fn(),
  set: vi.fn(),
}));

vi.mock("js-cookie", () => ({
  default: mockCookies,
}));

describe("cache utility", () => {
  const options = { domain: ".put.io", expires: 365 };
  const cache = createCache(options);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls Cookies.set for saving data to cookies", () => {
    cache.set("key", { foo: "bar" });
    expect(Cookies.set).toHaveBeenCalledWith("key", JSON.stringify({ foo: "bar" }), {
      ...options,
      sameSite: "lax",
    });
  });

  it("reads and parses cookie data", () => {
    mockCookies.get.mockReturnValue(JSON.stringify({ foo: "bar" }));
    expect(cache.get("key")).toEqual({ foo: "bar" });
    expect(Cookies.get).toHaveBeenCalledWith("key");
  });

  it("returns undefined when cookie data is absent or invalid", () => {
    mockCookies.get.mockReturnValue(undefined);
    expect(cache.get("key")).toBeUndefined();

    mockCookies.get.mockReturnValue("not json");
    expect(cache.get("key")).toBeUndefined();
  });

  it("returns undefined when cookie data is a primitive or null", () => {
    for (const value of ["null", "7", '"text"', "true"]) {
      mockCookies.get.mockReturnValue(value);
      expect(cache.get("key")).toBeUndefined();
    }
  });

  it("reads and parses cookie arrays", () => {
    mockCookies.get.mockReturnValue(JSON.stringify(["a", "b"]));
    expect(cache.get("key")).toEqual(["a", "b"]);
  });

  it("calls Cookies.remove to remove data from cookies", () => {
    cache.clear("key");
    expect(Cookies.remove).toHaveBeenCalledWith("key", { domain: options.domain });
  });
});
