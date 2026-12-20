import { Component } from "react";
import { RefreshCw } from "lucide-react";

/** Keeps the sidebar usable when a single page crashes, and offers a way out. */
export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() { return { failed: true }; }

  componentDidCatch(error, info) { console.error("Page crashed:", error, info?.componentStack); }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="state-screen" role="alert">
        <p className="state-code">Unexpected error</p>
        <h1>This page could not be displayed</h1>
        <p>Nothing you saved was lost. Reload the page, or use the sidebar to continue somewhere else. If it keeps happening, tell your administrator which page you were on.</p>
        <div className="state-actions">
          <button type="button" className="ops-button ops-button-md ops-button-primary" onClick={() => window.location.reload()}><RefreshCw size={15} aria-hidden="true" />Reload page</button>
        </div>
      </div>
    );
  }
}
