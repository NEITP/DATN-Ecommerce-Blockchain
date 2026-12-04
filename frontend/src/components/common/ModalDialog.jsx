import React, { useEffect } from 'react';

export const Modal = ({ isOpen, toggle, className = '', size = 'md', centered = true, children }) => {
    useEffect(() => {
        if (!isOpen) return undefined;
        const onKeyDown = (e) => {
            if (e.key === 'Escape' && toggle) {
                toggle();
            }
        };
        document.addEventListener('keydown', onKeyDown);
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKeyDown);
            document.body.style.overflow = '';
        };
    }, [isOpen, toggle]);

    if (!isOpen) return null;

    const sizeClass = size === 'lg' ? 'modal-lg' : size === 'sm' ? 'modal-sm' : size === 'xl' ? 'modal-xl' : '';

    return (
        <div
            className="modal fade show d-block"
            tabIndex={-1}
            role="dialog"
            style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1055 }}
            onClick={() => toggle && toggle()}
        >
            <div
                className={`modal-dialog ${sizeClass} ${centered ? 'modal-dialog-centered' : ''} ${className}`}
                role="document"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="modal-content">{children}</div>
            </div>
        </div>
    );
};

export const ModalHeader = ({ toggle, children, className = '' }) => (
    <div className={`modal-header ${className}`}>
        <h5 className="modal-title">{children}</h5>
        {toggle && (
            <button type="button" className="btn-close" aria-label="Close" onClick={toggle} />
        )}
    </div>
);

export const ModalBody = ({ children, className = '' }) => (
    <div className={`modal-body ${className}`}>{children}</div>
);

export const ModalFooter = ({ children, className = '' }) => (
    <div className={`modal-footer ${className}`}>{children}</div>
);

export const Button = ({ color = 'secondary', className = '', type = 'button', onClick, children, ...rest }) => (
    <button
        type={type}
        className={`btn btn-${color} ${className}`}
        onClick={onClick}
        {...rest}
    >
        {children}
    </button>
);

export default Modal;
