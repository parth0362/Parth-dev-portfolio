"use client";

import { Component, type ReactNode } from "react";

export class SceneBoundary extends Component<
  { children: ReactNode; onFailure: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFailure();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

let supported: boolean | undefined;

export function supportsWebGL() {
  if (supported !== undefined) return supported;
  const context = document.createElement("canvas").getContext("webgl2");
  supported = Boolean(context);
  context?.getExtension("WEBGL_lose_context")?.loseContext();
  return supported;
}
