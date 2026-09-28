'use client';
import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import Link from 'next/link';
import { Button } from './Button';
interface ErrorBoundaryProps {
    children: ReactNode;
    fallback?: ReactNode;
}
interface ErrorBoundaryState {
    hasError: boolean;
    error: Error | null;
}
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
    constructor(props: ErrorBoundaryProps) {
        super(props);
        this.state = { hasError: false, error: null };
    }
    static getDerivedStateFromError(error: Error): ErrorBoundaryState {
        return { hasError: true, error };
    }
    componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error('Error caught by boundary:', error, errorInfo);
    }
    handleReset = () => {
        this.setState({ hasError: false, error: null });
    };
    render() {
        if (this.state.hasError) {
            if (this.props.fallback) {
                return this.props.fallback;
            }
            return (<div className="min-h-[400px] flex items-center justify-center p-8">
          <div className="text-center max-w-md">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-8 h-8 text-red-600"/>
            </div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              Something went wrong
            </h2>
            <p className="text-gray-600 mb-6">
              We encountered an unexpected error. Please try again or return to the dashboard.
            </p>
            {process.env.NODE_ENV === 'development' && this.state.error && (<details className="mb-6 text-left bg-gray-100 rounded-lg p-4">
                <summary className="text-sm font-medium text-gray-700 cursor-pointer">
                  Error details
                </summary>
                <pre className="mt-2 text-xs text-red-600 overflow-auto">
                  {this.state.error.message}
                  {'\n\n'}
                  {this.state.error.stack}
                </pre>
              </details>)}
            <div className="flex items-center justify-center gap-3">
              <Button variant="outline" onClick={this.handleReset} className="gap-2">
                <RefreshCw className="w-4 h-4"/>
                Try Again
              </Button>
              <Link href="/dashboard">
                <Button className="gap-2">
                  <Home className="w-4 h-4"/>
                  Go to Dashboard
                </Button>
              </Link>
            </div>
          </div>
        </div>);
        }
        return this.props.children;
    }
}
export function useErrorHandler() {
    const handleError = (error: unknown, fallbackMessage = 'An error occurred') => {
        console.error('Error:', error);
        if (error instanceof Error) {
            return error.message;
        }
        if (typeof error === 'string') {
            return error;
        }
        return fallbackMessage;
    };
    return { handleError };
}
interface ErrorMessageProps {
    error: string | null;
    onDismiss?: () => void;
}
export function ErrorMessage({ error, onDismiss }: ErrorMessageProps) {
    if (!error)
        return null;
    return (<div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800">
      <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5"/>
      <div className="flex-1">
        <p className="text-sm">{error}</p>
      </div>
      {onDismiss && (<button onClick={onDismiss} className="text-red-600 hover:text-red-800 transition-colors">
          <span className="sr-only">Dismiss</span>
          ×
        </button>)}
    </div>);
}
interface EmptyStateProps {
    icon?: ReactNode;
    title: string;
    description?: string;
    action?: {
        label: string;
        href?: string;
        onClick?: () => void;
    };
}
export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
    return (<div className="text-center py-12 px-4">
      {icon && (<div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
          {icon}
        </div>)}
      <h3 className="text-lg font-medium text-gray-900 mb-2">{title}</h3>
      {description && (<p className="text-gray-500 mb-6 max-w-md mx-auto">{description}</p>)}
      {action && (action.href ? (<Link href={action.href}>
            <Button>{action.label}</Button>
          </Link>) : (<Button onClick={action.onClick}>{action.label}</Button>))}
    </div>);
}
