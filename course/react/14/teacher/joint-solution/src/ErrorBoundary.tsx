// Ловушка ошибок рендера: показывает запасной экран вместо упавшей части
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
    if (this.state.hasError) return this.props.fallback ?? <p className="fallback">Отзывы временно недоступны</p>;
    return this.props.children;
  }
}
