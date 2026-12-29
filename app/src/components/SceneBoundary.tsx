import { Component, type ReactNode } from "react";

export default class SceneBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error("Scene3D: render failed", error);
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
