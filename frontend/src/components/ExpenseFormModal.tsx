import { Button, Group, Modal, NumberInput, Stack, Text, Textarea, TextInput } from '@mantine/core';
import { type FormEvent, useEffect, useMemo, useState } from 'react';

import { type Category, createCategory } from '../api/categories';
import type { ExpenseInput } from '../api/expenses';
import { errorMessage } from '../api/http';
import { createProductItem, createShopItem, type NamedItem } from '../api/refs';
import { buildPaths } from '../utils/categoryTree';
import { CategoryFormModal } from './CategoryFormModal';
import { CreatableSelect } from './CreatableSelect';

const MAX_DESCRIPTION_LENGTH = 1000;
const MAX_NAME_LENGTH = 255;
const NO_EXCLUDED_IDS = new Set<number>();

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
  onCategoryCreated: (category: Category) => void;
  onShopCreated: (shop: NamedItem) => void;
  onProductCreated: (product: NamedItem) => void;
  onClose: () => void;
}

function namedOptions(items: NamedItem[]) {
  const options = items.map((item) => ({ value: String(item.id), label: item.name }));
  options.sort((a, b) => a.label.localeCompare(b.label, 'ru'));
  return { options, names: new Map(items.map((item) => [String(item.id), item.name])) };
}

/** Окно добавления и редактирования расхода: категорию, магазин и товар можно создать прямо из формы. */
export function ExpenseFormModal({
  opened,
  title,
  initial,
  categories,
  shops,
  products,
  onSubmit,
  onCategoryCreated,
  onShopCreated,
  onProductCreated,
  onClose,
}: ExpenseFormModalProps) {
  const [values, setValues] = useState<ExpenseFormValues>(initial);
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [categoryDraft, setCategoryDraft] = useState<string | null>(null);

  useEffect(() => {
    if (opened) {
      setValues(initial);
      setTouched(false);
      setSubmitting(false);
      setServerError(null);
      setCategoryDraft(null);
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

  async function createNamed(kind: 'shop' | 'product', name: string) {
    const trimmed = name.trim();
    if (trimmed.length === 0 || trimmed.length > MAX_NAME_LENGTH) {
      setServerError(`Не удалось создать: наименование должно быть не пустым и не длиннее ${MAX_NAME_LENGTH} символов`);
      return;
    }
    setServerError(null);
    try {
      if (kind === 'shop') {
        const created = await createShopItem(trimmed);
        onShopCreated(created);
        update('shopId', String(created.id));
      } else {
        const created = await createProductItem(trimmed);
        onProductCreated(created);
        update('productId', String(created.id));
      }
    } catch (error: unknown) {
      setServerError(`Не удалось создать: ${errorMessage(error)}`);
    }
  }

  async function handleCategorySubmit(name: string, parentId: number | null) {
    const created = await createCategory(name, parentId);
    onCategoryCreated(created);
    update('categoryId', String(created.id));
    setCategoryDraft(null);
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
      setServerError(`Не удалось сохранить: ${errorMessage(error)}`);
      setSubmitting(false);
    }
  }

  return (
    <>
      <Modal
        opened={opened}
        onClose={onClose}
        title={title}
        centered
        closeOnClickOutside={!submitting}
        closeOnEscape={categoryDraft === null}
      >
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
            <CreatableSelect
              label="Категория"
              placeholder="Выберите или создайте категорию"
              options={category.options}
              names={category.names}
              value={values.categoryId}
              onChange={(value) => update('categoryId', value)}
              onCreate={(name) => setCategoryDraft(name)}
              error={shown(errors.category)}
            />
            <CreatableSelect
              label="Магазин"
              placeholder="Не указан"
              options={shop.options}
              names={shop.names}
              value={values.shopId}
              onChange={(value) => update('shopId', value)}
              onCreate={(name) => void createNamed('shop', name)}
              clearable
            />
            <CreatableSelect
              label="Товар"
              placeholder="Выберите или создайте товар"
              options={product.options}
              names={product.names}
              value={values.productId}
              onChange={(value) => update('productId', value)}
              onCreate={(name) => void createNamed('product', name)}
              error={shown(errors.product)}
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
                {serverError}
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
      <CategoryFormModal
        opened={categoryDraft !== null}
        title="Новая категория"
        initialName={categoryDraft ?? ''}
        initialParentId={null}
        categories={categories}
        excludedIds={NO_EXCLUDED_IDS}
        onSubmit={handleCategorySubmit}
        onClose={() => setCategoryDraft(null)}
      />
    </>
  );
}
