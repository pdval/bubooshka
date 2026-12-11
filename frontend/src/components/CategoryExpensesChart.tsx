import { PieChart } from '@mantine/charts';
import { Box, ColorSwatch, Group, Stack, Text, Title } from '@mantine/core';
import { useMemo } from 'react';

import type { Category } from '../api/categories';
import type { Expense } from '../api/expenses';

const COLORS = ['blue.6', 'teal.6', 'violet.6', 'orange.6', 'pink.6', 'cyan.6', 'lime.6'];
const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB' });
const percent = new Intl.NumberFormat('ru-RU', { style: 'percent', maximumFractionDigits: 1 });

function buildSectors(expenses: Expense[], categories: Category[]) {
  const byId = new Map(categories.map((category) => [category.id, category]));
  const roots = new Map<number, number>();
  const sums = new Map<number, number>();

  function rootId(id: number): number {
    const cached = roots.get(id);
    if (cached !== undefined) return cached;
    const seen = new Set<number>();
    let current = id;
    while (!seen.has(current)) {
      seen.add(current);
      const parent = byId.get(current)?.parentId;
      if (parent == null || !byId.has(parent)) {
        roots.set(id, current);
        return current;
      }
      current = parent;
    }
    roots.set(id, id);
    return id;
  }

  for (const expense of expenses) {
    const id = rootId(expense.categoryId);
    const cents = Math.round(expense.cost * expense.quantity * 100);
    if (cents > 0) sums.set(id, (sums.get(id) ?? 0) + cents);
  }

  const ranked = [...sums].sort(([idA, a], [idB, b]) => b - a || idA - idB);
  const sectors = ranked.slice(0, COLORS.length).map(([id, cents], index) => ({
    id: String(id), name: byId.get(id)?.name ?? `#${id}`, value: cents / 100, color: COLORS[index],
  }));
  const other = ranked.slice(COLORS.length).reduce((sum, [, cents]) => sum + cents, 0);
  if (other > 0) sectors.push({ id: 'other', name: 'Прочее', value: other / 100, color: 'gray.6' });
  return sectors;
}

export function CategoryExpensesChart({ expenses, categories }: { expenses: Expense[]; categories: Category[] }) {
  const sectors = useMemo(() => buildSectors(expenses, categories), [expenses, categories]);
  const total = sectors.reduce((sum, sector) => sum + sector.value, 0);
  const formatValue = (value: number) => `${money.format(value)} · ${percent.format(value / total)}`;

  return (
    <Box mt="xl">
      <Title order={3} size="h5" mb="sm">Расходы по категориям</Title>
      {total === 0 ? (
        <Text c="dimmed">Нет расходов с ненулевой суммой за период</Text>
      ) : (
        <Group align="center" gap="xl">
          <PieChart data={sectors} size={240} withTooltip tooltipDataSource="segment" valueFormatter={formatValue} />
          <Stack component="ul" gap="xs" m={0} p={0} style={{ listStyle: 'none' }} aria-label="Расходы по категориям: суммы и доли">
            {sectors.map((sector) => (
              <Group component="li" key={sector.id} gap="xs">
                <ColorSwatch size={12} color={`var(--mantine-color-${sector.color.replace('.', '-')})`} />
                <Text size="sm">{sector.name}: {formatValue(sector.value)}</Text>
              </Group>
            ))}
          </Stack>
        </Group>
      )}
    </Box>
  );
}
