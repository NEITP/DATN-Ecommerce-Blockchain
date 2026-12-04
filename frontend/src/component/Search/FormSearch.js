import React, { useState } from 'react';

const FormSearch = (props) => {
    const [keyword, setKeyword] = useState('');

    const handleSearchProduct = (e) => {
        if (e) e.preventDefault();
        props.handleSearch?.(keyword);
    };

    const handleOnchange = (value) => {
        setKeyword(value);
        props.handleOnchange?.(value);
    };

    return (
        <form onSubmit={handleSearchProduct}>
            <div className="form-group">
                <div className="input-group mb-3">
                    <input
                        onChange={(e) => handleOnchange(e.target.value)}
                        value={keyword}
                        type="text"
                        className="form-control"
                        placeholder={`Tìm kiếm theo ${props.title || 'từ khóa'}`}
                    />
                    <div className="input-group-append">
                        <button onClick={handleSearchProduct} className="btn btn-outline-secondary" type="submit">
                            <i className="ti-search" />
                        </button>
                    </div>
                </div>
            </div>
        </form>
    );
};

export default FormSearch;
