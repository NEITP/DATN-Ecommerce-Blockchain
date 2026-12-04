import React from 'react';

function HeaderContent({ mainContent, infoContent }) {
    return (
        <div className="row justify-content-center">
            <div className="col-lg-12">
                <div className="main_title">
                    <h2>
                        <span>{mainContent}</span>
                    </h2>
                    <p>{infoContent}</p>
                </div>
            </div>
        </div>
    );
}

export default HeaderContent;
