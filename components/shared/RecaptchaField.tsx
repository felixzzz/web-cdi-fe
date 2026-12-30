"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { FormItem, FormLabel, FormMessage } from "@/components/ui/form";

declare global {
  interface Window {
    grecaptcha?: {
      ready: (cb: () => void) => void;
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          callback: (token: string) => void;
          "expired-callback": () => void;
          "error-callback": () => void;
          hl?: string;
        }
      ) => number;
      reset: (widgetId?: number) => void;
    };
  }
}

const RECAPTCHA_SCRIPT_ID = "google-recaptcha-v2-script";

interface RecaptchaFieldProps {
  onChange: (token: string) => void;
  resetKey?: number;
  label: string;
  missingKeyMessage: string;
}

export function RecaptchaField({
  onChange,
  resetKey = 0,
  label,
  missingKeyMessage,
}: RecaptchaFieldProps) {
  const locale = useLocale();
  const siteKey = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || "";
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<number | null>(null);
  const onChangeRef = useRef(onChange);
  const [scriptLoaded, setScriptLoaded] = useState(false);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!siteKey) return;

    if (window.grecaptcha?.render) {
      setScriptLoaded(true);
      return;
    }

    const existingScript = document.getElementById(
      RECAPTCHA_SCRIPT_ID
    ) as HTMLScriptElement | null;

    if (existingScript) {
      const handleLoad = () => setScriptLoaded(true);
      existingScript.addEventListener("load", handleLoad);
      return () => existingScript.removeEventListener("load", handleLoad);
    }

    const script = document.createElement("script");
    script.id = RECAPTCHA_SCRIPT_ID;
    script.src = `https://www.google.com/recaptcha/api.js?render=explicit&hl=${encodeURIComponent(locale)}`;
    script.async = true;
    script.defer = true;
    script.onload = () => setScriptLoaded(true);
    document.head.appendChild(script);
  }, [siteKey, locale]);

  useEffect(() => {
    if (!siteKey || !scriptLoaded || !containerRef.current) return;
    if (widgetIdRef.current !== null) return;

    const grecaptcha = window.grecaptcha;
    if (!grecaptcha) return;

    grecaptcha.ready(() => {
      if (!containerRef.current || widgetIdRef.current !== null) return;

      widgetIdRef.current = grecaptcha.render(containerRef.current, {
        sitekey: siteKey,
        hl: locale,
        callback: (token: string) => onChangeRef.current(token),
        "expired-callback": () => onChangeRef.current(""),
        "error-callback": () => onChangeRef.current(""),
      });
    });
  }, [siteKey, scriptLoaded, locale]);

  useEffect(() => {
    if (resetKey === 0) return;

    if (window.grecaptcha?.reset && widgetIdRef.current !== null) {
      window.grecaptcha.reset(widgetIdRef.current);
    }
    onChangeRef.current("");
  }, [resetKey]);

  return (
    <FormItem>
      <FormLabel className="text-gray-900 text-sm block mb-[6px]">
        {label} <span className="text-red-600">*</span>
      </FormLabel>
      {siteKey ? (
        <div ref={containerRef} />
      ) : (
        <p className="text-sm text-red-600">{missingKeyMessage}</p>
      )}
      <FormMessage />
    </FormItem>
  );
}
