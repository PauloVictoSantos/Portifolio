/**
 * Ponte entre a seção Skills (pirâmide) e o mascote.
 * A pirâmide registra os controles; o mascote usa quando chega ao palco ou quando é escondido.
 */

export interface StagePose {
  x: number;
  y: number;
  face: 1 | -1;
}

export interface PyramidControls {
  /** Joga as caixas uma a uma e devolve onde o boneco terminou. */
  play: () => Promise<StagePose>;
  /** Deixa a pirâmide pronta na hora, sem animação. */
  finish: () => void;
}

let controls: PyramidControls | null = null;

export function registerPyramid(next: PyramidControls | null): void {
  controls = next;
}

export function getPyramid(): PyramidControls | null {
  return controls;
}
