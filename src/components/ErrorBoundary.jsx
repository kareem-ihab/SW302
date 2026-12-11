import { Component } from 'react';

// Error boundaries still have to be class components.
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error(error, info.componentStack);
  }

  retry = () => {
    this.props.onReset?.();
    this.setState({ error: null });
  };

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div role="alert" className="m-4 rounded-lg border border-red-700 p-6 text-center">
        <h2 className="mb-2 text-lg font-semibold">Something went wrong</h2>
        <p className="mb-4 text-sm">Your trip is still saved on this device.</p>
        <button type="button" className="btn btn-primary" onClick={this.retry}>
          Try again
        </button>
      </div>
    );
  }
}
