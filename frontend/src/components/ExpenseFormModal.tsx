import {
  Button,
  type ComboboxItem,
  Group,
  Modal,
  NumberInput,
  type OptionsFilter,
  Select,
  Stack,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core';
import { type FormEvent, useEffect, useMemo, useState } from 'react';

import type { Category } from '../api/categories';
import type { ExpenseInput } from '../api/expenses';
import { errorMessage } from '../api/http';
import type { NamedItem } from '../api/refs';
import { buildPaths } from '../utils/categoryTree';

const MAX_DESCRIPTION_LENGTH = 1000;

export interface ExpenseFormValues {
  date: string;
  categoryId: string | null;
  shopId: string | null;
  productId: string | null;
  cost: number | string;
  quantity: number | string;
  description: string;
}

interface ExpenseFormModalProps {
  opened: boolean;
  title: string;
  initial: ExpenseFormValues;
  categories: Category[];
  shops: NamedItem[];
  products: NamedItem[];
  onSubmit: (input: ExpenseInput) => Promise<void>;
  onClose: () => void;
}

// Поиск по префиксу наименования без учёта регистра
function prefixFilter(names: Map<string, string>): OptionsFilter {
  return ({ options, search }) => {
    const query = search.trim().toLowerCase();
    return (options as ComboboxItem[]).filter((item) => (names.get(item.value) ?? '').toLowerCase().startsWith(query));
  };
}

function namedOptions(items: NamedItem[]) {
  const options = items.map((item) => ({ value: String(item.id), label: item.name }));
  options.sort((a, b) => a.label.localeCompare(b.label, 'ru'));
  return { options, names: new Map(items.map((item) => [String(item.id), item.name])) };
}

/** Окно добавления и редактирования расхода. */
export function ExpenseFormModal({
  opened,
  title,
  initial,
  categories,
  shops,
  products,
  onSubmit,
  onClose,
}: ExpenseFormModalProps) {
  const [values, setValues] = useState<ExpenseFormValues>(initial);
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    if (opened) {
      setValues(initial);
      setTouched(false);
      setSubmitting(false);
      setServerError(null);
    }
  }, [opened, initial]);

  const category = useMemo(() => {
    const paths = buildPaths(categories);
    const options = categories.map((item) => ({ value: String(item.id), label: paths.get(item.id) ?? item.name }));
    options.sort((a, b) => a.label.localeCompare(b.label, 'ru'));
    return { options, names: new Map(categories.map((item) => [String(item.id), item.name])) };
  }, [categories]);
  const shop = useMemo(() => namedOptions(shops), [shops]);
  const product = useMemo(() => namedOptions(products), [products]);

  function update<K extends keyof ExpenseFormValues>(key: K, value: ExpenseFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  const errors = {
    date: /^\d{4}-\d{2}-\d{2}$/.test(values.date) ? null : 'Укажите дату',
    category: values.categoryId === null ? 'Выберите категорию' : null,
    product: values.productId === null ? 'Выберите товар' : null,
    cost: values.cost === '' || Number(values.cost) < 0 ? 'Введите цену (не меньше 0)' : null,
    quantity: values.quantity === '' || Number(values.quantity) <= 0 ? 'Количество должно быть больше 0' : null,
    description:
      values.description.length > MAX_DESCRIPTION_LENGTH ? `Не более ${MAX_DESCRIPTION_LENGTH} символов` : null,
  };
  const hasErrors = Object.values(errors).some((error) => error !== null);
  const shown = (error: string | null) => (touched ? error : null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setTouched(true);
    if (hasErrors || values.categoryId === null || values.productId === null) {
      return;
    }
    setSubmitting(true);
    setServerError(null);
    const description = values.description.trim();
    try {
      await onSubmit({
        date: values.date,
        description: description === '' ? null : description,
        categoryId: Number(values.categoryId),
        shopId: values.shopId === null ? null : Number(values.shopId),
        productId: Number(values.productId),
        cost: Number(values.cost),
        quantity: Number(values.quantity),
      });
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
            type="date"
            label="Дата"
            value={values.date}
            onChange={(event) => update('date', event.currentTarget.value)}
            error={shown(errors.date)}
            data-autofocus
          />
          <Select
            label="Категория"
            placeholder="Выберите категорию"
            data={category.options}
            value={values.categoryId}
            onChange={(value) => update('categoryId', value)}
            filter={prefixFilter(category.names)}
            error={shown(errors.category)}
            searchable
            nothingFoundMessage="Ничего не найдено"
            maxDropdownHeight={240}
          />
          <Select
            label="Магазин"
            placeholder="Не указан"
            data={shop.options}
            value={values.shopId}
            onChange={(value) => update('shopId', value)}
            filter={prefixFilter(shop.names)}
            searchable
            clearable
            nothingFoundMessage="Ничего не найдено"
            maxDropdownHeight={240}
          />
          <Select
            label="Товар"
            placeholder="Выберите товар"
            data={product.options}
            value={values.productId}
            onChange={(value) => update('productId', value)}
            filter={prefixFilter(product.names)}
            error={shown(errors.product)}
            searchable
            nothingFoundMessage="Ничего не найдено"
            maxDropdownHeight={240}
          />
          <Group grow align="flex-start">
            <NumberInput
              label="Цена"
              value={values.cost}
              onChange={(value) => update('cost', value)}
              error={shown(errors.cost)}
              min={0}
              decimalScale={2}
              allowNegative={false}
              hideControls
            />
            <NumberInput
              label="Количество"
              value={values.quantity}
              onChange={(value) => update('quantity', value)}
              error={shown(errors.quantity)}
              min={0}
              decimalScale={3}
              allowNegative={false}
              hideControls
            />
          </Group>
          <Textarea
            label="Комментарий"
            value={values.description}
            onChange={(event) => update('description', event.currentTarget.value)}
            error={shown(errors.description)}
            autosize
            minRows={2}
            maxRows={5}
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
