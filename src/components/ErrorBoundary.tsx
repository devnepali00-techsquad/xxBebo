import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Application error caught by ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#08080A] text-[#F4F2EC] flex items-center justify-center p-6">
          <div className="max-w-lg w-full border border-[#F4F2EC]/15 bg-[#101014] p-8 text-center">
            <h1 className="font-display text-3xl text-[#F4F2EC]">
              Something went wrong
            </h1>
            <p className="mt-3 text-sm text-[#9E9B93] leading-relaxed">
              The interface encountered an unexpected issue. Please refresh the
              page to restore your session.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 px-6 py-2.5 text-xs font-medium tracking-[0.08em] text-[#08080A] bg-[#F4F2EC] hover:bg-[#C9AE82] transition-colors cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
