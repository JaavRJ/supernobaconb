"use client";

import { useCallback, useEffect, useRef } from "react";
import { usePlayer } from "@/components/player/PlayerProvider";

/**
 * Devuelve una función que se llama justo antes de sonar algo en la radio: pausa el reproductor
 * del sitio y cualquier otro <audio data-radio>, para que nunca suenen dos cosas a la vez.
 */
export function useClaimAudio() {
  const { isPlaying, togglePlay } = usePlayer();
  const player = useRef({ isPlaying, togglePlay });

  useEffect(() => {
    player.current = { isPlaying, togglePlay };
  });

  return useCallback((except?: HTMLMediaElement | null) => {
    if (player.current.isPlaying) player.current.togglePlay();
    document.querySelectorAll<HTMLMediaElement>("audio[data-radio]").forEach((a) => {
      if (a !== except) a.pause();
    });
  }, []);
}
