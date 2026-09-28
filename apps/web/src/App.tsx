import { MAIN_NAV_ITEMS } from '@woven/ui';
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router';

import { AppProviders } from './providers';
import { AppLayout } from './routes/AppLayout';
import { ComingSoonPage } from './routes/ComingSoonPage';
import { GarmentPage } from './routes/GarmentPage';
import { HomePage } from './routes/HomePage';
import { InventoryPage } from './routes/InventoryPage';
import { LoginPage } from './routes/LoginPage';

// Real, shareable URLs mirroring the mobile routes (/home, /inventory, …).
const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    element: <AppLayout />,
    children: [
      { index: true, element: <Navigate to="/home" replace /> },
      { path: '/home', element: <HomePage /> },
      { path: '/inventory', element: <InventoryPage /> },
      { path: '/garment/:id', element: <GarmentPage /> },
      ...MAIN_NAV_ITEMS.filter((item) => item.key !== 'home' && item.key !== 'inventory').map(
        (item) => ({
          path: `/${item.key}`,
          element: <ComingSoonPage title={item.label} />,
        }),
      ),
      { path: '*', element: <Navigate to="/home" replace /> },
    ],
  },
]);

export function App() {
  return (
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  );
}
