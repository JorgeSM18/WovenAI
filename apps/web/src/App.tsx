import { createBrowserRouter, Navigate, RouterProvider } from 'react-router';

import { AppProviders } from './providers';
import { AppLayout } from './routes/AppLayout';
import { LoginPage } from './routes/LoginPage';
import { NotFoundPage, RootLayout, RouteError } from './routes/RootLayout';

// Real, shareable URLs mirroring the mobile routes (/home, /inventory, …). Each page is its
// own file, downloaded when it's opened.
const router = createBrowserRouter([
  {
    element: <RootLayout />,
    errorElement: <RouteError />,
    HydrateFallback: () => null,
    children: [
      { path: '/login', element: <LoginPage /> },
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <Navigate to="/home" replace /> },
          {
            path: '/home',
            lazy: async () => ({ Component: (await import('./routes/HomePage')).HomePage }),
          },
          {
            path: '/inventory',
            lazy: async () => ({
              Component: (await import('./routes/InventoryPage')).InventoryPage,
            }),
          },
          {
            path: '/garment/new',
            lazy: async () => ({
              Component: (await import('./routes/GarmentNewPage')).GarmentNewPage,
            }),
          },
          {
            path: '/garment/:id',
            lazy: async () => ({ Component: (await import('./routes/GarmentPage')).GarmentPage }),
          },
          {
            path: '/garment/:id/edit',
            lazy: async () => ({
              Component: (await import('./routes/GarmentEditPage')).GarmentEditPage,
            }),
          },
          {
            path: '/collection/new',
            lazy: async () => ({
              Component: (await import('./routes/CollectionPage')).CollectionPage,
            }),
          },
          {
            path: '/collection/:id',
            lazy: async () => ({
              Component: (await import('./routes/CollectionPage')).CollectionPage,
            }),
          },
          {
            path: '/onboarding',
            lazy: async () => ({
              Component: (await import('./routes/OnboardingPage')).OnboardingPage,
            }),
          },
          {
            path: '/outfits',
            lazy: async () => ({ Component: (await import('./routes/OutfitsPage')).OutfitsPage }),
          },
          {
            path: '/outfit/:id',
            lazy: async () => ({ Component: (await import('./routes/OutfitPage')).OutfitPage }),
          },
          {
            path: '/studio',
            lazy: async () => ({ Component: (await import('./routes/StudioPage')).StudioPage }),
          },
          {
            path: '/trips',
            lazy: async () => ({ Component: (await import('./routes/TripsPage')).TripsPage }),
          },
          {
            path: '/trips/new',
            lazy: async () => ({ Component: (await import('./routes/TripFormPage')).TripFormPage }),
          },
          {
            path: '/trip/:id',
            lazy: async () => ({ Component: (await import('./routes/TripPage')).TripPage }),
          },
          {
            path: '/trip/:id/edit',
            lazy: async () => ({ Component: (await import('./routes/TripFormPage')).TripFormPage }),
          },
          {
            path: '/profile',
            lazy: async () => ({ Component: (await import('./routes/ProfilePage')).ProfilePage }),
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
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
