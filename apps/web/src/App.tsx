import { createBrowserRouter, Navigate, RouterProvider } from 'react-router';

import { AppProviders } from './providers';
import { AppLayout } from './routes/AppLayout';
import { CollectionPage } from './routes/CollectionPage';
import { GarmentEditPage } from './routes/GarmentEditPage';
import { GarmentNewPage } from './routes/GarmentNewPage';
import { GarmentPage } from './routes/GarmentPage';
import { HomePage } from './routes/HomePage';
import { InventoryPage } from './routes/InventoryPage';
import { LoginPage } from './routes/LoginPage';
import { OnboardingPage } from './routes/OnboardingPage';
import { OutfitPage } from './routes/OutfitPage';
import { OutfitsPage } from './routes/OutfitsPage';
import { ProfilePage } from './routes/ProfilePage';
import { StudioPage } from './routes/StudioPage';
import { TripFormPage } from './routes/TripFormPage';
import { TripPage } from './routes/TripPage';
import { TripsPage } from './routes/TripsPage';

// Real, shareable URLs mirroring the mobile routes (/home, /inventory, …).
const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    element: <AppLayout />,
    children: [
      { index: true, element: <Navigate to="/home" replace /> },
      { path: '/home', element: <HomePage /> },
      { path: '/inventory', element: <InventoryPage /> },
      { path: '/garment/new', element: <GarmentNewPage /> },
      { path: '/garment/:id', element: <GarmentPage /> },
      { path: '/garment/:id/edit', element: <GarmentEditPage /> },
      { path: '/collection/new', element: <CollectionPage /> },
      { path: '/collection/:id', element: <CollectionPage /> },
      { path: '/onboarding', element: <OnboardingPage /> },
      { path: '/outfits', element: <OutfitsPage /> },
      { path: '/outfit/:id', element: <OutfitPage /> },
      { path: '/studio', element: <StudioPage /> },
      { path: '/trips', element: <TripsPage /> },
      { path: '/trips/new', element: <TripFormPage /> },
      { path: '/trip/:id', element: <TripPage /> },
      { path: '/trip/:id/edit', element: <TripFormPage /> },
      { path: '/profile', element: <ProfilePage /> },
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
