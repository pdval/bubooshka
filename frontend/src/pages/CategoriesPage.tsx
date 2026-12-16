import {
  ActionIcon,
  Alert,
  Box,
  Button,
  Checkbox,
  Group,
  List,
  Loader,
  Pagination,
  Table,
  Text,
  Title,
  UnstyledButton,
} from '@mantine/core';
import { useEffect, useMemo, useState } from 'react';

import {
  type Category,
  createCategory,
  deleteCategory,
  fetchAllCategories,
  updateCategory,
} from '../api/categories';
import { ApiError, errorMessage } from '../api/http';
import type { SortDirection } from '../api/shops';
import { CategoryDeleteModal } from '../components/CategoryDeleteModal';
import { CategoryFormModal } from '../components/CategoryFormModal';
import { buildTree, collectSubtreeIds, flattenVisible, type TreeRow } from '../utils/categoryTree';
import { ROW_STYLE, rowDoubleClick } from '../utils/rowDoubleClick';

// Размер страницы — количество коренных категорий (со всеми их потомками)
const ROOTS_PER_PAGE = 20;
const INDENT_PX = 24;
const TOGGLE_SIZE_PX = 26;

type ModalState =
  | { kind: 'none' }
  | { kind: 'add'; parentId: number | null }
  | { kind: 'edit'; category: Category }
  | { kind: 'delete'; rows: TreeRow[] };

const NO_MODAL: ModalState = { kind: 'none' };
const NO_EXCLUDED = new Set<number>();

