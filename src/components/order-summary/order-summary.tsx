import { CurrencyIcon } from '@krgaa/react-developer-burger-ui-components';

import { orderStatuses } from '@utils/orders';

import type { TIngredient, TOrderStatus } from '@utils/types';

import styles from './order-summary.module.css';

type TIngredientImageProps = {
  ingredient: TIngredient;
  more?: number;
};

export function IngredientImage({
  ingredient,
  more = 0,
}: TIngredientImageProps): React.JSX.Element {
  return (
    <span className={styles.image}>
      <img src={ingredient.image_mobile} alt={ingredient.name} />
      {more > 0 && (
        <span className={`${styles.more} text text_type_main-default`}>+{more}</span>
      )}
    </span>
  );
}

export function OrderStatus({ status }: { status: TOrderStatus }): React.JSX.Element {
  return (
    <p
      className={`text text_type_main-default ${status === 'done' ? 'text_color_success' : ''}`}
    >
      {orderStatuses[status]}
    </p>
  );
}

export function OrderPrice({
  price,
  count,
}: {
  price: number;
  count?: number;
}): React.JSX.Element {
  return (
    <span className={`${styles.price} text text_type_digits-default`}>
      {count !== undefined && `${count} x `}
      {price}
      <CurrencyIcon type="primary" />
    </span>
  );
}
