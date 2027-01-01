// Ловушка ошибок. Вокруг картины её ставит Canvas.tsx
import { Component, type ReactNode } from "react";

type Props = { children: ReactNode };
type State = { gone: boolean };

export default class Trap extends Component<Props, State> {
  state: State = { gone: false };

  // ▸ 6
  static getDerivedStateFromError() {
    return { gone: true };
  }
  // ◂

  render() {
    if (this.state.gone) return <p className="gone">Он вышел из картины. Музей работает!</p>;
    return this.props.children;
  }
}
