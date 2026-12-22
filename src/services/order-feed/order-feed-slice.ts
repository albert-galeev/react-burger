import { createSelector, createSlice } from '@reduxjs/toolkit';

import { selectIngredients } from '@services/ingredients/ingredients-slice';
import { getOrderInfo } from '@utils/orders';

import type { PayloadAction } from '@reduxjs/toolkit';
import type { TOrderFeed, TOrderInfo } from '@utils/types';

type TFeedState = {
  data: TOrderFeed | null;
  error: string | null;
};

const initialState: TFeedState = { data: null, error: null };

const feedOptions = {
  initialState,
  reducers: {
    connect: (): TFeedState => initialState,
    disconnect: (): TFeedState => initialState,
    received: (state: TFeedState, action: PayloadAction<TOrderFeed>): void => {
      state.data = action.payload;
      state.error = null;
    },
    failed: (state: TFeedState, action: PayloadAction<string>): void => {
      state.error = action.payload;
    },
  },
  selectors: {
    selectFeed: (state: TFeedState): TFeedState => state,
  },
};

export const feedSlice = createSlice({ name: 'feed', ...feedOptions });
export const historySlice = createSlice({ name: 'orderHistory', ...feedOptions });

export const selectCatalog = createSelector(
  [selectIngredients],
  (ingredients) => new Map(ingredients.map((ingredient) => [ingredient._id, ingredient]))
);

type TFeedInfo = Omit<TOrderFeed, 'orders'> & {
  orders: TOrderInfo[];
  ready: boolean;
  error: string | null;
};

function selectFeedInfo(
  { data, error }: TFeedState,
  catalog: ReturnType<typeof selectCatalog>
): TFeedInfo {
  const orders =
    data?.orders
      .map((order) => getOrderInfo(order, catalog))
      .filter((order) => order !== null) ?? [];
  return {
    orders,
    total: data?.total ?? 0,
    totalToday: data?.totalToday ?? 0,
    error,
    ready: !!data,
  };
}

export const selectFeed = createSelector(
  [feedSlice.selectors.selectFeed, selectCatalog],
  selectFeedInfo
);
export const selectHistory = createSelector(
  [historySlice.selectors.selectFeed, selectCatalog],
  selectFeedInfo
);
