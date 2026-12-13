import { Component, type ErrorInfo, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { useRegisterSW } from "virtual:pwa-register/react";
import "@fontsource/dm-sans/400.css";
import "@fontsource/dm-sans/500.css";
import "@fontsource/dm-sans/600.css";
import "@fontsource/dm-sans/700.css";
import App from "./App";
import "./styles.css";

class AppErrorBoundary extends Component<
  { children: ReactNode },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Food Schedule render error:", error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="startup" role="alert">
          <h1>Something went wrong</h1>
          <p>
            Food Schedule hit a display error. Your saved data is intact — tap
            Reload below to recover.
          </p>
          <button
            type="button"
            className="primary"
            onClick={() => location.reload()}
          >
            Reload
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function Root() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (registration)
        setInterval(
          () => registration.update().catch(() => {}),
          60 * 60 * 1000,
        );
    },
  });
  return (
    <AppErrorBoundary>
      <App />
      {needRefresh && (
        <div className="update-bar" role="status">
          <span>New version ready</span>
          <button onClick={() => void updateServiceWorker(true)}>Reload</button>
          <button
            aria-label="Dismiss update"
            onClick={() => setNeedRefresh(false)}
          >
            Later
          </button>
        </div>
      )}
    </AppErrorBoundary>
  );
}
createRoot(document.getElementById("root")!).render(<Root />);
