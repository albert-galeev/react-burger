import { FormattedDate, Preloader } from '@krgaa/react-developer-burger-ui-components';
import { Link, useLocation } from 'react-router-dom';

import {
  IngredientImage,
  OrderPrice,
  OrderStatus,
} from '@components/order-summary/order-summary';
import { useAppSelector } from '@services/hooks';
import {
  selectIngredientsError,
  selectIngredientsLoading,
} from '@services/ingredients/ingredients-slice';
import { ROUTES } from '@utils/constants';
import { formatOrderNumber } from '@utils/orders';

import type { TOrderInfo } from '@utils/types';

import styles from './order-list.module.css';

const previewLimit = 6;

type TOrderListProps = {
  orders: TOrderInfo[];
  personal?: boolean;
  ready: boolean;
  error: string | null;
};

function OrderCard({
  order,
  personal,
}: {
  order: TOrderInfo;
  personal: boolean;
}): React.JSX.Element {
  const location = useLocation();
  const path = personal ? ROUTES.PROFILE_ORDERS : ROUTES.FEED;
  const { number, name, status, createdAt, ingredients, price } = order;

  return (
    <li>
      <Link
        className={`${styles.card} p-6`}
        to={`${path}/${order._id}`}
        state={{ backgroundLocation: location }}
      >
        <div className={styles.row}>
          <span className="text text_type_digits-default">
            #{formatOrderNumber(number)}
          </span>
          <FormattedDate
            date={new Date(createdAt)}
            className="text text_type_main-default text_color_inactive"
          />
        </div>
        <div>
          <h2 className="text text_type_main-medium">{name}</h2>
          {personal && <OrderStatus status={status} />}
        </div>
        <div className={styles.row}>
          <div className={styles.preview}>
            {ingredients
              .slice(0, previewLimit)
              .reverse()
              .map((ingredient, index) => (
                <IngredientImage
                  key={index}
                  ingredient={ingredient}
                  more={index === 0 ? ingredients.length - previewLimit : 0}
                />
              ))}
          </div>
          <OrderPrice price={price} />
        </div>
      </Link>
    </li>
  );
}

export function OrderList({
  orders,
  personal = false,
  ready,
  error,
}: TOrderListProps): React.JSX.Element {
  const loading = useAppSelector(selectIngredientsLoading);
  const ingredientsError = useAppSelector(selectIngredientsError);
  const message = ingredientsError ?? error;
  return (
    <>
      {message && (
        <p role="status" className="text text_type_main-default mb-4">
          {message}
        </p>
      )}
      {!message && (!ready || loading) && <Preloader />}
      {!message && ready && !loading && !orders.length && (
        <p className="text text_type_main-default text_color_inactive">
          Заказов пока нет
        </p>
      )}
      {orders.length > 0 && (
        <ul className={`${styles.list} custom-scroll pr-2`}>
          {orders.map((order) => (
            <OrderCard key={order.number} order={order} personal={personal} />
          ))}
        </ul>
      )}
    </>
  );
}
