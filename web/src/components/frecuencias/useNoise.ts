"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const NOISE_SECONDS = 2;
const BASE_HZ = 330;
const FAKE_HZ = 196;
const SMOOTH = 0.04;

/** La emisora real y las dos falsas; la respuesta la valida siempre el servidor */
const REAL = 40.637;
const FAKES = [33.28, 46.91];
const EMERGE = 0.15;
/** Hz de batido por unidad de dial (2 Hz cada 0.002), suavizado cerca para que casi se quede quieto */
const BEAT_PER_UNIT = 1000;
const BEAT_SOFT = 0.004;
const BEAT_MAX = 40;

const clamp01 = (n: number) => Math.min(Math.max(n, 0), 1);

function beatFor(distance: number): number {
  const hz = BEAT_PER_UNIT * distance * Math.min(1, distance / BEAT_SOFT);
  return Math.min(hz, BEAT_MAX);
}

/** 0 fuera del alcance, 1 sobre la frecuencia */
function reach(distance: number): number {
  const t = clamp01(1 - distance / EMERGE);
  return t * t * (3 - 2 * t);
}

function noiseFor(distance: number, fakeNear: boolean): number {
  if (fakeNear) return 0.13;
  const far = 0.17 - 0.05 * clamp01(1 - distance / EMERGE);
  if (distance >= 0.01) return far;
  return 0.012 + (far - 0.012) * (distance / 0.01) ** 2;
}

/**
 * Estática generada con WebAudio. Cerca de la emisora real emerge un batido de dos tonos que se
 * enlentece hasta quedar quieto en la frecuencia exacta; las emisoras falsas tiemblan siempre.
 * El contexto se crea solo al llamar a `start` (un gesto del usuario) y se cierra al desmontar.
 */
export function useNoise() {
  const ctxRef = useRef<AudioContext | null>(null);
  const noiseGainRef = useRef<GainNode | null>(null);
  const toneGainRef = useRef<GainNode | null>(null);
  const beatOscRef = useRef<OscillatorNode | null>(null);
  const fakeGainRef = useRef<GainNode | null>(null);
  const freqRef = useRef(0);
  const [active, setActive] = useState(false);

  const apply = useCallback(() => {
    const ctx = ctxRef.current;
    const noise = noiseGainRef.current;
    const tone = toneGainRef.current;
    const beat = beatOscRef.current;
    const fake = fakeGainRef.current;
    if (!ctx || !noise || !tone || !beat || !fake) return;
    const now = ctx.currentTime;
    const freq = freqRef.current;
    const distance = Math.abs(freq - REAL);
    const fakeDistance = Math.min(...FAKES.map((f) => Math.abs(freq - f)));
    const fakeReach = reach(fakeDistance);

    noise.gain.setTargetAtTime(noiseFor(distance, fakeReach > 0.02), now, SMOOTH);
    tone.gain.setTargetAtTime(reach(distance) ** 2 * 0.11, now, SMOOTH);
    beat.frequency.setTargetAtTime(BASE_HZ + beatFor(distance), now, SMOOTH);
    fake.gain.setTargetAtTime(fakeReach ** 2 * 0.1, now, SMOOTH);
  }, []);

  const setFrequency = useCallback(
    (freq: number) => {
      freqRef.current = freq;
      apply();
    },
    [apply],
  );

  const stop = useCallback(() => {
    const ctx = ctxRef.current;
    ctxRef.current = null;
    noiseGainRef.current = null;
    toneGainRef.current = null;
    beatOscRef.current = null;
    fakeGainRef.current = null;
    setActive(false);
    ctx?.close().catch(() => {});
  }, []);

  const start = useCallback(async () => {
    if (ctxRef.current) return;
    const ctx = new AudioContext();
    ctxRef.current = ctx;

    const master = ctx.createDynamicsCompressor();
    master.connect(ctx.destination);

    const buffer = ctx.createBuffer(1, ctx.sampleRate * NOISE_SECONDS, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 2200;
    band.Q.value = 0.4;
    const noiseGain = ctx.createGain();
    source.connect(band).connect(noiseGain).connect(master);

    // Portadora real: un tono fijo y otro que se desafina con la distancia
    const toneGain = ctx.createGain();
    const fixed = ctx.createOscillator();
    fixed.type = "sine";
    fixed.frequency.value = BASE_HZ;
    const fixedHalf = ctx.createGain();
    // Mezcla desigual: si quedan en contrafase al aquietarse, el tono no se cancela
    fixedHalf.gain.value = 0.65;
    const beat = ctx.createOscillator();
    beat.type = "sine";
    beat.frequency.value = BASE_HZ + BEAT_MAX;
    const beatHalf = ctx.createGain();
    beatHalf.gain.value = 0.35;
    fixed.connect(fixedHalf).connect(toneGain);
    beat.connect(beatHalf).connect(toneGain);
    toneGain.connect(master);

    // Emisoras falsas: portadora grave con vibrato y trémolo que nunca se aquietan
    const fakeGain = ctx.createGain();
    const fakeOsc = ctx.createOscillator();
    fakeOsc.type = "triangle";
    fakeOsc.frequency.value = FAKE_HZ;
    const vibrato = ctx.createOscillator();
    vibrato.frequency.value = 5.3;
    const vibratoDepth = ctx.createGain();
    vibratoDepth.gain.value = 14;
    vibrato.connect(vibratoDepth).connect(fakeOsc.frequency);
    const tremolo = ctx.createOscillator();
    tremolo.frequency.value = 3.1;
    const tremoloDepth = ctx.createGain();
    tremoloDepth.gain.value = 0.35;
    const tremoloMix = ctx.createGain();
    tremoloMix.gain.value = 0;
    tremolo.connect(tremoloDepth).connect(tremoloMix.gain);
    fakeOsc.connect(tremoloMix).connect(fakeGain).connect(master);
    const bias = ctx.createConstantSource();
    bias.offset.value = 0.65;
    bias.connect(tremoloMix.gain);

    noiseGain.gain.value = 0;
    toneGain.gain.value = 0;
    fakeGain.gain.value = 0;
    noiseGainRef.current = noiseGain;
    toneGainRef.current = toneGain;
    beatOscRef.current = beat;
    fakeGainRef.current = fakeGain;
    source.start();
    fixed.start();
    beat.start();
    fakeOsc.start();
    vibrato.start();
    tremolo.start();
    bias.start();
    apply();
    setActive(true);
    if (ctx.state === "suspended") await ctx.resume().catch(() => {});
  }, [apply]);

  useEffect(
    () => () => {
      ctxRef.current?.close().catch(() => {});
      ctxRef.current = null;
    },
    [],
  );

  return { active, start, stop, setFrequency };
}
