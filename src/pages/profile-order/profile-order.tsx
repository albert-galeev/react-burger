import { OrderList } from '@components/order-list/order-list';
import { useAppSelector } from '@services/hooks';
import { selectHistory } from '@services/order-feed/order-feed-slice';

import styles from './profile-order.module.css';

export const ProfileOrderPage = (): React.JSX.Element => {
  const { orders, ready, error } = useAppSelector(selectHistory);

  return (
    <section className={styles.history} aria-label="История заказов">
      <OrderList orders={orders} ready={ready} error={error} personal />
    </section>
  );
};
