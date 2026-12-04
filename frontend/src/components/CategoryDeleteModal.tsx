import { Button, Group, List, Modal, Stack, Text } from '@mantine/core';
import { useEffect, useState } from 'react';

import type { Category } from '../api/categories';

const MAX_LISTED = 5;

interface CategoryDeleteModalProps {
  opened: boolean;
  categories: Category[];
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

/** Подтверждение удаления категорий: «Уверены ли вы?» с кнопками «Да» и «Нет». */
export function CategoryDeleteModal({ opened, categories, onConfirm, onClose }: CategoryDeleteModalProps) {
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (opened) {
      setSubmitting(false);
    }
  }, [opened]);

  async function handleConfirm() {
    setSubmitting(true);
    await onConfirm();
  }

  const listed = categories.slice(0, MAX_LISTED);
  const rest = categories.length - listed.length;

  return (
    <Modal opened={opened} onClose={onClose} title="Удаление" centered closeOnClickOutside={!submitting}>
      <Stack>
        <Text>Уверены ли вы? Будет удалено категорий: {categories.length}.</Text>
        <List size="sm">
          {listed.map((category) => (
            <List.Item key={category.id}>{category.name}</List.Item>
          ))}
        </List>
        {rest > 0 && (
          <Text size="sm" c="dimmed">
            и ещё {rest}
          </Text>
        )}
        <Group justify="flex-end">
          <Button variant="default" onClick={onClose} disabled={submitting}>
            Нет
          </Button>
          <Button color="red" onClick={handleConfirm} loading={submitting}>
            Да
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
