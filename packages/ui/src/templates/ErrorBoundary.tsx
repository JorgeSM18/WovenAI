import { Component, type ErrorInfo, type ReactNode } from 'react';

import { Button } from '../atoms/Button';
import { EmptyStateTemplate } from './EmptyStateTemplate';

type Props = { children: ReactNode; onError?: (error: Error, info: ErrorInfo) => void };

/** Catches render errors so the app shows a way out instead of a blank screen. */
export class ErrorBoundary extends Component<Props, { hasError: boolean }> {
  override state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    this.props.onError?.(error, info);
  }

  override render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <EmptyStateTemplate
        title="Algo ha fallado"
        description="Tus prendas y looks están a salvo. Vuelve a intentarlo."
        action={<Button label="Reintentar" onPress={() => this.setState({ hasError: false })} />}
      />
    );
  }
}
