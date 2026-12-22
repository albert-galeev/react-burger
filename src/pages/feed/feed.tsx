import { OrderList } from '@components/order-list/order-list';
import { useAppSelector } from '@services/hooks';
import { selectFeed } from '@services/order-feed/order-feed-slice';
import { formatOrderNumber } from '@utils/orders';

import type { TOrderInfo } from '@utils/types';

import styles from './feed.module.css';

type TStatusColumnProps = { orders: TOrderInfo[]; done?: boolean };

function StatusColumn({ orders, done = false }: TStatusColumnProps): React.JSX.Element {
  const numbers = orders
    .filter(({ status }) => (status === 'done') === done)
    .slice(0, 20);
  return (
    <section>
      <h2 className="text text_type_main-medium mb-6">
        {done ? 'Готовы:' : 'В работе:'}
      </h2>
      <ul
        className={`${styles.numbers} text text_type_digits-default ${done ? 'text_color_success' : ''}`}
      >
        {numbers.map(({ number }) => (
          <li key={number}>{formatOrderNumber(number)}</li>
        ))}
      </ul>
    </section>
  );
}

export const FeedPage = (): React.JSX.Element => {
  const { orders, ready, error, total, totalToday } = useAppSelector(selectFeed);
  return (
    <main className={styles.page}>
      <h1 className="text text_type_main-large mt-10 mb-5">Лента заказов</h1>
      <div className={styles.columns}>
        <section className={styles.orders} aria-label="Последние заказы">
          <OrderList orders={orders} ready={ready} error={error} />
        </section>
        {ready && (
          <aside className={`${styles.stats} custom-scroll`}>
            <div className={styles.statuses}>
              <StatusColumn orders={orders} done />
              <StatusColumn orders={orders} />
            </div>
            <section>
              <h2 className="text text_type_main-medium">Выполнено за все время:</h2>
              <p className={`${styles.total} text text_type_digits-large`}>
                {total.toLocaleString('ru-RU')}
              </p>
            </section>
            <section>
              <h2 className="text text_type_main-medium">Выполнено за сегодня:</h2>
              <p className={`${styles.total} text text_type_digits-large`}>
                {totalToday.toLocaleString('ru-RU')}
              </p>
            </section>
          </aside>
        )}
      </div>
    </main>
  );
};
