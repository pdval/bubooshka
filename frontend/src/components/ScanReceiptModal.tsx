import {
  Alert,
  Badge,
  Button,
  Checkbox,
  Group,
  Loader,
  Modal,
  NumberInput,
  Stack,
  Table,
  Text,
  TextInput,
} from '@mantine/core';
import { useEffect, useMemo, useRef, useState } from 'react';

import { type Category, createCategory } from '../api/categories';
import { createExpense } from '../api/expenses';
import { ApiError, errorMessage } from '../api/http';
import { type ReceiptDraft, scanReceipt } from '../api/receipts';
import { createProductItem, createShopItem, type NamedItem } from '../api/refs';
import { buildPaths } from '../utils/categoryTree';
import { toIsoDate } from '../utils/periods';
import { ACCEPT_ATTRIBUTE, decodeQr, isReceiptQr, MAX_FILE_BYTES, validateImageFile } from '../utils/qrScan';
import { cleanPlace, collapseSpaces, findByName, findShop, normalizeName } from '../utils/receiptMatch';
import { CategoryFormModal } from './CategoryFormModal';
import { CreatableSelect } from './CreatableSelect';

const MAX_NAME_LENGTH = 255;
const NO_EXCLUDED_IDS = new Set<number>();
const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB' });

type Stage = 'pick' | 'review';
type CategoryTarget = 'default' | number;

interface Row {
  key: number;
  include: boolean;
  name: string;
  productId: string | null;
  /** null — используется категория по умолчанию. */
  categoryId: string | null;
  cost: number | string;
  quantity: number | string;
}

export interface ScanSaved {
  count: number;
  /** Дата чека (yyyy-MM-dd), с которой созданы расходы. */
  date: string;
}

interface ScanReceiptModalProps {
  opened: boolean;
  categories: Category[];
  shops: NamedItem[];
  products: NamedItem[];
  onSaved: (result: ScanSaved) => void;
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

function lineSum(cost: number | string, quantity: number | string): number {
  const price = Number(cost);
  const count = Number(quantity);
  return Number.isFinite(price) && Number.isFinite(count) ? Math.round(price * count * 100) / 100 : 0;
}

function validateRow(row: Row, fallbackCategory: string | null) {
  return {
    product: row.productId === null ? 'Выберите или создайте товар' : null,
    category: (row.categoryId ?? fallbackCategory) === null ? 'Выберите категорию' : null,
    cost: row.cost === '' || Number(row.cost) < 0 ? 'Цена не меньше 0' : null,
    quantity: row.quantity === '' || Number(row.quantity) <= 0 ? 'Количество больше 0' : null,
  };
}

function scanErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.status) {
      case 400:
        return `Некорректный QR чека: ${error.message}`;
      case 404:
        return 'Чек не найден в сервисе проверки чеков. Проверьте QR-код или повторите позже.';
      case 429:
        return 'Превышено количество обращений по этому чеку. Повторите позже.';
      case 503:
        return 'Распознавание чеков не настроено на сервере (не задан токен).';
      case 502:
      case 504:
        return 'Сервис проверки чеков недоступен или не отвечает. Попробуйте позже.';
      default:
        return error.message;
    }
  }
  if (error instanceof TypeError) {
    return 'Нет связи с сервером. Проверьте, что backend запущен.';
  }
  return errorMessage(error);
}

