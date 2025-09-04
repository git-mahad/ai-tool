import React from 'react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error, info) {
    if (this.props.onError) this.props.onError(error, info);
  }
  render() {
    if (this.state.hasError) {
      return this.props.fallback || <div className="flex flex-col items-center justify-center min-h-screen"><h1 className="text-2xl font-bold text-red-600">Something went wrong.</h1></div>;
    }
    return this.props.children;
  }
}
