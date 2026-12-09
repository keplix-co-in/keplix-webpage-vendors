// Backend answers every vendor action with 403 SUBSCRIPTION_EXPIRED once the
// subscription has lapsed (expired vendors are fully blocked). Mapped once here
// so every screen shows the same message pointing at /subscription, instead of
// a bare "forbidden". Kept separate from api.js so node:test can import it.
export const SUBSCRIPTION_EXPIRED = 'SUBSCRIPTION_EXPIRED';
export const SUBSCRIPTION_EXPIRED_MESSAGE =
  'Your subscription has expired, so this action is blocked. Renew from the Subscription page to continue.';
export const isSubscriptionExpired = (status, body) =>
  status === 403 && body?.code === SUBSCRIPTION_EXPIRED;
