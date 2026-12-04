import React, { useState, useEffect } from 'react';
import Slider from 'react-slick';
import 'slick-carousel/slick/slick.css';
import 'slick-carousel/slick/slick-theme.css';
import HomeBanner from '../../component/HomeFeature/HomeBanner';
import MainFeature from '../../component/HomeFeature/MainFeature';
import ProductFeature from '../../component/HomeFeature/ProductFeature';
import NewProductFeature from '../../component/HomeFeature/NewProductFeature';
import HomeBlog from '../../component/HomeFeature/HomeBlog';
import {
    getAllBanner,
    getProductFeatureService,
    getProductNewService,
    getNewBlog,
    getProductRecommendService,
} from '../../services/userService';
import { safeParseUser } from '../../utils/CommonUtils';

function HomePage() {
    const [dataProductFeature, setDataProductFeature] = useState([]);
    const [dataNewProductFeature, setNewProductFeature] = useState([]);
    const [dataNewBlog, setDataNewBlog] = useState([]);
    const [dataBanner, setDataBanner] = useState([]);
    const [dataProductRecommend, setDataProductRecommend] = useState([]);

    const settings = {
        dots: false,
        infinite: dataBanner.length > 1,
        speed: 500,
        slidesToShow: 1,
        slidesToScroll: 1,
        autoplaySpeed: 3500,
        autoplay: dataBanner.length > 1,
        cssEase: 'linear',
    };

    useEffect(() => {
        let isMounted = true;
        const userData = safeParseUser();

        const loadAll = async () => {
            const requests = [
                getNewBlog(3),
                getAllBanner({ limit: 6, offset: 0, keyword: '' }),
                getProductFeatureService(6),
                getProductNewService(8),
                userData?.id
                    ? getProductRecommendService({ limit: 20, userId: userData.id })
                    : Promise.resolve(null),
            ];
            const [blogRes, bannerRes, featureRes, newRes, recRes] = await Promise.all(requests);
            if (!isMounted) return;
            if (blogRes?.errCode === 0) setDataNewBlog(blogRes.data || []);
            if (bannerRes?.errCode === 0) setDataBanner(bannerRes.data || []);
            if (featureRes?.errCode === 0) setDataProductFeature(featureRes.data || []);
            if (newRes?.errCode === 0) setNewProductFeature(newRes.data || []);
            if (recRes?.errCode === 0) setDataProductRecommend(recRes.data || []);
        };

        loadAll();
        window.scrollTo(0, 0);
        return () => {
            isMounted = false;
        };
    }, []);

    return (
        <div>
            {dataBanner.length > 0 && (
                <Slider {...settings}>
                    {dataBanner.map((item, index) => (
                        <HomeBanner image={item.image} name={item.name} key={item.id || index} />
                    ))}
                </Slider>
            )}

            <MainFeature />

            {dataProductRecommend.length > 0 && (
                <ProductFeature title="Gợi ý sản phẩm" data={dataProductRecommend} />
            )}

            <ProductFeature title="Sản phẩm đặc trưng" data={dataProductFeature} />

            <NewProductFeature
                title="Sản phẩm mới"
                description="Những sản phẩm vừa ra mắt mới lạ cuốn hút người xem"
                data={dataNewProductFeature}
            />

            <HomeBlog data={dataNewBlog} />
        </div>
    );
}

export default HomePage;
