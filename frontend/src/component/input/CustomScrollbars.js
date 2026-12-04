import React from 'react';
import './CustomScrollbars.scss';

const CustomScrollbars = ({ children, className = '', style = {} }) => {
    return (
        <div
            className={`custom-scrollbar ${className}`}
            style={{ overflowY: 'auto', ...style }}
        >
            {children}
        </div>
    );
};

export default CustomScrollbars;
