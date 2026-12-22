import { combineSlices, configureStore } from '@reduxjs/toolkit';

import { constructorSlice } from '@services/burger-constructor/constructor-slice';
import { ingredientDetailsSlice } from '@services/ingredient-details/ingredient-details-slice';
import { ingredientsSlice } from '@services/ingredients/ingredients-slice';
import {
  feedMiddleware,
  historyMiddleware,
} from '@services/order-feed/order-feed-middleware';
import { feedSlice, historySlice } from '@services/order-feed/order-feed-slice';
import { orderSlice } from '@services/order/order-slice';
import { userSlice } from '@services/user/user-slice';

export const rootReducer = combineSlices(
  constructorSlice,
  ingredientDetailsSlice,
  ingredientsSlice,
  orderSlice,
  feedSlice,
  historySlice,
  userSlice
);

export const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(feedMiddleware, historyMiddleware),
  devTools: import.meta.env.DEV,
});

export type TRootState = ReturnType<typeof rootReducer>;

export type TAppDispatch = typeof store.dispatch;
