import { configureStore } from '@reduxjs/toolkit';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  feedMiddleware,
  historyMiddleware,
} from '@services/order-feed/order-feed-middleware';
import { rootReducer } from '@services/store';
import { api } from '@utils/api';
import { API_BASE_URL, ORDERS_WS_URL } from '@utils/constants';
import { ingredients } from '@utils/ingredients';
import { saveTokens } from '@utils/tokens';

import type { TOrder } from '@utils/types';

document.body.innerHTML = '<div id="react-modals"></div>';
const { App } = await import('./app');

const [bun, filling] = ingredients;
const order: TOrder = {
  _id: 'abc123',
  number: 42,
  name: 'Тестовый бургер',
  ingredients: [bun._id, filling._id, bun._id],
  createdAt: '2026-01-01T10:00:00Z',
  updatedAt: '2026-01-01T10:01:00Z',
  status: 'pending',
};

const sockets: TestSocket[] = [];

class TestSocket {
  url: string;
  onclose?: () => void;
  onmessage?: (event: MessageEvent<string>) => void;
  close = vi.fn();

  constructor(url: string) {
    this.url = url;
    sockets.push(this);
  }

  sendMessage(message: unknown): void {
    act(() => {
      this.onmessage?.(new MessageEvent('message', { data: JSON.stringify(message) }));
    });
  }

  sendOrders(...orders: unknown[]): void {
    this.sendMessage({ success: true, orders, total: 123, totalToday: 12 });
  }
}

function showPage(path: string, backgroundPath?: string): void {
  const store = configureStore({
    reducer: rootReducer,
    middleware: (defaults) => defaults().concat(feedMiddleware, historyMiddleware),
  });
  const entries = backgroundPath
    ? [
        backgroundPath,
        { pathname: path, state: { backgroundLocation: { pathname: backgroundPath } } },
      ]
    : [path];
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={entries}>
        <App />
      </MemoryRouter>
    </Provider>
  );
}

async function waitForSocket(index = 0): Promise<TestSocket> {
  await waitFor(() => expect(sockets[index]).toBeDefined());
  return sockets[index];
}

const request = vi.fn<typeof fetch>();

