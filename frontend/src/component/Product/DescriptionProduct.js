import React, { useMemo } from 'react';
import DOMPurify from 'dompurify';

function DescriptionProduct({ data }) {
    const sanitizedHtml = useMemo(() => DOMPurify.sanitize(data || ''), [data]);

    return (
        <div>
            {sanitizedHtml ? (
                <div dangerouslySetInnerHTML={{ __html: sanitizedHtml }} />
            ) : (
                <p className="text-muted">Chưa có mô tả chi tiết cho sản phẩm này.</p>
            )}
        </div>
    );
}

export default DescriptionProduct;
