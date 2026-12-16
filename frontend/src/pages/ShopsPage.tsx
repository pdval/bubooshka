import { Alert, Button, Checkbox, Group, List, Loader, Pagination, Table, Text, Title, UnstyledButton } from '@mantine/core';
import { useEffect, useState } from 'react';

import { ApiError, errorMessage } from '../api/http';
import {
  createShop,
  deleteShop,
  fetchShops,
  updateShop,
  type Shop,
  type ShopPage,
  type SortDirection,
} from '../api/shops';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { ShopFormModal } from '../components/ShopFormModal';
import { ROW_STYLE, rowDoubleClick } from '../utils/rowDoubleClick';

const PAGE_SIZE = 20;

type ModalState =
  | { kind: 'none' }
  | { kind: 'add' }
  | { kind: 'edit'; shop: Shop }
  | { kind: 'delete'; shops: Shop[] };

const NO_MODAL: ModalState = { kind: 'none' };

/** Страница «Магазины»: таблица с выбором строк, сортировкой, пейджингом, добавлением, правкой и удалением. */
export function ShopsPage() {
  const [data, setData] = useState<ShopPage | null>(null);
  const [page, setPage] = useState(0);
  const [direction, setDirection] = useState<SortDirection>('asc');
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [modal, setModal] = useState<ModalState>(NO_MODAL);
  const [failures, setFailures] = useState<string[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError(null);
    fetchShops(page, PAGE_SIZE, direction, controller.signal)
      .then((result) => {
        if (result.content.length === 0 && page > 0) {
          setPage(Math.max(0, result.page.totalPages - 1));
          return;
        }
        setData(result);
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
  }, [page, direction, reloadKey]);

  const rows = data?.content ?? [];
  const selectedShops = rows.filter((shop) => selected.has(shop.id));
  const allSelected = rows.length > 0 && selectedShops.length === rows.length;
  const someSelected = selectedShops.length > 0 && !allSelected;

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
    setSelected(allSelected ? new Set() : new Set(rows.map((shop) => shop.id)));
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

  async function handleSave(name: string) {
    if (modal.kind === 'add') {
      await createShop(name);
    } else if (modal.kind === 'edit') {
      await updateShop(modal.shop.id, name);
    }
    setModal(NO_MODAL);
    setFailures([]);
    reload();
  }

  async function handleDelete(shops: Shop[]) {
    const failed: string[] = [];
    for (const shop of shops) {
      try {
        await deleteShop(shop.id);
      } catch (error: unknown) {
        const reason =
          error instanceof ApiError && error.status === 409 ? 'используется в расходах' : errorMessage(error);
        failed.push(`«${shop.name}»: ${reason}`);
      }
    }
    setModal(NO_MODAL);
    setSelected(new Set());
    setFailures(failed);
    reload();
  }

  const canEdit = selectedShops.length === 1;
  const canDelete = selectedShops.length >= 1;

  return (
    <>
      <Title order={2} mb="md">
        Магазины
      </Title>

      <Group mb="md">
        <Button onClick={() => setModal({ kind: 'add' })}>Добавить</Button>
        <Button variant="default" disabled={!canEdit} onClick={() => setModal({ kind: 'edit', shop: selectedShops[0] })}>
          Редактировать
        </Button>
        <Button color="red" variant="light" disabled={!canDelete} onClick={() => setModal({ kind: 'delete', shops: selectedShops })}>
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
        <Alert color="red" title="Не удалось загрузить магазины" mb="md">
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
          {rows.map((shop) => (
            <Table.Tr
              key={shop.id}
              bg={selected.has(shop.id) ? 'var(--mantine-color-blue-light)' : undefined}
              style={ROW_STYLE}
              onDoubleClick={rowDoubleClick(() => setModal({ kind: 'edit', shop }))}
            >
              <Table.Td>
                <Checkbox
                  aria-label={`Выбрать ${shop.name}`}
                  checked={selected.has(shop.id)}
                  onChange={() => toggleRow(shop.id)}
                />
              </Table.Td>
              <Table.Td>{shop.name}</Table.Td>
            </Table.Tr>
          ))}
          {!loading && !loadError && rows.length === 0 && (
            <Table.Tr>
              <Table.Td colSpan={2}>
                <Text c="dimmed">Магазинов пока нет</Text>
              </Table.Td>
            </Table.Tr>
          )}
        </Table.Tbody>
      </Table>

      <Group justify="space-between" mt="md">
        <Group gap="xs">
          {loading && <Loader size="xs" />}
          {data && <Text size="sm" c="dimmed">Всего: {data.page.totalElements}</Text>}
        </Group>
        {data && data.page.totalPages > 1 && (
          <Pagination total={data.page.totalPages} value={page + 1} onChange={changePage} />
        )}
      </Group>

      <ShopFormModal
        opened={modal.kind === 'add' || modal.kind === 'edit'}
        title={modal.kind === 'edit' ? 'Редактирование магазина' : 'Новый магазин'}
        initialName={modal.kind === 'edit' ? modal.shop.name : ''}
        onSubmit={handleSave}
        onClose={() => setModal(NO_MODAL)}
      />
      <ConfirmDeleteModal
        opened={modal.kind === 'delete'}
        shops={modal.kind === 'delete' ? modal.shops : []}
        onConfirm={() => handleDelete(modal.kind === 'delete' ? modal.shops : [])}
        onClose={() => setModal(NO_MODAL)}
      />
    </>
  );
}
