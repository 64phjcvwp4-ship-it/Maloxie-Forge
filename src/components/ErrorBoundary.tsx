import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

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
      <div className="min-h-screen bg-[#09090b] text-[#fafafa] flex items-center justify-center p-6">
        <div className="max-w-lg w-full forge-surface rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-3 text-[#fafafa]">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <h2 className="text-lg font-semibold text-[#fafafa]">Workspace recovery needed</h2>
          </div>
          <p className="text-sm text-[#a1a1aa] leading-relaxed break-words">{friendlyDetail}</p>
          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-[#09090b] text-sm font-semibold hover:bg-zinc-200 transition whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              Resume workspace
            </button>
          </div>
        </div>
      </div>
    );
  }
}
