import React from 'react';

function Pagination({ amountPage = 0, currentPage = 1, onPageChange }) {
    if (!amountPage || amountPage <= 1) return null;

    const pages = Array.from({ length: amountPage }, (_, i) => i + 1);

    return (
        <nav aria-label="Page navigation" style={{ marginTop: '30px' }}>
            <ul className="pagination justify-content-center">
                <li className={`page-item${currentPage <= 1 ? ' disabled' : ''}`}>
                    <button
                        type="button"
                        className="page-link"
                        aria-label="Previous"
                        disabled={currentPage <= 1}
                        onClick={() => onPageChange?.(currentPage - 1)}
                    >
                        <span aria-hidden="true">&laquo;</span>
                    </button>
                </li>
                {pages.map((page) => (
                    <li
                        className={`page-item${page === currentPage ? ' active' : ''}`}
                        key={page}
                    >
                        <button
                            type="button"
                            className="page-link"
                            onClick={() => onPageChange?.(page)}
                        >
                            {page}
                        </button>
                    </li>
                ))}
                <li className={`page-item${currentPage >= amountPage ? ' disabled' : ''}`}>
                    <button
                        type="button"
                        className="page-link"
                        aria-label="Next"
                        disabled={currentPage >= amountPage}
                        onClick={() => onPageChange?.(currentPage + 1)}
                    >
                        <span aria-hidden="true">&raquo;</span>
                    </button>
                </li>
            </ul>
        </nav>
    );
}

export default Pagination;
