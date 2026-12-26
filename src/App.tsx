import { RouterProvider } from '@tanstack/react-router';
import { ThemeProvider } from './context/ThemeContext';
import { router as defaultRouter } from './router/router';

type AppProps = {
  router?: typeof defaultRouter;
};

export const App = ({ router = defaultRouter }: AppProps) => {
  return (
    <ThemeProvider>
      <RouterProvider router={router} />
    </ThemeProvider>
  );
};
