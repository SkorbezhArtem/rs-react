import { Component, useState, type ErrorInfo, type ReactNode } from 'react';
import styles from './ErrorBoundary.module.css';

export interface ErrorBoundaryProps {
  children: ReactNode;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Results render error:', error, errorInfo);
  }

  handleRetry = (): void => {
    this.setState({ hasError: false });
    this.props.onReset?.();
  };

  override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <section className={styles.fallback} aria-label="Results error">
          <p className={styles.fallbackMessage} role="alert">
            Something went wrong while rendering weather results.
          </p>
          <button className={styles.retryButton} type="button" onClick={this.handleRetry}>
            Retry
          </button>
        </section>
      );
    }

    return this.props.children;
  }
}

export function RenderErrorTrigger() {
  const [shouldThrow, setShouldThrow] = useState(false);

  if (shouldThrow) {
    throw new Error('Test render error triggered by user');
  }

  return (
    <button className={styles.triggerButton} type="button" onClick={() => setShouldThrow(true)}>
      Trigger render error
    </button>
  );
}
