import { Button, Group, List, Modal, Stack, Text } from '@mantine/core';
import { useEffect, useState } from 'react';

import type { Shop } from '../api/shops';

const MAX_LISTED = 5;

interface ConfirmDeleteModalProps {
  opened: boolean;
  shops: Shop[];
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

/** Подтверждение удаления: «Уверены ли вы?» с кнопками «Да» и «Нет». */
export function ConfirmDeleteModal({ opened, shops, onConfirm, onClose }: ConfirmDeleteModalProps) {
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

  const listed = shops.slice(0, MAX_LISTED);
  const rest = shops.length - listed.length;

  return (
    <Modal opened={opened} onClose={onClose} title="Удаление" centered closeOnClickOutside={!submitting}>
      <Stack>
        <Text>Уверены ли вы? Будет удалено магазинов: {shops.length}.</Text>
        <List size="sm">
          {listed.map((shop) => (
            <List.Item key={shop.id}>{shop.name}</List.Item>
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
