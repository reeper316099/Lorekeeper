import { Component, type ReactNode } from 'react';
import { Button, ErrorState } from './ui';

/** Friendly "can't load" card for failed queries. A network failure usually means the background service stopped. */
export function QueryError({
  what,
  error,
  onRetry,
}: {
  what: string;
  error: unknown;
  onRetry: () => void;
}) {
  const offline = error instanceof TypeError; // fetch() rejects with TypeError when nothing answers
  return (
    <div className="page-pad state-page">
      <ErrorState
        title={offline ? 'Lorekeeper’s service isn’t responding' : `Couldn’t load ${what}`}
        icon={offline ? 'offline' : 'error'}
        actions={
          <Button variant="primary" icon="refresh" onClick={onRetry}>
            Try again
          </Button>
        }
      >
        {offline
          ? 'Your data is safe on disk. Try again in a moment, or restart the app.'
          : (error as Error)?.message || 'Something went wrong.'}
      </ErrorState>
    </div>
  );
}

/** Catches render errors so one broken screen never blanks the whole app. */
export class ErrorBoundary extends Component<
  { children: ReactNode; resetKey?: string },
  { error: Error | null }
> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidUpdate(prev: { resetKey?: string }) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="page-pad state-page">
        <ErrorState
          title="This screen hit a problem"
          actions={
            <>
              <Button
                variant="primary"
                icon="refresh"
                onClick={() => this.setState({ error: null })}
              >
                Try again
              </Button>
              <Button onClick={() => location.reload()}>Reload app</Button>
            </>
          }
        >
          Nothing was lost; your data is stored safely on disk.
          <code className="error-code">{this.state.error.message}</code>
        </ErrorState>
      </div>
    );
  }
}
