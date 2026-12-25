import React, { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  scope?: 'root' | 'route' | 'admin';
  onResetHome?: () => void;
}

interface State {
  hasError: boolean;
  isChunkError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    isChunkError: false,
  };

  static getDerivedStateFromError(error: Error): State {
    const msg = error?.message || '';
    const isChunkError =
      msg.includes('Failed to fetch dynamically imported module') ||
      msg.includes('Loading chunk') ||
      msg.includes('Importing a module script failed');
    return { hasError: true, isChunkError };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Log minimal non-sensitive diagnostic info in console only
    console.error(`[MalayHouse:${this.props.scope || 'app'}]`, error.message, info.componentStack?.slice(0, 200));
  }

  private handleRetry = () => {
    this.setState({ hasError: false, isChunkError: false });
  };

  private handleGoHome = () => {
    this.setState({ hasError: false, isChunkError: false });
    if (this.props.onResetHome) {
      this.props.onResetHome();
    } else if (typeof window !== 'undefined') {
      window.history.pushState({}, '', '/');
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const fullScreen = this.props.scope === 'root' || this.props.scope === 'admin';
    return (
      <div
        className={`${fullScreen ? 'min-h-screen' : 'min-h-[50vh]'} bg-[#FBF9F4] flex items-center justify-center px-6 py-14`}
      >
        <div className="max-w-md w-full text-center bg-white border border-[#252522]/12 p-8 md:p-10 shadow-sm">
          <img
            src="/logo-mark.svg"
            alt="Malay House"
            width={52}
            height={52}
            className="w-13 h-13 mx-auto mb-4"
          />
          <h1 className="font-serif-display text-3xl text-[#23483B]">Malay House</h1>
          <p className="mt-3 text-sm text-[#5C5951] leading-relaxed">
            {this.state.isChunkError
              ? 'Phiên bản mới của ứng dụng vừa được cập nhật. Vui lòng thử tải lại trang để đồng bộ.'
              : 'Đã xảy ra gián đoạn tạm thời khi hiển thị trang này. Dữ liệu của bạn vẫn an toàn.'}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={this.state.isChunkError ? () => window.location.reload() : this.handleRetry}
              className="px-5 py-2.5 bg-[#23483B] text-[#F1E7D3] text-xs font-semibold hover:bg-[#1A372D] cursor-pointer"
            >
              Thử lại
            </button>
            <button
              type="button"
              onClick={this.handleGoHome}
              className="px-5 py-2.5 border border-[#23483B] text-[#23483B] text-xs font-semibold hover:bg-[#F1E7D3] cursor-pointer"
            >
              Về trang chủ
            </button>
          </div>
        </div>
      </div>
    );
  }
}
