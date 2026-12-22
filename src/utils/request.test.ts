import { expect, it } from 'vitest';

import { checkResponse } from '@utils/request';

it('отклоняет ответ с success: false даже при статусе 200', async () => {
  const response = Response.json({ success: false, message: 'Заказ не найден' });
  await expect(checkResponse(response)).rejects.toMatchObject({
    statusCode: 200,
    message: 'Заказ не найден',
  });
});

it('сохраняет HTTP-статус, если сервер ответил без JSON', async () => {
  const response = new Response('Internal Server Error', { status: 500 });
  await expect(checkResponse(response)).rejects.toMatchObject({ statusCode: 500 });
});
