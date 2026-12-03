"use client";

import { useEffect, useRef, useState } from "react";
import Script from "next/script";

type CredentialResponse = { credential: string };

type GoogleIdentity = {
  accounts: {
    id: {
      initialize(config: {
        client_id: string;
        callback: (response: CredentialResponse) => void;
      }): void;
      renderButton(element: HTMLElement, options: Record<string, unknown>): void;
    };
  };
};

declare global {
  interface Window {
    google?: GoogleIdentity;
  }
}

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";

type Props = {
  text: "signin_with" | "signup_with";
  onCredential: (credential: string) => void;
};

// Tombol resmi Google Identity Services; tidak tampil jika client ID belum diisi.
export function GoogleSignIn({ text, onCredential }: Props) {
  const buttonRef = useRef<HTMLDivElement>(null);
  const callbackRef = useRef(onCredential);
  const [loaded, setLoaded] = useState(
    () => typeof window !== "undefined" && Boolean(window.google),
  );

  useEffect(() => {
    callbackRef.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    const google = window.google;
    if (!loaded || !google || !buttonRef.current || !CLIENT_ID) return;
    google.accounts.id.initialize({
      client_id: CLIENT_ID,
      callback: (response) => callbackRef.current(response.credential),
    });
    google.accounts.id.renderButton(buttonRef.current, {
      theme: "outline",
      size: "large",
      text,
      shape: "pill",
      // Ikuti bahasa halaman (Inggris), bukan bahasa browser.
      locale: "en",
      width: buttonRef.current.offsetWidth || 320,
    });
  }, [loaded, text]);

  if (!CLIENT_ID) return null;

  return (
    <>
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onLoad={() => setLoaded(true)}
        onReady={() => setLoaded(true)}
      />
      <div className="auth-divider" aria-hidden="true">
        <span>or</span>
      </div>
      <div ref={buttonRef} className="google-button" />
    </>
  );
}
