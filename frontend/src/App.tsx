import { Route, Routes } from 'react-router';

import { Layout } from './components/Layout';
import { DashboardPage } from './pages/DashboardPage';
import { PlaceholderPage } from './pages/PlaceholderPage';

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<DashboardPage />} />
        <Route path="expenses" element={<PlaceholderPage title="Расходы" />} />
        <Route path="products" element={<PlaceholderPage title="Товары" />} />
        <Route path="categories" element={<PlaceholderPage title="Категории" />} />
        <Route path="shops" element={<PlaceholderPage title="Магазины" />} />
        <Route path="*" element={<PlaceholderPage title="Страница не найдена" />} />
      </Route>
    </Routes>
  );
}
