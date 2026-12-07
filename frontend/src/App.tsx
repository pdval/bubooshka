import { Route, Routes } from 'react-router';

import { Layout } from './components/Layout';
import { CategoriesPage } from './pages/CategoriesPage';
import { DashboardPage } from './pages/DashboardPage';
import { DiagramsPage } from './pages/DiagramsPage';
import { ExpensesPage } from './pages/ExpensesPage';
import { PlaceholderPage } from './pages/PlaceholderPage';
import { ProductsPage } from './pages/ProductsPage';
import { ShopsPage } from './pages/ShopsPage';

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<DashboardPage />} />
        <Route path="expenses" element={<ExpensesPage />} />
        <Route path="products" element={<ProductsPage />} />
        <Route path="categories" element={<CategoriesPage />} />
        <Route path="shops" element={<ShopsPage />} />
        <Route path="diagrams" element={<DiagramsPage />} />
        <Route path="*" element={<PlaceholderPage title="Страница не найдена" />} />
      </Route>
    </Routes>
  );
}
