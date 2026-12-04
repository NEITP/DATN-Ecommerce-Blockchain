import React from 'react';

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        console.error('ErrorBoundary caught an error:', error, errorInfo);
    }

    handleReload = () => {
        this.setState({ hasError: false, error: null });
        window.location.href = '/';
    };

    render() {
        if (this.state.hasError) {
            return (
                <div className="container py-5 text-center" style={{ minHeight: '60vh' }}>
                    <div className="card shadow-sm mx-auto" style={{ maxWidth: '520px' }}>
                        <div className="card-body p-5">
                            <i className="fas fa-exclamation-triangle text-warning fa-3x mb-3" />
                            <h3 className="mb-3">Đã xảy ra lỗi giao diện</h3>
                            <p className="text-muted mb-4">
                                Ứng dụng gặp sự cố không mong muốn. Vui lòng thử tải lại trang hoặc quay về trang chủ.
                            </p>
                            {import.meta.env.DEV && this.state.error && (
                                <pre
                                    className="text-start bg-light p-3 rounded small mb-4"
                                    style={{ maxHeight: '160px', overflow: 'auto' }}
                                >
                                    {String(this.state.error)}
                                </pre>
                            )}
                            <button
                                type="button"
                                className="btn btn-success px-4"
                                onClick={this.handleReload}
                            >
                                Quay về trang chủ
                            </button>
                        </div>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
