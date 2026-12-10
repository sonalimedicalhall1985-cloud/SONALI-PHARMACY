import React from 'react';
import type { AppLanguage } from '../types';
import { translate } from '../locales';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  language: AppLanguage;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Unexpected application error',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary caught:', error);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const { language } = this.props;
    const isBn = language === 'bn';

    return (
      <div className="min-h-screen bg-app-bg text-app-text flex items-center justify-center p-4">
        <div className="w-full max-w-md app-card p-6 space-y-4">
          <h1 className="text-lg font-bold text-app-text">
            {translate(language, 'brandFullName')}
          </h1>
          <p className="text-sm font-medium text-app-danger">
            {isBn
              ? 'সিস্টেমে একটি অপ্রত্যাশিত ত্রুটি হয়েছে। অনুগ্রহ করে পৃষ্ঠাটি রিলোড করুন।'
              : 'An unexpected error occurred. Please reload the workspace.'}
          </p>
          <p className="text-xs font-mono text-app-muted break-words bg-app-subtle p-3 rounded-[12px] border border-app-border">
            {this.state.errorMessage}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="w-full min-h-12 rounded-[12px] bg-app-accent hover:opacity-95 text-app-on-accent font-semibold text-sm transition-all duration-150 cursor-pointer"
          >
            {isBn ? 'পুনরায় লোড করুন' : 'Reload Workspace'}
          </button>
        </div>
      </div>
    );
  }
}
