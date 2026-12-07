import { AppShell, Container, Group, Title } from '@mantine/core';
import { Link, NavLink, Outlet } from 'react-router';

import './Layout.css';

export const MENU_ITEMS = [
  { label: 'Расходы', to: '/expenses' },
  { label: 'Товары', to: '/products' },
  { label: 'Категории', to: '/categories' },
  { label: 'Магазины', to: '/shops' },
  { label: 'Диаграммы', to: '/diagrams' },
];

/** Общий каркас всех страниц: верхнее меню + область содержимого. */
export function Layout() {
  return (
    <AppShell header={{ height: 60 }} padding="md">
      <AppShell.Header>
        <Container size="xl" h="100%">
          <Group h="100%" gap="xl" wrap="nowrap">
            <Link to="/" className="logo-link">
              <Title order={3} c="blue">
                Бубушка
              </Title>
            </Link>
            <Group h="100%" gap="lg" wrap="nowrap" role="navigation" aria-label="Главное меню">
              {MENU_ITEMS.map((item) => (
                <NavLink key={item.to} to={item.to} className="menu-link">
                  {item.label}
                </NavLink>
              ))}
            </Group>
          </Group>
        </Container>
      </AppShell.Header>
      <AppShell.Main>
        <Container size="xl">
          <Outlet />
        </Container>
      </AppShell.Main>
    </AppShell>
  );
}
