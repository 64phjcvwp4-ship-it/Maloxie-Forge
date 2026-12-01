import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { ForgeButton } from './ForgeButton';
import { ForgeBackground } from './ForgeBackground';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected application error occurred.',
    };
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    let friendlyDetail = this.state.message;
    try {
      const parsed = JSON.parse(this.state.message);
      if (parsed?.error && parsed?.operationType) {
        friendlyDetail = `Cloud sync (${parsed.operationType} on ${parsed.path ?? 'workspace'}): ${parsed.error}`;
      }
    } catch {
      // Plain error string
    }

    return (
      <div data-theme="light" className="relative min-h-screen bg-white text-zinc-950 flex items-center justify-center p-6 overflow-hidden">
        <ForgeBackground activeTool="home" />
        <div className="relative z-10 max-w-lg w-full forge-surface rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-3 text-zinc-950">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <h2 className="text-lg font-semibold text-zinc-950">Workspace recovery needed</h2>
          </div>
          <p className="text-sm text-zinc-600 leading-relaxed break-words">{friendlyDetail}</p>
          <div className="flex items-center gap-3 pt-2">
            <ForgeButton
              size="md"
              tint="#09090b"
              opacity={0.94}
              onClick={() => {
                this.setState({ hasError: false, message: '' });
              }}
              className="text-white text-sm font-semibold whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              Resume workspace
            </ForgeButton>
          </div>
        </div>
      </div>
    );
  }
}
