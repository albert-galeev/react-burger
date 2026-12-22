import { FormattedDate, Preloader } from '@krgaa/react-developer-burger-ui-components';

import {
  IngredientImage,
  OrderPrice,
  OrderStatus,
} from '@components/order-summary/order-summary';
import { useOrder } from '@hooks/use-order';
import { countIngredients, formatOrderNumber } from '@utils/orders';

import styles from './order-info.module.css';

export function OrderInfo({ modal = false }: { modal?: boolean }): React.JSX.Element {
  const { order, error } = useOrder();

  if (error)
    return (
      <p className="text text_type_main-medium" role="alert">
        {error}
      </p>
    );
  if (!order) return <Preloader />;

  return (
    <article className={styles.info}>
      <p
        className={`${modal ? styles.modalNumber : styles.number} text text_type_digits-default`}
      >
        #{formatOrderNumber(order.number)}
      </p>
      <h1 className="text text_type_main-medium mt-10">{order.name}</h1>
      <OrderStatus status={order.status} />
      <h2 className="text text_type_main-medium mb-6">Состав:</h2>
      <ul className={`${styles.ingredients} custom-scroll pr-6`}>
        {countIngredients(order.ingredients).map(({ ingredient, count }) => (
          <li key={ingredient._id} className={styles.item}>
            <IngredientImage ingredient={ingredient} />
            <span className="text text_type_main-default">{ingredient.name}</span>
            <OrderPrice count={count} price={ingredient.price} />
          </li>
        ))}
      </ul>
      <footer className={`${styles.footer} mt-10`}>
        <FormattedDate
          date={new Date(order.createdAt)}
          className="text text_type_main-default text_color_inactive"
        />
        <OrderPrice price={order.price} />
      </footer>
    </article>
  );
}
