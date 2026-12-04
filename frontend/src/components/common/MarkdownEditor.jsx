import React, { useMemo } from 'react';
import MarkdownIt from 'markdown-it';
import DOMPurify from 'dompurify';

const mdParser = new MarkdownIt({
    html: false,
    linkify: true,
    breaks: true,
});

const MarkdownEditor = ({ value = '', onChange, style = { height: '400px' }, placeholder = 'Nhập nội dung Markdown...' }) => {
    const safeHtml = useMemo(() => {
        const rendered = mdParser.render(value || '');
        return DOMPurify.sanitize(rendered);
    }, [value]);

    const handleChange = (e) => {
        const text = e.target.value;
        const html = DOMPurify.sanitize(mdParser.render(text));
        onChange?.({ text, html });
    };

    const insertSyntax = (prefix, suffix = '') => {
        const nextText = `${value || ''}${value ? '\n' : ''}${prefix}Nội dung${suffix}`;
        const html = DOMPurify.sanitize(mdParser.render(nextText));
        onChange?.({ text: nextText, html });
    };

    const editorHeight = style?.height || '400px';

    return (
        <div className="border rounded bg-white">
            <div className="d-flex flex-wrap gap-1 px-2 py-1 border-bottom bg-light">
                <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => insertSyntax('## ', '')}>
                    H2
                </button>
                <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => insertSyntax('**', '**')}>
                    <b>B</b>
                </button>
                <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => insertSyntax('*', '*')}>
                    <i>I</i>
                </button>
                <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => insertSyntax('- ', '')}>
                    Danh sách
                </button>
                <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => insertSyntax('> ', '')}>
                    Trích dẫn
                </button>
                <span className="ms-auto small text-muted align-self-center pe-2">
                    Markdown + Xem trước trực tiếp
                </span>
            </div>
            <div className="row g-0" style={{ minHeight: editorHeight }}>
                <div className="col-md-6 border-end">
                    <textarea
                        className="form-control border-0 rounded-0 h-100"
                        style={{ minHeight: editorHeight, resize: 'vertical', fontFamily: 'monospace' }}
                        value={value || ''}
                        onChange={handleChange}
                        placeholder={placeholder}
                    />
                </div>
                <div
                    className="col-md-6 p-3 overflow-auto bg-white"
                    style={{ maxHeight: editorHeight, minHeight: editorHeight }}
                >
                    {safeHtml ? (
                        <div dangerouslySetInnerHTML={{ __html: safeHtml }} />
                    ) : (
                        <span className="text-muted small">Xem trước nội dung hiển thị ở đây...</span>
                    )}
                </div>
            </div>
        </div>
    );
};

export default MarkdownEditor;
