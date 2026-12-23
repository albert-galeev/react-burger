import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';

import { useAppDispatch } from '@services/hooks';
import { feedSlice, historySlice } from '@services/order-feed/order-feed-slice';

type TOrderStreamProps = { personal?: boolean };

export function OrderStream({ personal = false }: TOrderStreamProps): React.JSX.Element {
  const dispatch = useAppDispatch();
  const { connect, disconnect } = personal ? historySlice.actions : feedSlice.actions;

  useEffect(() => {
    dispatch(connect());
    return (): void => {
      dispatch(disconnect());
    };
  }, [connect, disconnect, dispatch]);

  return <Outlet />;
}
