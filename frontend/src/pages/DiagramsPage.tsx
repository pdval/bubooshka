import { Text, Title } from '@mantine/core';

/** Страница «Диаграммы»: список диаграмм, пока пустой. */
export function DiagramsPage() {
  return (
    <>
      <Title order={2} mb="sm">
        Диаграммы
      </Title>
      <Text c="dimmed">Диаграмм пока нет.</Text>
    </>
  );
}
