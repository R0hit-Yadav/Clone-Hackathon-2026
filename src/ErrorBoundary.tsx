import { Component, type ReactNode } from 'react';
import { STORAGE_KEY } from './store/persistence';

export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="crash" role="alert">
        <h1>Something went wrong</h1>
        <p>{this.state.error.message}</p>
        <div className="empty__actions">
          <button className="btn btn--primary" onClick={() => location.reload()}>Reload</button>
          <button className="btn btn--ghost" onClick={() => { try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ } location.reload(); }}>Reset local data &amp; reload</button>
        </div>
      </div>
    );
  }
}