beforeEach(() => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string): string | null => storage.get(key) ?? null,
    setItem: (key: string, value: string): void => {
      storage.set(key, value);
    },
  });
  vi.stubGlobal('WebSocket', TestSocket);
  vi.stubGlobal('fetch', request);
  vi.spyOn(api, 'getIngredients').mockResolvedValue(ingredients);
  vi.spyOn(api, 'getUser').mockResolvedValue({
    success: true,
    user: { name: 'Тест', email: 'test@example.org' },
  });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  sockets.length = 0;
  request.mockReset();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Лента заказов', () => {
  it('пропускает некорректные заказы, считает повторы и обновляет открытый заказ', async () => {
    showPage('/feed');
    const socket = await waitForSocket();
    expect(socket.url).toBe(`${ORDERS_WS_URL}/all`);
    socket.sendOrders(
      null,
      { ...order, number: 10, ingredients: [null] },
      { ...order, number: 11, ingredients: ['missing'] },
      order
    );
    const list = screen.getByRole('region', { name: 'Последние заказы' });
    const card = await within(list).findByRole('link');
    expect(card).toHaveAttribute('href', '/feed/abc123');
    expect(card).toHaveTextContent(String(bun.price * 2 + filling.price));
    fireEvent.click(card);
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(`2 x ${bun.price}`)).toBeVisible();
    socket.sendOrders({ ...order, status: 'done' });
    expect(within(dialog).getByText('Выполнен')).toBeVisible();
    expect(request).not.toHaveBeenCalled();
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    socket.sendOrders();
    expect(screen.getByText('Заказов пока нет')).toBeVisible();
    expect(sockets).toHaveLength(1);
    cleanup();
    expect(socket.close).toHaveBeenCalledOnce();
  });

  it('показывает не более 20 номеров для каждого статуса', async () => {
    showPage('/feed');
    const socket = await waitForSocket();
    socket.sendOrders(
      ...Array.from({ length: 50 }, (_, number) => ({
        ...order,
        number,
        _id: String(number),
        status: number < 25 ? 'done' : 'pending',
      }))
    );
    const columns = within(await screen.findByRole('complementary')).getAllByRole(
      'list'
    );
    expect(columns).toHaveLength(2);
    for (const column of columns) expect(column.children).toHaveLength(20);
  });

  it('при прямом переходе запрашивает заказ только после получения ленты без него', async () => {
    request.mockResolvedValueOnce(Response.json({ success: true, order }));
    showPage('/feed/abc123');
    const socket = await waitForSocket();
    expect(request).not.toHaveBeenCalled();
    socket.sendOrders();
    expect(await screen.findByText('Состав:')).toBeVisible();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(request).toHaveBeenCalledExactlyOnceWith(
      `${API_BASE_URL}/orders/abc123`,
      expect.objectContaining({ method: 'GET' })
    );
  });

  it.each(['/feed', '/profile/orders/'])(
    'восстанавливает модальное окно поверх %s из состояния маршрута',
    async (path) => {
      if (path === '/profile/orders/') {
        saveTokens({
          success: true,
          accessToken: 'Bearer test',
          refreshToken: 'refresh',
        });
      }
      showPage(`${path.replace(/\/$/, '')}/abc123`, path);
      const socket = await waitForSocket();
      socket.sendOrders(order);
      const dialog = await screen.findByRole('dialog');
      expect(dialog).toHaveTextContent('Тестовый бургер');
      fireEvent.click(within(dialog).getByRole('button'));
      await waitFor(() => expect(dialog).not.toBeInTheDocument());
      expect(screen.getByRole('link', { name: /Тестовый бургер/ })).toBeVisible();
      expect(socket.close).not.toHaveBeenCalled();
      expect(request).not.toHaveBeenCalled();
    }
  );

  it('закрывает публичный сокет при переходе в личную историю', async () => {
    saveTokens({ success: true, accessToken: 'Bearer test', refreshToken: 'refresh' });
    showPage('/feed');
    const feed = await waitForSocket();
    feed.sendOrders(order);
    const account = screen.getByRole('link', { name: 'Личный кабинет, Тест' });
    expect(account).toHaveTextContent('Тест');
    fireEvent.click(account);
    const historyLink = await screen.findByRole('link', { name: 'История заказов' });
    expect(feed.close).toHaveBeenCalledOnce();
    fireEvent.click(historyLink);
    const history = await waitForSocket(1);
    history.sendOrders();
    feed.sendOrders(order);
    expect(screen.queryByText('Тестовый бургер')).toBeNull();
    expect(screen.getByText('Заказов пока нет')).toBeVisible();
    fireEvent.click(screen.getByRole('link', { name: 'Профиль' }));
    await waitFor(() => expect(history.close).toHaveBeenCalledOnce());
  });

  it.each(['/profile/orders', '/profile/orders/abc123'])(
    'защищает %s от гостя',
    async (path) => {
      showPage(path);
      expect(await screen.findByText('Вход')).toBeVisible();
      expect(sockets).toHaveLength(0);
    }
  );

  it('показывает личный заказ на отдельной странице без повторного GET', async () => {
    saveTokens({ success: true, accessToken: 'Bearer test', refreshToken: 'refresh' });
    showPage('/profile/orders/abc123');
    const socket = await waitForSocket();
    socket.sendOrders({ ...order, status: 'created' });
    expect(await screen.findByText('Создан')).toBeVisible();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(request).not.toHaveBeenCalled();
  });

  it('восстанавливает соединение и отменяет повторное подключение после ухода', async () => {
    showPage('/feed');
    const socket = await waitForSocket();
    vi.useFakeTimers();
    act(() => {
      socket.onclose?.();
      vi.advanceTimersByTime(3000);
    });
    expect(sockets).toHaveLength(2);
    sockets[1].sendOrders(order);
    expect(screen.getByText('Тестовый бургер')).toBeVisible();
    act(() => sockets[1].onclose?.());
    cleanup();
    vi.advanceTimersByTime(3000);
    expect(sockets).toHaveLength(2);
  });

  it('обновляет токен и открывает заказ из личной истории', async () => {
    saveTokens({ success: true, accessToken: 'Bearer old', refreshToken: 'refresh' });
    request.mockResolvedValueOnce(
      Response.json({ success: true, accessToken: 'Bearer new', refreshToken: 'next' })
    );
    showPage('/profile/orders');
    const first = await waitForSocket();
    expect(first.url).toBe(`${ORDERS_WS_URL}?token=old`);
    first.sendMessage({ success: false, message: 'Invalid or missing token' });
    const next = await waitForSocket(1);
    expect(first.close).toHaveBeenCalledOnce();
    expect(next.url).toBe(`${ORDERS_WS_URL}?token=new`);
    next.sendOrders(order);
    const card = await screen.findByRole('link', { name: /Готовится/ });
    expect(card).toHaveAttribute('href', '/profile/orders/abc123');
    fireEvent.click(card);
    expect(await screen.findByRole('dialog')).toHaveTextContent('Готовится');
    expect(request).toHaveBeenCalledTimes(1);
  });
});
