import Cookies from "js-cookie";

export interface IPutioAnalyticsCacheOptions {
  domain: string;
  expires: number;
}

const isJsonContainer = (value: unknown): value is object =>
  Array.isArray(value) || Object.prototype.toString.call(value) === "[object Object]";

const parseCookieValue = (value: string | undefined): object | undefined => {
  if (!value) {
    return undefined;
  }

  try {
    const parsed: unknown = JSON.parse(value);

    return isJsonContainer(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
};

const createCache = <T extends object>(options: IPutioAnalyticsCacheOptions) => ({
  set: (key: string, value: T) => {
    Cookies.set(key, JSON.stringify(value), {
      expires: options.expires,
      domain: options.domain,
      sameSite: "lax",
    });

    return value;
  },

  get: (key: string): object | undefined => parseCookieValue(Cookies.get(key)),

  clear: (key: string) => Cookies.remove(key, { domain: options.domain }),
});

export type PutioAnalyticsCache = ReturnType<typeof createCache>;

export default createCache;
