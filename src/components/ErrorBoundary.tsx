import React, { Component, ErrorInfo, ReactNode } from 'react';
import { PATCHES } from '../config/api';

interface Props {
  // Optional explicit component name (useful when wrapping anonymous elements)
  componentName?: string;
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorInfo: string;
  isRecovering: boolean;
  // dynamically loaded replacement component (if recovery succeeds)
  recoveredComponent: React.ComponentType<unknown> | null;
  recoveredProps: Record<string, unknown> | null;
}

export class ErrorBoundary extends Component<Props, State> {
  // store the failed child so we can re-mount it with recovered component & props
  private failedChild: React.ReactElement | null = null;

  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, errorInfo: '', isRecovering: false, recoveredComponent: null, recoveredProps: null };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, errorInfo: error.message, isRecovering: false };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);

    // Capture the direct child that crashed (if single child provided)
    try {
      const child = React.Children.only(this.props.children as React.ReactNode) as React.ReactElement;
      if (React.isValidElement(child)) this.failedChild = child;
    } catch {
      this.failedChild = null;
    }

    this.attemptSelfHealing(error, errorInfo);
  }

  // Attempt to download the patch bundle for the crashed component and dynamically import it
  attemptSelfHealing = async (error?: Error, errorInfo?: ErrorInfo) => {
    this.setState({ isRecovering: true });

    try {
      // Determine component name: explicit prop > wrapped child's displayName/name > parse from stack
      let componentName = this.props.componentName || '';

      if (!componentName && this.failedChild && this.failedChild.type) {
        // function/class component name
        const t = this.failedChild.type as React.ComponentType<unknown> & { displayName?: string; name?: string };
        componentName = t.displayName || t.name || '';
      }

      // Fallback: parse first entry from component stack (if available)
      if (!componentName && errorInfo && (errorInfo as ErrorInfo & { componentStack?: string }).componentStack) {
        const stack = (errorInfo as ErrorInfo & { componentStack?: string }).componentStack as string;
        const m = stack.match(/at\s+([A-Za-z0-9_$.]+)/);
        if (m && m[1]) componentName = m[1].trim();
      }

      if (!componentName) {
        console.warn('Could not determine component name for patching; aborting self-healing');
        this.setState({ isRecovering: false });
        return;
      }

      console.log(`Attempting to fetch patch for component: ${componentName}`);

      const resp = await fetch(PATCHES.byName(componentName), { cache: 'no-store' });
      if (!resp.ok) {
        console.warn('No patch available for', componentName, resp.status);
        this.setState({ isRecovering: false });
        return;
      }

      const code = await resp.text();

      // Load code as a JS module via blob URL. The bundle must be a valid ES module
      const blob = new Blob([code], { type: 'text/javascript' });
      const url = URL.createObjectURL(blob);

      try {
  // @vite-ignore prevents Vite from trying to pre-bundle during build time
  const module = (await import(/* @vite-ignore */ url)) as unknown as Record<string, unknown>;
  const Loaded = (module.default as unknown) || (module[componentName] as unknown) || module;

        if (!Loaded) {
          console.error('Patch module did not export a component:', componentName);
          URL.revokeObjectURL(url);
          this.setState({ isRecovering: false });
          return;
        }

  // Store recovered component & props and clear error state
  const recoveredProps = (this.failedChild ? (this.failedChild.props as Record<string, unknown>) : null);
  const LoadedComp = Loaded as unknown as React.ComponentType<unknown>;
  this.setState({ recoveredComponent: LoadedComp, recoveredProps, hasError: false, errorInfo: '', isRecovering: false });

        // cleanup blob URL after a short delay (module stays loaded in memory)
        setTimeout(() => URL.revokeObjectURL(url), 5000);

      } catch (dynamicErr) {
        console.error('Failed to dynamically import patch module:', dynamicErr);
        URL.revokeObjectURL(url);
        this.setState({ isRecovering: false });
      }

    } catch (recoveryError) {
      console.error('Self-healing failed:', recoveryError);
      this.setState({ isRecovering: false });
    }
  };

  render() {
    // If a replacement component was loaded, render it with the same props as the failed child
    if (this.state.recoveredComponent) {
      const Cmp = this.state.recoveredComponent as React.ComponentType<unknown>;
      return React.createElement(Cmp, (this.state.recoveredProps || {}) as Record<string, unknown>);
    }

    if (this.state.hasError) {
      if (this.state.isRecovering) {
        return (
          <div className="min-h-screen bg-gradient-to-br from-black to-sky-500 flex items-center justify-center">
            <div className="bg-white p-8 rounded-lg shadow-lg text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-500 mx-auto mb-4"></div>
              <h2 className="text-xl font-bold text-gray-800 mb-2">Self-Healing in Progress</h2>
              <p className="text-gray-600">Fetching updated components from GridFS...</p>
            </div>
          </div>
        );
      }

      return (
        <div className="min-h-screen bg-gradient-to-br from-black to-sky-500 flex items-center justify-center">
          <div className="bg-white p-8 rounded-lg shadow-lg text-center max-w-md">
            <h2 className="text-xl font-bold text-red-600 mb-4">Something went wrong</h2>
            <p className="text-gray-600 mb-4">{this.state.errorInfo}</p>
            <button
              onClick={() => this.attemptSelfHealing()}
              className="bg-sky-500 hover:bg-sky-600 text-white font-bold py-2 px-4 rounded transition-colors duration-300"
            >
              Try Self-Healing
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}