import { Button, Group, Modal, Stack, Text, TextInput } from '@mantine/core';
import { type FormEvent, useEffect, useState } from 'react';

import { errorMessage } from '../api/http';

const MAX_NAME_LENGTH = 255;

interface ProductFormModalProps {
  opened: boolean;
  title: string;
  initialName: string;
  onSubmit: (name: string) => Promise<void>;
  onClose: () => void;
}

/** Окно добавления и редактирования товара: поле наименования, кнопки «Сохранить» и «Отменить». */
export function ProductFormModal({ opened, title, initialName, onSubmit, onClose }: ProductFormModalProps) {
  const [name, setName] = useState(initialName);
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    if (opened) {
      setName(initialName);
      setTouched(false);
      setSubmitting(false);
      setServerError(null);
    }
  }, [opened, initialName]);

  const trimmed = name.trim();
  let validation: string | null = null;
  if (trimmed.length === 0) {
    validation = 'Введите наименование';
  } else if (trimmed.length > MAX_NAME_LENGTH) {
    validation = `Не более ${MAX_NAME_LENGTH} символов`;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setTouched(true);
    if (validation) {
      return;
    }
    setSubmitting(true);
    setServerError(null);
    try {
      await onSubmit(trimmed);
    } catch (error: unknown) {
      setServerError(errorMessage(error));
      setSubmitting(false);
    }
  }

  return (
    <Modal opened={opened} onClose={onClose} title={title} centered closeOnClickOutside={!submitting}>
      <form onSubmit={handleSubmit}>
        <Stack>
          <TextInput
            label="Наименование"
            value={name}
            onChange={(event) => setName(event.currentTarget.value)}
            error={touched ? validation : null}
            data-autofocus
          />
          {serverError && (
            <Text c="red" size="sm">
              Не удалось сохранить: {serverError}
            </Text>
          )}
          <Group justify="flex-end">
            <Button variant="default" onClick={onClose} disabled={submitting}>
              Отменить
            </Button>
            <Button type="submit" loading={submitting}>
              Сохранить
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
