import type {
  TIngredient,
  TOrder,
  TOrderFeed,
  TOrderInfo,
  TOrderStatus,
} from '@utils/types';

export const orderStatuses: Record<TOrderStatus, string> = {
  created: 'Создан',
  pending: 'Готовится',
  done: 'Выполнен',
};

export function formatOrderNumber(number: number): string {
  return String(number).padStart(6, '0');
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function isDate(value: unknown): value is string {
  return typeof value === 'string' && Number.isFinite(Date.parse(value));
}

export function isOrder(value: unknown): value is TOrder {
  if (!value || typeof value !== 'object') return false;
  const order = value as Partial<TOrder>;
  return (
    typeof order._id === 'string' &&
    /^[\w-]+$/.test(order._id) &&
    isCount(order.number) &&
    (order.name === undefined ||
      (typeof order.name === 'string' && order.name.trim() !== '')) &&
    (order.status === 'created' ||
      order.status === 'pending' ||
      order.status === 'done') &&
    isDate(order.createdAt) &&
    isDate(order.updatedAt) &&
    Array.isArray(order.ingredients) &&
    order.ingredients.length > 0 &&
    order.ingredients.every((id) => typeof id === 'string' && id.trim() !== '')
  );
}

export function matchesOrder(
  order: Pick<TOrder, '_id' | 'number'>,
  id: string
): boolean {
  return order._id === id || String(order.number) === id;
}

export function parseOrderFeed(value: unknown): TOrderFeed {
  if (
    !value ||
    typeof value !== 'object' ||
    !('success' in value) ||
    value.success !== true ||
    !('orders' in value) ||
    !Array.isArray(value.orders) ||
    !('total' in value) ||
    !isCount(value.total) ||
    !('totalToday' in value) ||
    !isCount(value.totalToday)
  ) {
    throw new Error('Некорректные данные ленты');
  }

  const orders = value.orders
    .filter(isOrder)
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  const numbers = new Set<number>();
  return {
    orders: orders.filter(({ number }) => {
      if (numbers.has(number)) return false;
      numbers.add(number);
      return true;
    }),
    total: value.total,
    totalToday: value.totalToday,
  };
}

export function getOrderInfo(
  order: TOrder,
  catalog: ReadonlyMap<string, TIngredient>
): TOrderInfo | null {
  const ingredients: TIngredient[] = [];
  let price = 0;
  for (const id of order.ingredients) {
    const ingredient = catalog.get(id);
    if (!ingredient) return null;
    ingredients.push(ingredient);
    price += ingredient.price;
  }
  return {
    ...order,
    name: order.name?.trim() ?? 'Бургер',
    ingredients,
    price,
  };
}

type TIngredientCount = { ingredient: TIngredient; count: number };

export function countIngredients(ingredients: TIngredient[]): TIngredientCount[] {
  const counts = new Map<string, TIngredientCount>();
  for (const ingredient of ingredients) {
    const entry = counts.get(ingredient._id);
    if (entry) entry.count++;
    else counts.set(ingredient._id, { ingredient, count: 1 });
  }
  return [...counts.values()];
}
