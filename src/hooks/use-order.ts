import { useEffect, useState } from 'react';
import { useMatch, useParams } from 'react-router-dom';

import { useAppSelector } from '@services/hooks';
import { selectIngredientsError } from '@services/ingredients/ingredients-slice';
import {
  selectCatalog,
  selectFeed,
  selectHistory,
} from '@services/order-feed/order-feed-slice';
import { api } from '@utils/api';
import { ROUTES } from '@utils/constants';
import { getOrderInfo, matchesOrder } from '@utils/orders';

import type { TOrderInfo } from '@utils/types';

type TOrderResult = { order: TOrderInfo | null; error: string | null };

export function useOrder(): TOrderResult {
  const { id = '' } = useParams<'id'>();
  const valid = /^[\w-]+$/.test(id);
  const personal = useMatch(ROUTES.PROFILE_ORDER);
  const { orders, ready, error } = useAppSelector(personal ? selectHistory : selectFeed);
  const catalog = useAppSelector(selectCatalog);
  const ingredientsError = useAppSelector(selectIngredientsError);
  const current = orders.find((order) => matchesOrder(order, id));
  const [fallback, setFallback] = useState<TOrderResult | null>(null);

  const shouldFetch = valid && !current && catalog.size > 0 && (ready || !!error);
  useEffect(() => {
    setFallback(null);
    if (!shouldFetch) return;
    const controller = new AbortController();
    const { signal } = controller;
    api
      .getOrder(id, signal)
      .then((data) => {
        if (signal.aborted) return;
        const order = getOrderInfo(data, catalog);
        setFallback({ order, error: order ? null : 'Состав заказа недоступен' });
      })
      .catch(() => {
        if (!signal.aborted)
          setFallback({ order: null, error: 'Не удалось загрузить заказ' });
      });
    return (): void => controller.abort();
  }, [id, shouldFetch, catalog]);

  if (!valid) return { order: null, error: 'Некорректный идентификатор заказа' };
  if (current) return { order: current, error: null };
  return fallback ?? { order: null, error: ingredientsError };
}
