// Ловушка ошибок рендера — с «Попробовать снова»
import { Component, type ReactNode } from "react";

type Props = { children: ReactNode; fallback?: ReactNode };
type State = { hasError: boolean };

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.log("Поймали: " + error.message);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <>
        {this.props.fallback ?? <p className="fallback">Что-то сломалось</p>}
        <button className="secondary" onClick={() => this.setState({ hasError: false })}>Попробовать снова</button>
      </>
    );
  }
}
