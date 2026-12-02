import { useEffect, useState } from "react";
import SplashScreen from "../pages/SplashScreen";

interface AppSplashWrapperProps {
  children: React.ReactNode;
}

/**
 * Wrapper global untuk menampilkan splash screen setiap kali aplikasi
 * pertama kali dibuka atau dimuat ulang (cold start / initial load).
 */
export default function AppSplashWrapper({ children }: AppSplashWrapperProps) {
  const [showSplash, setShowSplash] = useState(true);
  const [isFading, setIsFading] = useState(false);

  useEffect(() => {
    let fadeTimer: ReturnType<typeof setTimeout> | undefined;
    let removeTimer: ReturnType<typeof setTimeout> | undefined;

    const startSplash = () => {
      if (fadeTimer) clearTimeout(fadeTimer);
      if (removeTimer) clearTimeout(removeTimer);
      setShowSplash(true);
      setIsFading(false);

      // Mulai animasi fade-out pada 1700ms
      fadeTimer = setTimeout(() => {
        setIsFading(true);
      }, 1700);

      // Hilangkan splash overlay sepenuhnya dari DOM pada 2200ms
      removeTimer = setTimeout(() => {
        setShowSplash(false);
      }, 2200);
    };

    startSplash();
    window.addEventListener("kantingo:show-splash", startSplash);

    return () => {
      if (fadeTimer) clearTimeout(fadeTimer);
      if (removeTimer) clearTimeout(removeTimer);
      window.removeEventListener("kantingo:show-splash", startSplash);
    };
  }, []);

  return (
    <>
      {showSplash && <SplashScreen isOverlay={true} isFading={isFading} />}
      {children}
    </>
  );
}
