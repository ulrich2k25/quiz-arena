'use client';

import {
  Component,
  type ReactNode,
  type ErrorInfo,
} from 'react';

interface ArenaErrorBoundaryProps {
  children: ReactNode;
  onFailure: () => void;
}

interface ArenaErrorBoundaryState {
  failed: boolean;
}

export class ArenaErrorBoundary extends Component<
  ArenaErrorBoundaryProps,
  ArenaErrorBoundaryState
> {
  state: ArenaErrorBoundaryState = {
    failed: false,
  };

  static getDerivedStateFromError():
    ArenaErrorBoundaryState {
    return { failed: true };
  }

  componentDidCatch(
    error: Error,
    info: ErrorInfo,
  ): void {
    console.warn(
      'Quiz Arena: switching to lightweight mode',
      error,
      info.componentStack,
    );

    this.props.onFailure();
  }

  render() {
    if (this.state.failed) {
      return null;
    }

    return this.props.children;
  }
}
