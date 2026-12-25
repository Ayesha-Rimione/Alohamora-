import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { getHouseDefinition } from "@/config/houses";
import { useApp } from "@/state/app-state";

export function VantaFogBackground() {
  const { state: appState } = useApp();
  const houseDef = getHouseDefinition(appState.profile.house);
  const vantaRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "running" | "failed" | "reduced-motion">("loading");

  const highlightHex = houseDef?.fogColors.highlight ?? 0x322146;
  const midtoneHex = houseDef?.fogColors.midtone ?? 0x873d3d;
  const lowlightHex = houseDef?.fogColors.lowlight ?? 0xaf870e;

  useEffect(() => {
    // 1. Check for reduced motion preference
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motionQuery.matches) {
      setState("reduced-motion");
      return;
    }

    const handleMotionChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        setState("reduced-motion");
      }
    };
    motionQuery.addEventListener("change", handleMotionChange);

    let effect: any = null;
    let isCancelled = false;

    // 2. Start Vanta FOG inside useEffect (client-side only)
    (async () => {
      try {
        if (typeof window !== "undefined") {
          (window as any).THREE = THREE;
        }

        const vantaModule = await import("vanta/dist/vanta.fog.min.js" as any);
        const FOG =
          vantaModule.default?.default ||
          vantaModule.default ||
          (window as any).VANTA?.FOG ||
          vantaModule;

        if (typeof FOG !== "function") {
          throw new Error("VANTA.FOG function could not be resolved from module");
        }

        if (!isCancelled && vantaRef.current) {
          effect = FOG({
            el: vantaRef.current,
            THREE,
            mouseControls: true,
            touchControls: true,
            gyroControls: false,
            minHeight: 200,
            minWidth: 200,
            highlightColor: highlightHex,
            midtoneColor: midtoneHex,
            lowlightColor: lowlightHex,
            baseColor: 0xf7eee9,
            speed: 1.2,
            zoom: 1.6,
          });

          if (!isCancelled) {
            setState("running");
          }
        }
      } catch (err) {
        console.error("Vanta fog failed", err);
        if (!isCancelled) {
          setState("failed");
        }
      }
    })();

    return () => {
      isCancelled = true;
      motionQuery.removeEventListener("change", handleMotionChange);
      if (effect) {
        try {
          effect.destroy();
        } catch {
          // ignore cleanup issues
        }
      }
    };
  }, [highlightHex, midtoneHex, lowlightHex]);

  const hRgba = houseDef?.fogColors.highlightRgba ?? "rgba(50, 33, 70, 0.22)";
  const mRgba = houseDef?.fogColors.midtoneRgba ?? "rgba(135, 61, 61, 0.25)";
  const lRgba = houseDef?.fogColors.lowlightRgba ?? "rgba(175, 135, 14, 0.22)";

  const staticGradientStyle: React.CSSProperties = {
    backgroundColor: "#f7eee9",
    backgroundImage: `
      radial-gradient(circle at 20% 30%, ${hRgba} 0%, transparent 60%),
      radial-gradient(circle at 80% 40%, ${mRgba} 0%, transparent 65%),
      radial-gradient(circle at 50% 85%, ${lRgba} 0%, transparent 60%)
    `,
  };

  return (
    <div
      ref={vantaRef}
      data-vanta-state={state}
      className="fixed inset-0 pointer-events-none"
      style={{
        zIndex: -10,
        ...(state === "reduced-motion" || state === "failed" ? staticGradientStyle : {}),
      }}
      aria-hidden="true"
    />
  );
}
