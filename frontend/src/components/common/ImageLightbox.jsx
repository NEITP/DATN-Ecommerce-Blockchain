import React, { useEffect } from 'react';
import { resolveImageUrl } from '../../utils/CommonUtils';

const ImageLightbox = ({ mainSrc, onCloseRequest, alt = 'Xem ảnh phóng to' }) => {
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                onCloseRequest?.();
            }
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [onCloseRequest]);

    if (!mainSrc) return null;

    return (
        <div
            role="dialog"
            aria-modal="true"
            onClick={onCloseRequest}
            style={{
                position: 'fixed',
                inset: 0,
                backgroundColor: 'rgba(0, 0, 0, 0.85)',
                zIndex: 10000,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '24px',
            }}
        >
            <button
                type="button"
                aria-label="Đóng"
                onClick={onCloseRequest}
                style={{
                    position: 'absolute',
                    top: '20px',
                    right: '24px',
                    background: 'rgba(255,255,255,0.18)',
                    border: 'none',
                    color: '#fff',
                    fontSize: '24px',
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                }}
            >
                &times;
            </button>
            <img
                src={resolveImageUrl(mainSrc)}
                alt={alt}
                onClick={(e) => e.stopPropagation()}
                style={{
                    maxWidth: '90vw',
                    maxHeight: '88vh',
                    objectFit: 'contain',
                    borderRadius: '6px',
                    boxShadow: '0 10px 40px rgba(0,0,0,0.6)',
                }}
            />
        </div>
    );
};

export default ImageLightbox;
