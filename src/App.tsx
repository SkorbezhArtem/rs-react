import { RouterProvider } from '@tanstack/react-router';

import './index.css';
import { createAppRouter } from './router/router';

const defaultRouter = createAppRouter();

export function App() {
  return <RouterProvider router={defaultRouter} />;
}
