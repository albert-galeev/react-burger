import { feedSlice, historySlice } from '@services/order-feed/order-feed-slice';
import { createSocketMiddleware } from '@services/socket-middleware';
import { ORDERS_WS_URL } from '@utils/constants';
import { parseOrderFeed } from '@utils/orders';
import { getAccessToken, refreshToken } from '@utils/tokens';

export const feedMiddleware = createSocketMiddleware({
  actions: feedSlice.actions,
  url: () => `${ORDERS_WS_URL}/all`,
  parse: parseOrderFeed,
});

export const historyMiddleware = createSocketMiddleware({
  actions: historySlice.actions,
  url: () => {
    const token = getAccessToken().replace(/^Bearer\s+/i, '');
    return `${ORDERS_WS_URL}?token=${encodeURIComponent(token)}`;
  },
  parse: parseOrderFeed,
  refresh: refreshToken,
});
