import { OrderInfo } from '@components/order-info/order-info';

import styles from './order.module.css';

export function OrderPage(): React.JSX.Element {
  return (
    <main className={styles.page}>
      <OrderInfo />
    </main>
  );
}
