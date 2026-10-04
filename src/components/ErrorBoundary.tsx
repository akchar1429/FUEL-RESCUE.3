import React, { Component, ErrorInfo, ReactNode } from 'react';
import { ShieldAlert, RotateCcw, RefreshCw, AlertTriangle, Home, WifiOff, MapPinOff } from 'lucide-react';

export interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
  onReset?: () => void;
  onNavigateHome?: () => void;
  fallbackRender?: (error: Error, reset: () => void) => ReactNode;
}

export interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorId: string;
}

/**
 * Sanitizes and categorizes runtime errors into user-friendly roadside operational guidance
 * without ever exposing internal stack traces, API keys, credentials, or file paths.
 */
function getErrorUserGuidance(error: Error | null): {
  headline: string;
  detail: string;
  iconType: 'gps' | 'network' | 'generic';
} {
  const msg = (error?.message || '').toLowerCase();

  if (msg.includes('geolocation') || msg.includes('position') || msg.includes('location') || msg.includes('coordinates')) {
    return {
      headline: 'Location & GPS Signal Interrupted',
      detail: 'The GPS receiver could not determine your accurate road section. You can select an address manually or choose from preset roadside scenarios.',
      iconType: 'gps',
    };
  }

  if (msg.includes('network') || msg.includes('fetch') || msg.includes('offline') || msg.includes('timeout')) {
    return {
      headline: 'Connection or Telemetry Timeout',
      detail: 'The cellular dispatch link experienced temporary latency. Cached emergency contacts and local terminal data are still available.',
      iconType: 'network',
    };
  }

  return {
    headline: 'Component Temporarily Isolated',
    detail: 'An unexpected runtime state occurred. The primary roadside emergency dispatch engine is operating normally, and your session is protected.',
    iconType: 'generic',
  };
}

/**
 * Production-Grade React Error Boundary for FUEL-RESCUE.
 * 
 * Purpose:
 * Isolates runtime exceptions in individual modular components (e.g. Leaflet map render crashes,
 * Web Audio permission traps, unhandled geolocation rejections) without bringing down
 * the global roadside dispatch dashboard.
 *
 * Security & Data Privacy:
 * Never exposes raw stack traces, API keys, credentials, or internal variable tokens in the UI.
 * Generates an opaque error reference ID (e.g., ERR-174829) for debugging and logs technical
 * details securely to the internal console.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public override state: ErrorBoundaryState = {
    hasError: false,
    error: null,
    errorId: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const errorId = `ERR-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 1000)}`;
    return {
      hasError: true,
      error,
      errorId,
    };
  }

  public override componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Structured internal developer logging without leaking secrets to the DOM
    console.error(`[FUEL-RESCUE ERROR BOUNDARY ${this.state.errorId || 'UNKNOWN'}]`, {
      timestamp: new Date().toISOString(),
      componentContext: this.props.fallbackTitle || 'Unnamed Subsystem',
      errorMessage: error?.message || 'Unknown runtime error',
      componentStack: errorInfo?.componentStack || 'No component stack available',
    });
  }

  public handleReset = () => {
    if (this.props.onReset) {
      try {
        this.props.onReset();
      } catch (e) {
        console.warn('ErrorBoundary onReset callback warning:', e);
      }
    }
    this.setState({
      hasError: false,
      error: null,
      errorId: '',
    });
  };

  public handleNavigateHome = () => {
    this.handleReset();
    if (this.props.onNavigateHome) {
      this.props.onNavigateHome();
    } else if (typeof window !== 'undefined') {
      window.location.hash = '#home';
    }
  };

  public override render() {
    if (this.state.hasError && this.state.error) {
      if (this.props.fallbackRender) {
        return this.props.fallbackRender(this.state.error, this.handleReset);
      }

      const guidance = getErrorUserGuidance(this.state.error);

      return (
        <div 
          role="alert"
          aria-live="assertive"
          className="p-5 sm:p-6 rounded-2xl bg-neutral-900 border border-amber-500/30 text-neutral-200 shadow-xl space-y-4 my-3 backdrop-blur-sm"
        >
          {/* Header & Status Indicator */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/30 flex items-center justify-center shrink-0 shadow-sm">
              <ShieldAlert className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                <span>{this.props.fallbackTitle || 'Component Paused Safely'}</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-mono bg-amber-950/80 text-amber-300 border border-amber-700/50">
                  {this.state.errorId}
                </span>
              </h3>
              <p className="text-xs text-neutral-400 mt-0.5">
                This section encountered an unexpected runtime condition. Active emergency telemetry and session data remain protected.
              </p>
            </div>
          </div>

          {/* User-Friendly Sanitized Message (Never leaks stack traces or tokens) */}
          <div className="p-3 bg-neutral-950/90 rounded-xl border border-neutral-800 text-xs space-y-1.5">
            <div className="flex items-center gap-1.5 text-neutral-300 font-semibold">
              {guidance.iconType === 'gps' && <MapPinOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
              {guidance.iconType === 'network' && <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
              {guidance.iconType === 'generic' && <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
              <span>{guidance.headline}</span>
            </div>
            <p className="text-neutral-400 text-[11px] leading-relaxed pl-5">
              {guidance.detail}
            </p>
          </div>

          {/* Action Buttons: Retry, Safe Home, and Reload */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              onClick={this.handleReset}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-neutral-950 text-xs font-bold shadow-md shadow-amber-500/20 transition-transform active:scale-95 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retry Component</span>
            </button>

            <button
              onClick={this.handleNavigateHome}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Return to Safe Home</span>
            </button>

            <button
              onClick={() => window.location.reload()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-medium border border-neutral-700 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3 h-3 text-neutral-400" />
              <span>Reload App</span>
            </button>

            <span className="text-[11px] text-neutral-500 ml-auto font-mono">
              Ref ID: {this.state.errorId}
            </span>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
