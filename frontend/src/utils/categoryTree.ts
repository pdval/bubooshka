import type { Category } from '../api/categories';
import type { SortDirection } from '../api/shops';

export interface CategoryNode {
  category: Category;
  children: CategoryNode[];
}

export interface TreeRow {
  category: Category;
  depth: number;
  hasChildren: boolean;
}

const collator = new Intl.Collator('ru', { sensitivity: 'base', numeric: true });

function sortNodes(nodes: CategoryNode[], direction: SortDirection) {
  const sign = direction === 'asc' ? 1 : -1;
  nodes.sort((a, b) => collator.compare(a.category.name, b.category.name) * sign);
  nodes.forEach((node) => sortNodes(node.children, direction));
}

/** Дерево категорий: корни — без родителя (или с неизвестным родителем), узлы отсортированы по наименованию на каждом уровне. */
export function buildTree(categories: Category[], direction: SortDirection): CategoryNode[] {
  const nodes = new Map<number, CategoryNode>(categories.map((category) => [category.id, { category, children: [] }]));
  const roots: CategoryNode[] = [];
  for (const node of nodes.values()) {
    const parent = node.category.parentId === null ? undefined : nodes.get(node.category.parentId);
    if (parent) {
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  }
  sortNodes(roots, direction);
  return roots;
}

/** Плоский список видимых строк: потомки свёрнутых узлов пропускаются. */
export function flattenVisible(
  nodes: CategoryNode[],
  collapsed: Set<number>,
  depth = 0,
  rows: TreeRow[] = [],
): TreeRow[] {
  for (const node of nodes) {
    const hasChildren = node.children.length > 0;
    rows.push({ category: node.category, depth, hasChildren });
    if (hasChildren && !collapsed.has(node.category.id)) {
      flattenVisible(node.children, collapsed, depth + 1, rows);
    }
  }
  return rows;
}

/** Идентификаторы категории и всех её потомков. */
export function collectSubtreeIds(categories: Category[], id: number): Set<number> {
  const childrenByParent = new Map<number, number[]>();
  for (const category of categories) {
    if (category.parentId !== null) {
      const siblings = childrenByParent.get(category.parentId) ?? [];
      siblings.push(category.id);
      childrenByParent.set(category.parentId, siblings);
    }
  }
  const result = new Set<number>([id]);
  const queue = [id];
  while (queue.length > 0) {
    const current = queue.pop() as number;
    for (const childId of childrenByParent.get(current) ?? []) {
      if (!result.has(childId)) {
        result.add(childId);
        queue.push(childId);
      }
    }
  }
  return result;
}

/** Полный путь категории: «Продукты / Молочные». */
export function buildPaths(categories: Category[]): Map<number, string> {
  const byId = new Map(categories.map((category) => [category.id, category]));
  const paths = new Map<number, string>();
  for (const category of categories) {
    const names = [category.name];
    let parentId = category.parentId;
    let guard = categories.length;
    while (parentId !== null && guard > 0) {
      const parent = byId.get(parentId);
      if (!parent) {
        break;
      }
      names.unshift(parent.name);
      parentId = parent.parentId;
      guard -= 1;
    }
    paths.set(category.id, names.join(' / '));
  }
  return paths;
}
