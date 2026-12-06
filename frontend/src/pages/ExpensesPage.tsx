import {
  Alert,
  Button,
  Checkbox,
  Group,
  List,
  Loader,
  Pagination,
  SegmentedControl,
  Table,
  Text,
  Title,
  UnstyledButton,
} from '@mantine/core';
import { useEffect, useMemo, useState } from 'react';

import { type Category, fetchAllCategories } from '../api/categories';
import {
  createExpense,
  deleteExpense,
  type Expense,
  type ExpenseInput,
  fetchExpenses,
  fetchExpenseTotal,
  updateExpense,
} from '../api/expenses';
import { errorMessage } from '../api/http';
import { fetchAllProducts, fetchAllShops, type NamedItem } from '../api/refs';
import { ExpenseDeleteModal } from '../components/ExpenseDeleteModal';
import { ExpenseFormModal, type ExpenseFormValues } from '../components/ExpenseFormModal';
import { ScanReceiptModal, type ScanSaved } from '../components/ScanReceiptModal';
import { buildPaths } from '../utils/categoryTree';
import { monthPeriod, type Period, todayPeriod, toIsoDate, weekPeriod } from '../utils/periods';

const PAGE_SIZE = 20;

type PeriodKey = 'today' | 'week' | 'month';
type SortKey = 'date' | 'category' | 'shop' | 'product';
type SortDirection = 'asc' | 'desc';

const PERIOD_OPTIONS = [
  { value: 'today', label: 'За сегодня' },
  { value: 'week', label: 'За неделю' },
  { value: 'month', label: 'За месяц' },
];

function periodFor(key: PeriodKey, now: Date): Period {
  if (key === 'today') {
    return todayPeriod(now);
  }
  return key === 'week' ? weekPeriod(now) : monthPeriod(now);
}

type ModalState =
  | { kind: 'none' }
  | { kind: 'add' }
  | { kind: 'scan' }
  | { kind: 'edit'; expense: Expense }
  | { kind: 'delete'; expenses: Expense[] };

const NO_MODAL: ModalState = { kind: 'none' };

const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB' });
const quantityFormat = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 3 });
const collator = new Intl.Collator('ru', { sensitivity: 'base', numeric: true });

function formatDate(iso: string): string {
  const [year, month, day] = iso.split('-');
  return `${day}.${month}.${year}`;
}

function lineTotal(expense: Expense): number {
  return Math.round(expense.cost * expense.quantity * 100) / 100;
}

function emptyForm(): ExpenseFormValues {
  return {
    date: toIsoDate(new Date()),
    categoryId: null,
    shopId: null,
    productId: null,
    cost: '',
    quantity: 1,
    description: '',
  };
}

function toFormValues(expense: Expense): ExpenseFormValues {
  return {
    date: expense.date,
    categoryId: String(expense.categoryId),
    shopId: expense.shopId === null ? null : String(expense.shopId),
    productId: String(expense.productId),
    cost: expense.cost,
    quantity: expense.quantity,
    description: expense.description ?? '',
  };
}

