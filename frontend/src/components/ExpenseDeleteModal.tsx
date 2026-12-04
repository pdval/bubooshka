import { Button, Group, List, Modal, Stack, Text } from '@mantine/core';
import { useEffect, useState } from 'react';

const MAX_LISTED = 5;

interface ExpenseDeleteModalProps {
  opened: boolean;
  /** Краткие описания удаляемых расходов: «дата — товар». */
  labels: string[];
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

/** Подтверждение удаления расходов: «Уверены ли вы?» с кнопками «Да» и «Нет». */
export function ExpenseDeleteModal({ opened, labels, onConfirm, onClose }: ExpenseDeleteModalProps) {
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

  const listed = labels.slice(0, MAX_LISTED);
  const rest = labels.length - listed.length;

  return (
    <Modal opened={opened} onClose={onClose} title="Удаление" centered closeOnClickOutside={!submitting}>
      <Stack>
        <Text>Уверены ли вы? Будет удалено расходов: {labels.length}.</Text>
        <List size="sm">
          {listed.map((label, index) => (
            <List.Item key={`${label}-${index}`}>{label}</List.Item>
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
