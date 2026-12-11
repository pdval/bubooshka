import { BarChart } from '@mantine/charts';
import { Alert, Group, Loader, Text, Title } from '@mantine/core';
import { useEffect, useMemo, useState } from 'react';

import { type Category, fetchAllCategories } from '../api/categories';
import { type Expense, fetchExpenses } from '../api/expenses';
import { errorMessage } from '../api/http';
import { CategoryExpensesChart } from '../components/CategoryExpensesChart';
import { PeriodSwitch } from '../components/PeriodSwitch';
import { type Period, type PeriodKey, periodFor, toIsoDate } from '../utils/periods';

type DiagramPeriodKey = Exclude<PeriodKey, 'today'>;
const DIAGRAM_PERIODS: readonly DiagramPeriodKey[] = ['week', 'month'];
const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB' });
const weekdayFormat = new Intl.DateTimeFormat('ru-RU', { weekday: 'short' });

interface DaySum {
  day: string;
  total: number;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Сумма расходов (cost × quantity) по каждому дню периода; дни без расходов — нулевые столбцы. */
function sumByDay(expenses: Expense[], period: Period, key: DiagramPeriodKey): DaySum[] {
  const cents = new Map<string, number>();
  for (const expense of expenses) {
    cents.set(expense.date, (cents.get(expense.date) ?? 0) + Math.round(expense.cost * expense.quantity * 100));
  }
  const result: DaySum[] = [];
  for (
    let day = new Date(period.from);
    day <= period.to;
    day = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1)
  ) {
    const dayMonth = `${pad(day.getDate())}.${pad(day.getMonth() + 1)}`;
    result.push({
      day: key === 'week' ? `${weekdayFormat.format(day)} ${dayMonth}` : dayMonth,
      total: (cents.get(toIsoDate(day)) ?? 0) / 100,
    });
  }
  return result;
}

export function DiagramsPage() {
  const [periodKey, setPeriodKey] = useState<DiagramPeriodKey>('week');
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const period = useMemo(() => periodFor(periodKey, new Date()), [periodKey]);

  useEffect(() => {
    const controller = new AbortController();
    fetchAllCategories(controller.signal)
      .then((loaded) => {
        if (!controller.signal.aborted) setCategories(loaded);
      })
      .catch((caught: unknown) => {
        if (!controller.signal.aborted) setCategoryError(errorMessage(caught));
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    fetchExpenses(period.dateFrom, period.dateTo, controller.signal)
      .then((loaded) => {
        if (controller.signal.aborted) return;
        setExpenses(loaded);
        setLoading(false);
      })
      .catch((caught: unknown) => {
        if (controller.signal.aborted) return;
        setExpenses([]);
        setError(errorMessage(caught));
        setLoading(false);
      });
    return () => controller.abort();
  }, [period]);

  const data = useMemo(() => sumByDay(expenses, period, periodKey), [expenses, period, periodKey]);
  const grandTotal = useMemo(() => data.reduce((sum, item) => sum + Math.round(item.total * 100), 0) / 100, [data]);

  return (
    <>
      <Title order={2} mb="md">
        Диаграммы
      </Title>

      <Group justify="space-between" mb="md">
        <PeriodSwitch
          value={periodKey}
          onChange={(key) => {
            if (key !== 'today' && key !== periodKey) {
              setLoading(true);
              setPeriodKey(key);
            }
          }}
          keys={DIAGRAM_PERIODS}
        />
        <Group gap="xs">
          {loading && <Loader size="xs" />}
          <Text c="dimmed">Сумма за период:</Text>
          <Text fw={700} size="lg">
            {loading || error ? '—' : money.format(grandTotal)}
          </Text>
        </Group>
      </Group>

      {error && (
        <Alert color="red" title="Не удалось загрузить данные для диаграмм" mb="md">
          {error}
        </Alert>
      )}

      {!loading && !error && expenses.length === 0 && <Text c="dimmed">Расходов за период нет</Text>}

      {!loading && !error && expenses.length > 0 && (
        <>
          <Text fw={600} mb="xs">
            Расходы по дням
          </Text>
          <BarChart
            h={420}
            data={data}
            dataKey="day"
            series={[{ name: 'total', label: 'Сумма', color: 'blue.6' }]}
            valueFormatter={(value) => money.format(value)}
            tickLine="y"
            withLegend={false}
            xAxisProps={{ angle: -30, textAnchor: 'end', interval: 0, height: 70 }}
            yAxisProps={{ width: 90 }}
          />
          {categoryError ? (
            <Alert color="red" title="Не удалось загрузить категории для круговой диаграммы" mt="xl">
              {categoryError}
            </Alert>
          ) : categories === null ? (
            <Group mt="xl" gap="xs" role="status">
              <Loader size="xs" />
              <Text c="dimmed">Загружаем категории…</Text>
            </Group>
          ) : (
            <CategoryExpensesChart expenses={expenses} categories={categories} />
          )}
        </>
      )}
    </>
  );
}