/** Страница «Категории»: дерево с выбором строк, сворачиванием, пейджингом, добавлением, правкой и удалением. */
export function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [page, setPage] = useState(0);
  const [direction, setDirection] = useState<SortDirection>('asc');
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [collapsed, setCollapsed] = useState<Set<number>>(new Set());
  const [modal, setModal] = useState<ModalState>(NO_MODAL);
  const [failures, setFailures] = useState<string[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError(null);
    fetchAllCategories(controller.signal)
      .then((result) => {
        setCategories(result);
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
  }, [reloadKey]);

  const roots = useMemo(() => buildTree(categories, direction), [categories, direction]);
  const totalPages = Math.max(1, Math.ceil(roots.length / ROOTS_PER_PAGE));
  const currentPage = Math.min(page, totalPages - 1);
  const rows = useMemo(
    () => flattenVisible(roots.slice(currentPage * ROOTS_PER_PAGE, (currentPage + 1) * ROOTS_PER_PAGE), collapsed),
    [roots, currentPage, collapsed],
  );

  const selectedRows = rows.filter((row) => selected.has(row.category.id));
  const allSelected = rows.length > 0 && selectedRows.length === rows.length;
  const someSelected = selectedRows.length > 0 && !allSelected;

  const excludedIds = useMemo(
    () => (modal.kind === 'edit' ? collectSubtreeIds(categories, modal.category.id) : NO_EXCLUDED),
    [modal, categories],
  );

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
    setSelected(allSelected ? new Set() : new Set(rows.map((row) => row.category.id)));
  }

  function toggleCollapsed(id: number) {
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  function changePage(value: number) {
    setSelected(new Set());
    setPage(value - 1);
  }

  function toggleSort() {
    setSelected(new Set());
    setPage(0);
    setDirection((current) => (current === 'asc' ? 'desc' : 'asc'));
  }

  async function handleSave(name: string, parentId: number | null) {
    if (modal.kind === 'add') {
      await createCategory(name, parentId);
    } else if (modal.kind === 'edit') {
      await updateCategory(modal.category.id, name, parentId);
    }
    if (parentId !== null) {
      setCollapsed((current) => {
        const next = new Set(current);
        next.delete(parentId);
        return next;
      });
    }
    setModal(NO_MODAL);
    setFailures([]);
    reload();
  }

  async function handleDelete(toDelete: TreeRow[]) {
    // Сначала самые глубокие, чтобы родитель мог удалиться вместе со выбранными потомками
    const ordered = [...toDelete].sort((a, b) => b.depth - a.depth);
    const failed: string[] = [];
    for (const row of ordered) {
      try {
        await deleteCategory(row.category.id);
      } catch (error: unknown) {
        const reason =
          error instanceof ApiError && error.status === 409
            ? 'есть вложенные категории или расходы'
            : errorMessage(error);
        failed.push(`«${row.category.name}»: ${reason}`);
      }
    }
    setModal(NO_MODAL);
    setSelected(new Set());
    setFailures(failed);
    reload();
  }

  const canEdit = selectedRows.length === 1;
  const canDelete = selectedRows.length >= 1;
  const defaultParentId = selectedRows.length === 1 ? selectedRows[0].category.id : null;

  return (
    <>
      <Title order={2} mb="md">
        Категории
      </Title>

      <Group mb="md">
        <Button onClick={() => setModal({ kind: 'add', parentId: defaultParentId })}>Добавить</Button>
        <Button
          variant="default"
          disabled={!canEdit}
          onClick={() => setModal({ kind: 'edit', category: selectedRows[0].category })}
        >
          Редактировать
        </Button>
        <Button color="red" variant="light" disabled={!canDelete} onClick={() => setModal({ kind: 'delete', rows: selectedRows })}>
          Удалить
        </Button>
      </Group>

      {failures.length > 0 && (
        <Alert color="red" title="Не удалось удалить" mb="md" withCloseButton onClose={() => setFailures([])}>
          <List size="sm">
            {failures.map((failure) => (
              <List.Item key={failure}>{failure}</List.Item>
            ))}
          </List>
        </Alert>
      )}

      {loadError && (
        <Alert color="red" title="Не удалось загрузить категории" mb="md">
          {loadError}
        </Alert>
      )}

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
            <Table.Th>
              <UnstyledButton onClick={toggleSort} fw={600} fz="sm">
                Наименование {direction === 'asc' ? '↑' : '↓'}
              </UnstyledButton>
            </Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {rows.map((row) => {
            const { category } = row;
            const isCollapsed = collapsed.has(category.id);
            return (
              <Table.Tr
                key={category.id}
                bg={selected.has(category.id) ? 'var(--mantine-color-blue-light)' : undefined}
                style={ROW_STYLE}
                onDoubleClick={rowDoubleClick(() => setModal({ kind: 'edit', category }))}
              >
                <Table.Td>
                  <Checkbox
                    aria-label={`Выбрать ${category.name}`}
                    checked={selected.has(category.id)}
                    onChange={() => toggleRow(category.id)}
                  />
                </Table.Td>
                <Table.Td>
                  <Group gap="xs" wrap="nowrap" pl={row.depth * INDENT_PX}>
                    {row.hasChildren ? (
                      <ActionIcon
                        variant="subtle"
                        color="gray"
                        size="sm"
                        aria-label={isCollapsed ? 'Развернуть' : 'Свернуть'}
                        aria-expanded={!isCollapsed}
                        onClick={() => toggleCollapsed(category.id)}
                      >
                        {isCollapsed ? '▸' : '▾'}
                      </ActionIcon>
                    ) : (
                      <Box w={TOGGLE_SIZE_PX} />
                    )}
                    <Text>{category.name}</Text>
                  </Group>
                </Table.Td>
              </Table.Tr>
            );
          })}
          {!loading && !loadError && rows.length === 0 && (
            <Table.Tr>
              <Table.Td colSpan={2}>
                <Text c="dimmed">Категорий пока нет</Text>
              </Table.Td>
            </Table.Tr>
          )}
        </Table.Tbody>
      </Table>

      <Group justify="space-between" mt="md">
        <Group gap="xs">
          {loading && <Loader size="xs" />}
          <Text size="sm" c="dimmed">
            Всего: {categories.length}
          </Text>
        </Group>
        {totalPages > 1 && <Pagination total={totalPages} value={currentPage + 1} onChange={changePage} />}
      </Group>

      <CategoryFormModal
        opened={modal.kind === 'add' || modal.kind === 'edit'}
        title={modal.kind === 'edit' ? 'Редактирование категории' : 'Новая категория'}
        initialName={modal.kind === 'edit' ? modal.category.name : ''}
        initialParentId={modal.kind === 'edit' ? modal.category.parentId : modal.kind === 'add' ? modal.parentId : null}
        categories={categories}
        excludedIds={excludedIds}
        onSubmit={handleSave}
        onClose={() => setModal(NO_MODAL)}
      />
      <CategoryDeleteModal
        opened={modal.kind === 'delete'}
        categories={modal.kind === 'delete' ? modal.rows.map((row) => row.category) : []}
        onConfirm={() => handleDelete(modal.kind === 'delete' ? modal.rows : [])}
        onClose={() => setModal(NO_MODAL)}
      />
    </>
  );
}
