import { Button, type ComboboxItem, Group, Modal, type OptionsFilter, Select, Stack, Text, TextInput } from '@mantine/core';
import { type FormEvent, useEffect, useMemo, useState } from 'react';

import type { Category } from '../api/categories';
import { errorMessage } from '../api/http';
import { buildPaths } from '../utils/categoryTree';

const MAX_NAME_LENGTH = 255;

interface CategoryFormModalProps {
  opened: boolean;
  title: string;
  initialName: string;
  initialParentId: number | null;
  categories: Category[];
  excludedIds: Set<number>;
  onSubmit: (name: string, parentId: number | null) => Promise<void>;
  onClose: () => void;
}

/** Окно добавления и редактирования категории: наименование и выбор родителя с поиском по префиксу. */
export function CategoryFormModal({
  opened,
  title,
  initialName,
  initialParentId,
  categories,
  excludedIds,
  onSubmit,
  onClose,
}: CategoryFormModalProps) {
  const [name, setName] = useState(initialName);
  const [parentValue, setParentValue] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    if (opened) {
      setName(initialName);
      setParentValue(initialParentId === null ? null : String(initialParentId));
      setTouched(false);
      setSubmitting(false);
      setServerError(null);
    }
  }, [opened, initialName, initialParentId]);

  const { options, nameByValue } = useMemo(() => {
    const paths = buildPaths(categories);
    const items = categories
      .filter((category) => !excludedIds.has(category.id))
      .map((category) => ({ value: String(category.id), label: paths.get(category.id) ?? category.name }));
    items.sort((a, b) => a.label.localeCompare(b.label, 'ru'));
    return { options: items, nameByValue: new Map(categories.map((category) => [String(category.id), category.name])) };
  }, [categories, excludedIds]);

  // Поиск по префиксу наименования без учёта регистра
  const filter: OptionsFilter = ({ options: items, search }) => {
    const query = search.trim().toLowerCase();
    return (items as ComboboxItem[]).filter((item) => (nameByValue.get(item.value) ?? '').toLowerCase().startsWith(query));
  };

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
      await onSubmit(trimmed, parentValue === null ? null : Number(parentValue));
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
          <Select
            label="Родительская категория"
            placeholder="Без родителя"
            data={options}
            value={parentValue}
            onChange={setParentValue}
            filter={filter}
            searchable
            clearable
            nothingFoundMessage="Ничего не найдено"
            maxDropdownHeight={240}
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
