import { SimpleGrid, Text, Title } from '@mantine/core';

import { TotalTile } from '../components/TotalTile';
import { monthPeriod, todayPeriod, weekPeriod } from '../utils/periods';

const dayMonth = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' });
const monthName = new Intl.DateTimeFormat('ru-RU', { month: 'long' });

export function DashboardPage() {
  const now = new Date();
  const today = todayPeriod(now);
  const week = weekPeriod(now);
  const month = monthPeriod(now);

  return (
    <>
      <Title order={2}>Сводка расходов</Title>
      <Text c="dimmed" mb="lg">
        {dayMonth.format(now)} {now.getFullYear()}
      </Text>
      <SimpleGrid cols={{ base: 1, md: 3 }} spacing="lg">
        <TotalTile
          title="Расходы за сегодня"
          subtitle={`${dayMonth.format(today.from)} ${today.from.getFullYear()}`}
          dateFrom={today.dateFrom}
          dateTo={today.dateTo}
        />
        <TotalTile
          title="Расходы за текущую неделю"
          subtitle={`${dayMonth.format(week.from)} – ${dayMonth.format(week.to)} ${week.to.getFullYear()}`}
          dateFrom={week.dateFrom}
          dateTo={week.dateTo}
        />
        <TotalTile
          title="Расходы за текущий месяц"
          subtitle={`${monthName.format(now)} ${now.getFullYear()}`}
          dateFrom={month.dateFrom}
          dateTo={month.dateTo}
        />
      </SimpleGrid>
    </>
  );
}
