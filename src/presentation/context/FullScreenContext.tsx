interface LegacyFullscreenElement extends HTMLDivElement {
  webkitRequestFullscreen?: () => Promise<void>;
  msRequestFullscreen?: () => Promise<void>;
}
interface LegacyFullscreenDocument extends Document {
  webkitExitFullscreen?: () => Promise<void>;
  msExitFullscreen?: () => Promise<void>;
}
import React, { createContext, useContext, useRef, useState } from "react";

const FullscreenContext = createContext<{
    requestFullscreen: () => void;
    isFullScreen: boolean;
    exitFullscreen: () => void;
} | null>(null);

export const useFullscreen = () => {
    const context = useContext(FullscreenContext);
    if (!context) throw new Error("useFullscreen must be used inside FullscreenProvider");
    return context;
};

export const FullscreenProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const containerRef = useRef<LegacyFullscreenElement>(null);
    const [isFullScreen, setIsFullScreen] = useState<boolean>(false);

    const requestFullscreen = () => {
        const element = containerRef.current;
        if (!element) return;

        if (element.requestFullscreen) element.requestFullscreen();
        else if (element.webkitRequestFullscreen) element.webkitRequestFullscreen();
        else if (element.msRequestFullscreen) element.msRequestFullscreen();
        setIsFullScreen(true);
    };

    const exitFullscreen = () => {
        if (document.exitFullscreen) document.exitFullscreen();
        else if ((document as LegacyFullscreenDocument).webkitExitFullscreen) (document as LegacyFullscreenDocument).webkitExitFullscreen();
        else if ((document as LegacyFullscreenDocument).msExitFullscreen) (document as LegacyFullscreenDocument).msExitFullscreen();
        setIsFullScreen(false);
    };

    return (
        <FullscreenContext.Provider value={{ requestFullscreen, isFullScreen, exitFullscreen }}>
            <div ref={containerRef} id="fullScreenRoot">
                {children}
            </div>
        </FullscreenContext.Provider>
    );
};