/** Страница «Расходы»: период, сумма, таблица с выбором строк, сортировкой, пейджингом, добавлением, сканированием чека, правкой и удалением. */
export function ExpensesPage() {
  const [periodKey, setPeriodKey] = useState<PeriodKey>('today');
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [shops, setShops] = useState<NamedItem[]>([]);
  const [products, setProducts] = useState<NamedItem[]>([]);
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refsError, setRefsError] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>('date');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [modal, setModal] = useState<ModalState>(NO_MODAL);
  const [failures, setFailures] = useState<string[]>([]);
  const [scanNotice, setScanNotice] = useState<string | null>(null);

  // Справочники для названий и выбора в форме
  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      fetchAllCategories(controller.signal),
      fetchAllShops(controller.signal),
      fetchAllProducts(controller.signal),
    ])
      .then(([loadedCategories, loadedShops, loadedProducts]) => {
        setCategories(loadedCategories);
        setShops(loadedShops);
        setProducts(loadedProducts);
        setRefsError(null);
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
        setRefsError(errorMessage(error));
      });
    return () => controller.abort();
  }, []);

  // Расходы и сумма за выбранный период
  useEffect(() => {
    const controller = new AbortController();
    const period = periodFor(periodKey, new Date());
    setLoading(true);
    setLoadError(null);
    Promise.all([
      fetchExpenses(period.dateFrom, period.dateTo, controller.signal),
      fetchExpenseTotal(period.dateFrom, period.dateTo, controller.signal),
    ])
      .then(([list, sum]) => {
        setExpenses(list);
        setTotal(sum);
        setLoading(false);
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
        setLoadError(errorMessage(error));
        setLoading(false);
      });
    return () => controller.abort();
  }, [periodKey, reloadKey]);

  const categoryPaths = useMemo(() => buildPaths(categories), [categories]);
  const shopNames = useMemo(() => new Map(shops.map((shop) => [shop.id, shop.name])), [shops]);
  const productNames = useMemo(() => new Map(products.map((product) => [product.id, product.name])), [products]);

  // Начальные значения формы меняются только при открытии нового окна, иначе введённые данные сбросятся
  const formInitial = useMemo(
    () => (modal.kind === 'edit' ? toFormValues(modal.expense) : emptyForm()),
    [modal],
  );

  function categoryLabel(expense: Expense): string {
    return categoryPaths.get(expense.categoryId) ?? `#${expense.categoryId}`;
  }

  function shopLabel(expense: Expense): string | null {
    if (expense.shopId === null) {
      return null;
    }
    return shopNames.get(expense.shopId) ?? `#${expense.shopId}`;
  }

  function productLabel(expense: Expense): string {
    return productNames.get(expense.productId) ?? `#${expense.productId}`;
  }

  const sortedExpenses = useMemo(() => {
    const sign = sortDirection === 'asc' ? 1 : -1;
    const byDateDesc = (a: Expense, b: Expense) => b.date.localeCompare(a.date) || b.id - a.id;
    const label = (expense: Expense): string | null => {
      if (sortKey === 'category') {
        return categoryPaths.get(expense.categoryId) ?? `#${expense.categoryId}`;
      }
      if (sortKey === 'shop') {
        return expense.shopId === null ? null : (shopNames.get(expense.shopId) ?? `#${expense.shopId}`);
      }
      return productNames.get(expense.productId) ?? `#${expense.productId}`;
    };
    const copy = [...expenses];
    copy.sort((a, b) => {
      if (sortKey === 'date') {
        return a.date.localeCompare(b.date) * sign || (a.id - b.id) * sign;
      }
      const labelA = label(a);
      const labelB = label(b);
      if (labelA === null || labelB === null) {
        // Расходы без значения (например, без магазина) всегда в конце
        if (labelA === labelB) {
          return byDateDesc(a, b);
        }
        return labelA === null ? 1 : -1;
      }
      return collator.compare(labelA, labelB) * sign || byDateDesc(a, b);
    });
    return copy;
  }, [expenses, sortKey, sortDirection, categoryPaths, shopNames, productNames]);

  const totalPages = Math.max(1, Math.ceil(sortedExpenses.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages - 1);
  const rows = sortedExpenses.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);
  const selectedExpenses = rows.filter((expense) => selected.has(expense.id));
  const allSelected = rows.length > 0 && selectedExpenses.length === rows.length;
  const someSelected = selectedExpenses.length > 0 && !allSelected;

  function reload() {
    setReloadKey((key) => key + 1);
  }

  function toggleRow(id: number) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  function toggleAll() {
    setSelected(allSelected ? new Set() : new Set(rows.map((expense) => expense.id)));
  }

  function changePage(value: number) {
    setSelected(new Set());
    setPage(value - 1);
  }

  function changePeriod(value: string) {
    setSelected(new Set());
    setPage(0);
    setFailures([]);
    setScanNotice(null);
    setPeriodKey(value as PeriodKey);
  }

  function toggleSort(key: SortKey) {
    setSelected(new Set());
    setPage(0);
    if (key === sortKey) {
      setSortDirection((current) => (current === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDirection(key === 'date' ? 'desc' : 'asc');
    }
  }

  async function handleSave(input: ExpenseInput) {
    if (modal.kind === 'add') {
      await createExpense(input);
    } else if (modal.kind === 'edit') {
      await updateExpense(modal.expense.id, input);
    }
    setModal(NO_MODAL);
    setSelected(new Set());
    setFailures([]);
    reload();
  }

  function handleScanSaved(result: ScanSaved) {
    const period = periodFor(periodKey, new Date());
    const inPeriod = result.date >= period.dateFrom && result.date <= period.dateTo;
    setScanNotice(
      inPeriod
        ? `Добавлено расходов из чека: ${result.count}.`
        : `Добавлено расходов из чека: ${result.count}. Дата чека ${formatDate(result.date)} вне выбранного периода, поэтому в таблице их нет: переключите период.`,
    );
    setSelected(new Set());
    setFailures([]);
    reload();
  }

  async function handleDelete(items: Expense[]) {
    const failed: string[] = [];
    for (const expense of items) {
      try {
        await deleteExpense(expense.id);
      } catch (error: unknown) {
        failed.push(`${formatDate(expense.date)} — ${productLabel(expense)}: ${errorMessage(error)}`);
      }
    }
    setModal(NO_MODAL);
    setSelected(new Set());
    setFailures(failed);
    reload();
  }

  function renderSortHeader(label: string, key: SortKey) {
    const arrow = sortKey === key ? (sortDirection === 'asc' ? ' ↑' : ' ↓') : '';
    return (
      <UnstyledButton onClick={() => toggleSort(key)} fw={600} fz="sm">
        {label}
        {arrow}
      </UnstyledButton>
    );
  }

  const canEdit = selectedExpenses.length === 1;
  const canDelete = selectedExpenses.length >= 1;
  const refsNotReady = categories.length === 0 && refsError === null;

  return (
    <>
      <Title order={2} mb="md">
        Расходы
      </Title>

      <Group justify="space-between" mb="md">
        <SegmentedControl value={periodKey} onChange={changePeriod} data={PERIOD_OPTIONS} />
        <Group gap="xs">
          <Text c="dimmed">Сумма за период:</Text>
          <Text fw={700} size="lg">
            {total === null ? '—' : money.format(total)}
          </Text>
        </Group>
      </Group>

      <Group mb="md">
        <Button onClick={() => setModal({ kind: 'add' })} disabled={refsNotReady}>
          Добавить
        </Button>
        <Button variant="default" onClick={() => setModal({ kind: 'scan' })} disabled={refsNotReady}>
          Сканировать
        </Button>
        <Button
          variant="default"
          disabled={!canEdit}
          onClick={() => setModal({ kind: 'edit', expense: selectedExpenses[0] })}
        >
          Редактировать
        </Button>
        <Button
          color="red"
          variant="light"
          disabled={!canDelete}
          onClick={() => setModal({ kind: 'delete', expenses: selectedExpenses })}
        >
          Удалить
        </Button>
      </Group>

      {scanNotice && (
        <Alert color="blue" title="Чек добавлен" mb="md" withCloseButton onClose={() => setScanNotice(null)}>
          {scanNotice}
        </Alert>
      )}

      {failures.length > 0 && (
        <Alert color="red" title="Не удалось удалить" mb="md" withCloseButton onClose={() => setFailures([])}>
          <List size="sm">
            {failures.map((failure) => (
              <List.Item key={failure}>{failure}</List.Item>
            ))}
          </List>
        </Alert>
      )}

      {refsError && (
        <Alert color="red" title="Не удалось загрузить категории, магазины и товары" mb="md">
          {refsError}
        </Alert>
      )}

      {loadError && (
        <Alert color="red" title="Не удалось загрузить расходы" mb="md">
          {loadError}
        </Alert>
      )}

      <Table.ScrollContainer minWidth={900}>
        <Table withTableBorder highlightOnHover>
          <Table.Thead>
            <Table.Tr>
              <Table.Th w={48}>
                <Checkbox
                  aria-label="Выбрать все"
                  checked={allSelected}
                  indeterminate={someSelected}
                  disabled={rows.length === 0}
                  onChange={toggleAll}
                />
              </Table.Th>
              <Table.Th>{renderSortHeader('Дата', 'date')}</Table.Th>
              <Table.Th>{renderSortHeader('Категория', 'category')}</Table.Th>
              <Table.Th>{renderSortHeader('Магазин', 'shop')}</Table.Th>
              <Table.Th>{renderSortHeader('Товар', 'product')}</Table.Th>
              <Table.Th ta="right">Цена</Table.Th>
              <Table.Th ta="right">Количество</Table.Th>
              <Table.Th ta="right">Сумма</Table.Th>
              <Table.Th>Комментарий</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {rows.map((expense) => (
              <Table.Tr
                key={expense.id}
                bg={selected.has(expense.id) ? 'var(--mantine-color-blue-light)' : undefined}
              >
                <Table.Td>
                  <Checkbox
                    aria-label={`Выбрать расход ${formatDate(expense.date)} ${productLabel(expense)}`}
                    checked={selected.has(expense.id)}
                    onChange={() => toggleRow(expense.id)}
                  />
                </Table.Td>
                <Table.Td>{formatDate(expense.date)}</Table.Td>
                <Table.Td>{categoryLabel(expense)}</Table.Td>
                <Table.Td>{shopLabel(expense) ?? '—'}</Table.Td>
                <Table.Td>{productLabel(expense)}</Table.Td>
                <Table.Td ta="right">{money.format(expense.cost)}</Table.Td>
                <Table.Td ta="right">{quantityFormat.format(expense.quantity)}</Table.Td>
                <Table.Td ta="right">{money.format(lineTotal(expense))}</Table.Td>
                <Table.Td>
                  <Text size="sm" lineClamp={1} title={expense.description ?? undefined}>
                    {expense.description ?? ''}
                  </Text>
                </Table.Td>
              </Table.Tr>
            ))}
            {!loading && !loadError && rows.length === 0 && (
              <Table.Tr>
                <Table.Td colSpan={9}>
                  <Text c="dimmed">За выбранный период расходов нет</Text>
                </Table.Td>
              </Table.Tr>
            )}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>

      <Group justify="space-between" mt="md">
        <Group gap="xs">
          {loading && <Loader size="xs" />}
          <Text size="sm" c="dimmed">
            Всего: {sortedExpenses.length}
          </Text>
        </Group>
        {totalPages > 1 && <Pagination total={totalPages} value={currentPage + 1} onChange={changePage} />}
      </Group>

      <ExpenseFormModal
        opened={modal.kind === 'add' || modal.kind === 'edit'}
        title={modal.kind === 'edit' ? 'Редактирование расхода' : 'Новый расход'}
        initial={formInitial}
        categories={categories}
        shops={shops}
        products={products}
        onSubmit={handleSave}
        onCategoryCreated={(created) => setCategories((current) => [...current, created])}
        onShopCreated={(created) => setShops((current) => [...current, created])}
        onProductCreated={(created) => setProducts((current) => [...current, created])}
        onClose={() => setModal(NO_MODAL)}
      />
      <ScanReceiptModal
        opened={modal.kind === 'scan'}
        categories={categories}
        shops={shops}
        products={products}
        onSaved={handleScanSaved}
        onCategoryCreated={(created) => setCategories((current) => [...current, created])}
        onShopCreated={(created) => setShops((current) => [...current, created])}
        onProductCreated={(created) => setProducts((current) => [...current, created])}
        onClose={() => setModal(NO_MODAL)}
      />
      <ExpenseDeleteModal
        opened={modal.kind === 'delete'}
        labels={
          modal.kind === 'delete'
            ? modal.expenses.map((expense) => `${formatDate(expense.date)} — ${productLabel(expense)}`)
            : []
        }
        onConfirm={() => handleDelete(modal.kind === 'delete' ? modal.expenses : [])}
        onClose={() => setModal(NO_MODAL)}
      />
    </>
  );
}
