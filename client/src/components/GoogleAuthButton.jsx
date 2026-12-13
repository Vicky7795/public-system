import { useEffect, useRef, useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';

const GoogleAuthButton = ({ onSuccess, onError, text = 'continue_with' }) => {
    const wrapperRef = useRef(null);
    const [buttonWidth, setButtonWidth] = useState(360);

    useEffect(() => {
        const el = wrapperRef.current;
        if (!el) return;

        const updateWidth = () => {
            const measured = Math.floor(el.getBoundingClientRect().width);
            if (measured > 0) {
                const clamped = Math.min(Math.max(measured - 2, 220), 400);
                setButtonWidth((prev) => (Math.abs(prev - clamped) >= 4 ? clamped : prev));
            }
        };

        updateWidth();
        if (typeof ResizeObserver === 'undefined') return undefined;

        const observer = new ResizeObserver(updateWidth);
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    return (
        <div ref={wrapperRef} className="google-btn-container">
            <GoogleLogin
                onSuccess={onSuccess}
                onError={onError}
                theme="outline"
                shape="rectangular"
                size="large"
                logo_alignment="center"
                text={text}
                width={String(buttonWidth)}
                containerProps={{
                    className: 'w-full flex items-center justify-center',
                }}
            />
        </div>
    );
};

export default GoogleAuthButton;
