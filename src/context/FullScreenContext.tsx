// src/context/FullscreenContext.tsx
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
    const containerRef = useRef<HTMLDivElement>(null);
    const [isFullScreen, setIsFullScreen] = useState<boolean>(false);

    const requestFullscreen = () => {
        const element = containerRef.current;
        if (!element) return;

        if (element.requestFullscreen) element.requestFullscreen();
        else if ((element as any).webkitRequestFullscreen) (element as any).webkitRequestFullscreen();
        else if ((element as any).msRequestFullscreen) (element as any).msRequestFullscreen();
        setIsFullScreen(true);
    };

    const exitFullscreen = () => {
        if (document.exitFullscreen) document.exitFullscreen();
        else if ((document as any).webkitExitFullscreen) (document as any).webkitExitFullscreen();
        else if ((document as any).msExitFullscreen) (document as any).msExitFullscreen();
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