/** Окно сканирования чека: QR читается в браузере, позиции проверяются, сопоставляются с товарами и сохраняются как расходы. */
export function ScanReceiptModal({
  opened,
  categories,
  shops,
  products,
  onSaved,
  onCategoryCreated,
  onShopCreated,
  onProductCreated,
  onClose,
}: ScanReceiptModalProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [stage, setStage] = useState<Stage>('pick');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showManual, setShowManual] = useState(false);
  const [manualQr, setManualQr] = useState('');
  const [draft, setDraft] = useState<ReceiptDraft | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [date, setDate] = useState('');
  const [shopId, setShopId] = useState<string | null>(null);
  const [defaultCategoryId, setDefaultCategoryId] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [rowErrors, setRowErrors] = useState<Record<number, string>>({});
  const [savedKeys, setSavedKeys] = useState<Set<number>>(new Set());
  const [categoryDraft, setCategoryDraft] = useState<{ target: CategoryTarget; name: string } | null>(null);

  useEffect(() => {
    if (opened) {
      setStage('pick');
      setBusy(null);
      setError(null);
      setShowManual(false);
      setManualQr('');
      setDraft(null);
      setRows([]);
      setDate('');
      setShopId(null);
      setDefaultCategoryId(null);
      setTouched(false);
      setSaving(false);
      setCreating(false);
      setNotice(null);
      setRowErrors({});
      setSavedKeys(new Set());
      setCategoryDraft(null);
    }
  }, [opened]);

  const category = useMemo(() => {
    const paths = buildPaths(categories);
    const options = categories.map((item) => ({ value: String(item.id), label: paths.get(item.id) ?? item.name }));
    options.sort((a, b) => a.label.localeCompare(b.label, 'ru'));
    return { options, names: new Map(categories.map((item) => [String(item.id), item.name])) };
  }, [categories]);
  const shop = useMemo(() => namedOptions(shops), [shops]);
  const product = useMemo(() => namedOptions(products), [products]);

  function updateRow(key: number, patch: Partial<Row>) {
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  }

  function setRowError(key: number, message: string | null) {
    setRowErrors((current) => {
      const next = { ...current };
      if (message === null) {
        delete next[key];
      } else {
        next[key] = message;
      }
      return next;
    });
  }

  function applyDraft(received: ReceiptDraft) {
    if (received.items.length === 0) {
      setError('В чеке нет позиций');
      return;
    }
    const matchedShop = findShop(shops, received);
    setDraft(received);
    setDate(received.dateTime ? received.dateTime.slice(0, 10) : toIsoDate(new Date()));
    setShopId(matchedShop ? String(matchedShop.id) : null);
    setDefaultCategoryId(null);
    setRows(
      received.items.map((item, index) => {
        const matched = findByName(products, item.name);
        return {
          key: index,
          include: true,
          name: item.name,
          productId: matched ? String(matched.id) : null,
          categoryId: null,
          cost: item.price,
          quantity: item.quantity,
        };
      }),
    );
    setTouched(false);
    setRowErrors({});
    setSavedKeys(new Set());
    setNotice(null);
    setStage('review');
  }

  async function loadReceipt(qr: string) {
    setBusy('Запрашиваю данные чека…');
    try {
      applyDraft(await scanReceipt(qr));
    } catch (caught: unknown) {
      setError(scanErrorMessage(caught));
      setShowManual(true);
    }
  }

  async function processFile(file: File) {
    setError(null);
    const problem = validateImageFile(file);
    if (problem !== null) {
      setError(problem);
      return;
    }
    setBusy('Ищу QR-код на изображении…');
    try {
      const qr = await decodeQr(file);
      if (qr === null) {
        setError(
          'QR-код на изображении не найден. Переснимите чек ближе и ровнее, чтобы QR был резким и целиком в кадре, или введите строку QR вручную.',
        );
        setShowManual(true);
      } else if (!isReceiptQr(qr)) {
        setError('На изображении есть QR-код, но это не QR кассового чека.');
        setShowManual(true);
      } else {
        await loadReceipt(qr);
      }
    } catch (caught: unknown) {
      setError(errorMessage(caught));
    } finally {
      setBusy(null);
    }
  }

  async function processManual() {
    setError(null);
    const qr = manualQr.trim();
    if (!isReceiptQr(qr)) {
      setError('Строка QR должна содержать параметры t, s, fn, i и fp, например t=20261118T1745&s=995.94&fn=...&i=...&fp=...&n=1');
      return;
    }
    try {
      await loadReceipt(qr);
    } finally {
      setBusy(null);
    }
  }

  async function createProductForRow(key: number, rawName: string) {
    const name = collapseSpaces(rawName).slice(0, MAX_NAME_LENGTH);
    if (name === '') {
      setRowError(key, 'Название товара не может быть пустым');
      return;
    }
    setRowError(key, null);
    try {
      const existing = findByName(products, name);
      const item = existing ?? (await createProductItem(name));
      if (!existing) {
        onProductCreated(item);
      }
      updateRow(key, { productId: String(item.id) });
    } catch (caught: unknown) {
      setRowError(key, `Не удалось создать товар: ${errorMessage(caught)}`);
    }
  }

  async function createMissingProducts() {
    setCreating(true);
    setNotice(null);
    const created = new Map<string, NamedItem>();
    const assigned = new Map<number, string>();
    const failures: string[] = [];
    for (const row of rows) {
      if (!row.include || row.productId !== null || savedKeys.has(row.key)) {
        continue;
      }
      const name = collapseSpaces(row.name).slice(0, MAX_NAME_LENGTH);
      const cacheKey = normalizeName(name);
      let item = created.get(cacheKey) ?? findByName(products, name);
      if (!item) {
        try {
          item = name === '' ? undefined : await createProductItem(name);
        } catch (caught: unknown) {
          failures.push(`${name}: ${errorMessage(caught)}`);
          continue;
        }
        if (!item) {
          failures.push('Пустое название товара');
          continue;
        }
        created.set(cacheKey, item);
        onProductCreated(item);
      }
      assigned.set(row.key, String(item.id));
    }
    setRows((current) =>
      current.map((row) => (assigned.has(row.key) ? { ...row, productId: assigned.get(row.key) ?? null } : row)),
    );
    if (failures.length > 0) {
      setNotice(`Не удалось создать товары: ${failures.join('; ')}`);
    }
    setCreating(false);
  }

  async function createShopNamed(rawName: string) {
    const name = collapseSpaces(rawName).slice(0, MAX_NAME_LENGTH);
    if (name === '') {
      setNotice('Не удалось создать магазин: пустое название');
      return;
    }
    setNotice(null);
    try {
      const existing = findByName(shops, name);
      const item = existing ?? (await createShopItem(name));
      if (!existing) {
        onShopCreated(item);
      }
      setShopId(String(item.id));
    } catch (caught: unknown) {
      setNotice(`Не удалось создать магазин: ${errorMessage(caught)}`);
    }
  }

  async function handleCategorySubmit(name: string, parentId: number | null) {
    const created = await createCategory(name, parentId);
    onCategoryCreated(created);
    if (categoryDraft?.target === 'default') {
      setDefaultCategoryId(String(created.id));
    } else if (categoryDraft) {
      updateRow(categoryDraft.target, { categoryId: String(created.id) });
    }
    setCategoryDraft(null);
  }

  const savedCount = savedKeys.size;
  const activeRows = rows.filter((row) => row.include && !savedKeys.has(row.key));
  const includedRows = rows.filter((row) => row.include);
  const selectedSum = includedRows.reduce((sum, row) => sum + lineSum(row.cost, row.quantity), 0);
  const dateValid = /^\d{4}-\d{2}-\d{2}$/.test(date);
  const rowsValid = activeRows.every((row) =>
    Object.values(validateRow(row, defaultCategoryId)).every((problem) => problem === null),
  );
  const missingProducts = activeRows.filter((row) => row.productId === null).length;
  const placeSuggestion = draft?.place ? cleanPlace(draft.place) : '';
  const allIncluded = rows.length > 0 && rows.every((row) => row.include || savedKeys.has(row.key));
  const someIncluded = rows.some((row) => row.include) && !allIncluded;
  const failedCount = Object.keys(rowErrors).length;

  function toggleAll() {
    setRows((current) =>
      current.map((row) => (savedKeys.has(row.key) ? row : { ...row, include: !allIncluded })),
    );
  }

  function handleClose() {
    if (savedCount > 0) {
      onSaved({ count: savedCount, date });
    }
    onClose();
  }

  async function handleSave() {
    setTouched(true);
    if (!dateValid || activeRows.length === 0 || !rowsValid) {
      return;
    }
    setSaving(true);
    setRowErrors({});
    const failed: Record<number, string> = {};
    const done: number[] = [];
    for (const row of activeRows) {
      try {
        await createExpense({
          date,
          description: null,
          categoryId: Number(row.categoryId ?? defaultCategoryId),
          shopId: shopId === null ? null : Number(shopId),
          productId: Number(row.productId),
          cost: Number(row.cost),
          quantity: Number(row.quantity),
        });
        done.push(row.key);
      } catch (caught: unknown) {
        failed[row.key] = errorMessage(caught);
      }
    }
    setSavedKeys((current) => new Set([...current, ...done]));
    setRowErrors(failed);
    setSaving(false);
    if (Object.keys(failed).length === 0) {
      onSaved({ count: savedCount + done.length, date });
      onClose();
    }
  }

  function renderPick() {
    return (
      <Stack>
        <Text size="sm" c="dimmed">
          Загрузите фото или скриншот чека с QR-кодом (JPG или PNG, до {MAX_FILE_BYTES / (1024 * 1024)} МБ). На телефоне
          можно сразу сфотографировать чек.
        </Text>
        <input
          ref={fileInput}
          type="file"
          accept={ACCEPT_ATTRIBUTE}
          style={{ display: 'none' }}
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = '';
            if (file) {
              void processFile(file);
            }
          }}
        />
        <Group>
          <Button onClick={() => fileInput.current?.click()} disabled={busy !== null}>
            Выбрать изображение
          </Button>
          {busy && (
            <Group gap="xs">
              <Loader size="xs" />
              <Text size="sm">{busy}</Text>
            </Group>
          )}
        </Group>
        {error && (
          <Alert color="red" title="Не удалось распознать чек">
            {error}
          </Alert>
        )}
        {showManual ? (
          <Group align="flex-end">
            <TextInput
              style={{ flex: 1 }}
              label="Строка QR"
              placeholder="t=20261118T1745&s=995.94&fn=...&i=...&fp=...&n=1"
              value={manualQr}
              onChange={(event) => setManualQr(event.currentTarget.value)}
              disabled={busy !== null}
            />
            <Button onClick={() => void processManual()} disabled={busy !== null || manualQr.trim() === ''}>
              Распознать
            </Button>
          </Group>
        ) : (
          <Group>
            <Button variant="subtle" size="compact-sm" onClick={() => setShowManual(true)}>
              Ввести строку QR вручную
            </Button>
          </Group>
        )}
      </Stack>
    );
  }

  function renderReview() {
    const showErrors = touched;
    return (
      <Stack>
        {draft?.warning && (
          <Alert color="orange" variant="filled" title="Сумма позиций не совпадает с итогом чека">
            {draft.warning}. Проверьте цены и количество.
          </Alert>
        )}
        {notice && (
          <Alert color="red" withCloseButton onClose={() => setNotice(null)}>
            {notice}
          </Alert>
        )}
        <Group grow align="flex-start">
          <TextInput
            type="date"
            label="Дата"
            value={date}
            onChange={(event) => setDate(event.currentTarget.value)}
            error={showErrors && !dateValid ? 'Укажите дату' : null}
            disabled={saving || savedCount > 0}
          />
          <Stack gap={4}>
            <CreatableSelect
              label="Магазин"
              placeholder="Не указан"
              options={shop.options}
              names={shop.names}
              value={shopId}
              onChange={setShopId}
              onCreate={(name) => void createShopNamed(name)}
              clearable
            />
            {shopId === null && placeSuggestion !== '' && (
              <Button
                variant="subtle"
                size="compact-xs"
                onClick={() => void createShopNamed(placeSuggestion)}
                style={{ alignSelf: 'flex-start' }}
              >
                Создать магазин «{placeSuggestion}»
              </Button>
            )}
          </Stack>
          <CreatableSelect
            label="Категория по умолчанию"
            placeholder="Выберите или создайте категорию"
            options={category.options}
            names={category.names}
            value={defaultCategoryId}
            onChange={setDefaultCategoryId}
            onCreate={(name) => setCategoryDraft({ target: 'default', name })}
            clearable
          />
        </Group>

        <Table.ScrollContainer minWidth={980}>
          <Table withTableBorder verticalSpacing="xs">
            <Table.Thead>
              <Table.Tr>
                <Table.Th w={48}>
                  <Checkbox
                    aria-label="Добавить все позиции"
                    checked={allIncluded}
                    indeterminate={someIncluded}
                    disabled={saving}
                    onChange={toggleAll}
                  />
                </Table.Th>
                <Table.Th>Товар</Table.Th>
                <Table.Th>Категория</Table.Th>
                <Table.Th ta="right">Цена</Table.Th>
                <Table.Th ta="right">Количество</Table.Th>
                <Table.Th ta="right">Сумма</Table.Th>
                <Table.Th>Статус</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {rows.map((row) => {
                const saved = savedKeys.has(row.key);
                const active = row.include && !saved;
                const problems = validateRow(row, defaultCategoryId);
                const shown = (problem: string | null) => (showErrors && active ? problem : null);
                return (
                  <Table.Tr key={row.key} style={{ opacity: saved || !row.include ? 0.6 : 1 }}>
                    <Table.Td>
                      <Checkbox
                        aria-label={`Добавить «${row.name}»`}
                        checked={row.include || saved}
                        disabled={saved || saving}
                        onChange={(event) => updateRow(row.key, { include: event.currentTarget.checked })}
                      />
                    </Table.Td>
                    <Table.Td miw={260}>
                      <CreatableSelect
                        label=""
                        ariaLabel={`Товар для «${row.name}»`}
                        size="xs"
                        placeholder="Выберите или создайте товар"
                        options={product.options}
                        names={product.names}
                        value={row.productId}
                        onChange={(value) => updateRow(row.key, { productId: value })}
                        onCreate={(name) => void createProductForRow(row.key, name)}
                        error={shown(problems.product)}
                      />
                      <Text size="xs" c="dimmed" lineClamp={2} mt={2}>
                        В чеке: {row.name}
                      </Text>
                      {row.productId === null && !saved && (
                        <Button
                          variant="subtle"
                          size="compact-xs"
                          disabled={saving || creating}
                          onClick={() => void createProductForRow(row.key, row.name)}
                        >
                          Создать товар из чека
                        </Button>
                      )}
                    </Table.Td>
                    <Table.Td miw={220}>
                      <CreatableSelect
                        label=""
                        ariaLabel={`Категория для «${row.name}»`}
                        size="xs"
                        placeholder={defaultCategoryId === null ? 'Выберите категорию' : 'По умолчанию'}
                        options={category.options}
                        names={category.names}
                        value={row.categoryId}
                        onChange={(value) => updateRow(row.key, { categoryId: value })}
                        onCreate={(name) => setCategoryDraft({ target: row.key, name })}
                        error={shown(problems.category)}
                        clearable
                      />
                    </Table.Td>
                    <Table.Td>
                      <NumberInput
                        aria-label={`Цена «${row.name}»`}
                        size="xs"
                        w={100}
                        value={row.cost}
                        onChange={(value) => updateRow(row.key, { cost: value })}
                        error={shown(problems.cost)}
                        min={0}
                        decimalScale={2}
                        allowNegative={false}
                        hideControls
                        disabled={saved}
                      />
                    </Table.Td>
                    <Table.Td>
                      <NumberInput
                        aria-label={`Количество «${row.name}»`}
                        size="xs"
                        w={90}
                        value={row.quantity}
                        onChange={(value) => updateRow(row.key, { quantity: value })}
                        error={shown(problems.quantity)}
                        min={0}
                        decimalScale={3}
                        allowNegative={false}
                        hideControls
                        disabled={saved}
                      />
                    </Table.Td>
                    <Table.Td ta="right">{money.format(lineSum(row.cost, row.quantity))}</Table.Td>
                    <Table.Td>
                      {saved && <Badge color="green">Добавлено</Badge>}
                      {rowErrors[row.key] && (
                        <Text size="xs" c="red">
                          {rowErrors[row.key]}
                        </Text>
                      )}
                    </Table.Td>
                  </Table.Tr>
                );
              })}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>

        <Group justify="space-between">
          <Group gap="xs">
            <Text size="sm" c="dimmed">
              Выбрано: {includedRows.length} из {rows.length}, сумма
            </Text>
            <Text fw={700}>{money.format(selectedSum)}</Text>
            {draft?.total != null && (
              <Text size="sm" c="dimmed">
                (итог чека {money.format(draft.total)})
              </Text>
            )}
          </Group>
          {missingProducts > 0 && (
            <Button
              variant="light"
              size="compact-sm"
              loading={creating}
              disabled={saving}
              onClick={() => void createMissingProducts()}
            >
              Создать все новые товары ({missingProducts})
            </Button>
          )}
        </Group>

        {failedCount > 0 && (
          <Alert color="red" title="Часть расходов не добавлена">
            Не добавлено позиций: {failedCount}. Исправьте их и нажмите «Добавить выбранные» ещё раз: уже добавленные
            повторно не создаются.
          </Alert>
        )}

        <Group justify="flex-end">
          {savedCount === 0 && (
            <Button variant="default" onClick={() => setStage('pick')} disabled={saving}>
              Другой чек
            </Button>
          )}
          <Button variant="default" onClick={handleClose} disabled={saving}>
            {savedCount > 0 ? 'Закрыть' : 'Отменить'}
          </Button>
          <Button onClick={() => void handleSave()} loading={saving} disabled={activeRows.length === 0}>
            Добавить выбранные ({activeRows.length})
          </Button>
        </Group>
      </Stack>
    );
  }

  return (
    <>
      <Modal
        opened={opened}
        onClose={handleClose}
        title={stage === 'pick' ? 'Сканирование чека' : 'Проверка чека'}
        size={1100}
        centered
        closeOnClickOutside={!saving && busy === null}
        closeOnEscape={categoryDraft === null && !saving}
      >
        {stage === 'pick' ? renderPick() : renderReview()}
      </Modal>
      <CategoryFormModal
        opened={categoryDraft !== null}
        title="Новая категория"
        initialName={categoryDraft?.name ?? ''}
        initialParentId={null}
        categories={categories}
        excludedIds={NO_EXCLUDED_IDS}
        onSubmit={handleCategorySubmit}
        onClose={() => setCategoryDraft(null)}
      />
    </>
  );
}
