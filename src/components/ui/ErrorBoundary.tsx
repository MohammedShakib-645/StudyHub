import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected rendering error.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-8 max-w-lg mx-auto text-center space-y-3 my-12 surface-card rounded-2xl">
          <AlertTriangle className="h-9 w-9 text-amber-400 mx-auto" />
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Something went wrong in this view
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">{this.state.message}</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: '' })}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-blue-600 text-white text-xs font-medium"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Recover View
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
