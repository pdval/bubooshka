import { Text, Title } from '@mantine/core';

/** Временная страница раздела, пока он не реализован. */
export function PlaceholderPage({ title }: { title: string }) {
  return (
    <>
      <Title order={2} mb="sm">
        {title}
      </Title>
      <Text c="dimmed">Раздел в разработке.</Text>
    </>
  );
}
