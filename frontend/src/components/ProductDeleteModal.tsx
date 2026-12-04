import { Button, Group, List, Modal, Stack, Text } from '@mantine/core';
import { useEffect, useState } from 'react';

import type { Product } from '../api/products';

const MAX_LISTED = 5;

interface ProductDeleteModalProps {
  opened: boolean;
  products: Product[];
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

/** Подтверждение удаления товаров: «Уверены ли вы?» с кнопками «Да» и «Нет». */
export function ProductDeleteModal({ opened, products, onConfirm, onClose }: ProductDeleteModalProps) {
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

  const listed = products.slice(0, MAX_LISTED);
  const rest = products.length - listed.length;

  return (
    <Modal opened={opened} onClose={onClose} title="Удаление" centered closeOnClickOutside={!submitting}>
      <Stack>
        <Text>Уверены ли вы? Будет удалено товаров: {products.length}.</Text>
        <List size="sm">
          {listed.map((product) => (
            <List.Item key={product.id}>{product.name}</List.Item>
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
