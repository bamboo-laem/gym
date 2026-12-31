import { Component, type ReactNode } from 'react';

function Message() {
  return (
    <main className="page">
      <h1>Your workouts could not be opened</h1>
      <p style={{ margin: '8px 0 20px' }}>Nothing was deleted. Reload to try again. If this is a private window, use a normal one, because private windows can block storage.</p>
      <button type="button" className="button primary" onClick={() => location.reload()}>Reload</button>
    </main>
  );
}

/** For errors inside a route. */
export const RouteError = Message;

/** For errors above the router, such as storage that will not open. */
export class ErrorScreen extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? <Message /> : this.props.children;
  }
}
