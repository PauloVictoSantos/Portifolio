/**
 * Ponte entre a seção Skills (pirâmide) e o mascote livre.
 * A pirâmide registra o play(); o mascote consome quando chega ao palco.
 */

export interface StagePose {
  x: number;
  y: number;
  face: 1 | -1;
}

type PlayFn = () => Promise<StagePose>;

let play: PlayFn | null = null;

export function registerPyramidPlay(fn: PlayFn | null): void {
  play = fn;
}

export function getPyramidPlay(): PlayFn | null {
  return play;
}
