import type {
  ActionCreatorWithoutPayload,
  ActionCreatorWithPayload,
  Middleware,
} from '@reduxjs/toolkit';

type TSocketOptions<T> = {
  actions: {
    connect: ActionCreatorWithoutPayload;
    disconnect: ActionCreatorWithoutPayload;
    received: ActionCreatorWithPayload<T>;
    failed: ActionCreatorWithPayload<string>;
  };
  url: () => string;
  parse: (message: unknown) => T;
  refresh?: (signal: AbortSignal) => Promise<unknown>;
};

export function createSocketMiddleware<T>({
  actions,
  url,
  parse,
  refresh,
}: TSocketOptions<T>): Middleware {
  return ({ dispatch }) => {
    let socket: WebSocket | null = null;
    let timer: ReturnType<typeof setTimeout>;
    let controller: AbortController | null = null;
    let refreshed = false;

    function close(): void {
      clearTimeout(timer);
      controller?.abort();
      controller = null;
      const previous = socket;
      socket = null;
      previous?.close();
    }

    function reconnect(): void {
      close();
      dispatch(actions.failed('Связь с сервером потеряна. Переподключаемся…'));
      timer = setTimeout(open, 3000);
    }

    async function renew(): Promise<void> {
      close();
      if (!refresh || refreshed) {
        dispatch(actions.failed('Сессия истекла. Войдите снова.'));
        return;
      }
      refreshed = true;
      controller = new AbortController();
      const { signal } = controller;
      try {
        await refresh(signal);
        if (!signal.aborted) open();
      } catch {
        if (!signal.aborted)
          dispatch(actions.failed('Не удалось обновить сессию. Войдите снова.'));
      }
    }

    function open(): void {
      try {
        socket = new WebSocket(url());
      } catch {
        reconnect();
        return;
      }
      const current = socket;
      // Если сервер молчит, даём странице заказа перейти к запросу по идентификатору.
      timer = setTimeout(reconnect, 10000);
      current.onclose = current.onerror = (): void => {
        if (current === socket) reconnect();
      };
      current.onmessage = (event: MessageEvent<string>): void => {
        if (current !== socket) return;
        clearTimeout(timer);
        try {
          const message: unknown = JSON.parse(event.data);
          if (
            refresh &&
            message &&
            typeof message === 'object' &&
            'message' in message &&
            message.message === 'Invalid or missing token'
          ) {
            void renew();
            return;
          }
          const data = parse(message);
          refreshed = false;
          dispatch(actions.received(data));
        } catch {
          dispatch(actions.failed('Не удалось прочитать данные заказов'));
        }
      };
    }

    return (next) => (action) => {
      if (actions.connect.match(action)) {
        close();
        refreshed = false;
        timer = setTimeout(open, 0);
      } else if (actions.disconnect.match(action)) {
        close();
      }
      return next(action);
    };
  };
}
