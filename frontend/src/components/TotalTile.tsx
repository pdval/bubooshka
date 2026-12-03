import { Loader, Paper, Text } from '@mantine/core';
import { useEffect, useState } from 'react';

import { fetchExpenseTotal } from '../api/expenses';

const moneyFormat = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB' });

type State =
  | { status: 'loading' }
  | { status: 'ok'; total: number }
  | { status: 'error'; message: string };

interface TotalTileProps {
  title: string;
  subtitle: string;
  dateFrom: string;
  dateTo: string;
}

/** Плитка с суммой расходов за период (данные: GET /expenses/total). */
export function TotalTile({ title, subtitle, dateFrom, dateTo }: TotalTileProps) {
  const [state, setState] = useState<State>({ status: 'loading' });

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: 'loading' });
    fetchExpenseTotal(dateFrom, dateTo, controller.signal)
      .then((total) => setState({ status: 'ok', total }))
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
        setState({ status: 'error', message: error instanceof Error ? error.message : 'Ошибка загрузки' });
      });
    return () => controller.abort();
  }, [dateFrom, dateTo]);

  return (
    <Paper withBorder radius="md" p="lg" h="100%">
      <Text fw={600}>{title}</Text>
      <Text size="sm" c="dimmed" mb="md">
        {subtitle}
      </Text>
      {state.status === 'loading' && <Loader size="sm" />}
      {state.status === 'ok' && (
        <Text fz={32} fw={700} c="blue">
          {moneyFormat.format(state.total)}
        </Text>
      )}
      {state.status === 'error' && (
        <Text c="red" size="sm">
          Не удалось загрузить: {state.message}
        </Text>
      )}
    </Paper>
  );
}
