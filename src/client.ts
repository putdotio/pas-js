import queryString from "query-string";
import createAPI from "./api";
import createCache from "./cache";
import createUser from "./user";

const defaultConfig = {
  apiURL: "https://pas.put.io/api",
  cache: {
    domain: ".put.io",
    expires: 365,
  },
};

export type Config = typeof defaultConfig;

// A referrer's path, query, and fragment can carry search terms, so PAS only
// gets where the visit came from, never which page. `URL#origin` is "null" for
// app referrers such as android-app://, so build it from protocol and host.
const referrerOrigin = (referrer: string) => {
  try {
    const { host, protocol } = new URL(referrer);

    return `${protocol}//${host}`;
  } catch {
    return "";
  }
};

export const createClientFactoryWithDependencies =
  (
    cacheFactory: typeof createCache,
    userFactory: typeof createUser,
    apiFactory: typeof createAPI,
  ) =>
  (config = defaultConfig) => {
    const cache = cacheFactory(config.cache);
    const user = userFactory(cache);
    const api = apiFactory(config.apiURL, cache);

    const alias = (params: { id: string | number; hash: string }) => {
      const attributes = user.alias(params);
      api.post("/alias", {
        previous_id: attributes.anonymousId,
        user_id: attributes.id,
        user_hash: attributes.hash,
      });
    };

    const identify = (params: {
      id: string | number;
      hash: string;
      properties: Record<string, unknown>;
    }) => {
      const attributes = user.identify(params);
      api.post("/users", {
        users: [
          {
            id: attributes.id,
            hash: attributes.hash,
            properties: attributes.properties,
          },
        ],
      });
    };

    const track = (name: string, properties: Record<string, unknown> = {}) => {
      const attributes = user.attributes.getValue();
      api.post("/events", {
        events: [
          {
            user_id: attributes.id || attributes.anonymousId,
            user_hash: attributes.hash,
            name,
            properties,
          },
        ],
      });
    };

    const pageView = ({ path = window.location.pathname }: { path?: string } = {}) => {
      const { search, origin } = window.location;
      const { utm_source, utm_medium, utm_campaign } = queryString.parse(search);

      return track("page_viewed", {
        domain: origin,
        path,
        referrer: referrerOrigin(document.referrer),
        utm_source,
        utm_medium,
        utm_campaign,
      });
    };

    const clear = () => user.clear();

    const dispose = () => {
      api.dispose();
      // A completed subject ignores `next`, so later calls write no user cookie.
      user.attributes.complete();
    };

    return {
      alias,
      identify,
      track,
      pageView,
      clear,
      dispose,
    };
  };

export const createClientFactory = () =>
  createClientFactoryWithDependencies(createCache, createUser, createAPI);

export type PutioAnalyticsClient = ReturnType<ReturnType<typeof createClientFactory>>;
