/** p5 1.x est livré sans types : seulement ce que le métier utilise. */
declare module "p5" {
  export interface Graphics {
    width: number
    height: number
    drawingContext: CanvasRenderingContext2D
    elt: HTMLCanvasElement
    pixelDensity(densite: number): void
    noStroke(): void
    stroke(...couleur: (number | string)[]): void
    strokeWeight(epaisseur: number): void
    fill(...couleur: (number | string)[]): void
    background(...couleur: (number | string)[]): void
    rect(x: number, y: number, l: number, h: number, rayon?: number): void
    line(x1: number, y1: number, x2: number, y2: number): void
    ellipse(x: number, y: number, l: number, h?: number): void
    clear(): void
    remove(): void
  }

  export default class P5 implements Graphics {
    constructor(dessin: (p: P5) => void, hote: HTMLElement)
    setup: () => void
    draw: () => void
    width: number
    height: number
    deltaTime: number
    drawingContext: CanvasRenderingContext2D
    elt: HTMLCanvasElement
    createCanvas(l: number, h: number): { elt: HTMLCanvasElement }
    createGraphics(l: number, h: number): Graphics
    resizeCanvas(l: number, h: number, sansRedessiner?: boolean): void
    pixelDensity(densite: number): void
    image(source: Graphics, x: number, y: number, l: number, h: number): void
    noStroke(): void
    stroke(...couleur: (number | string)[]): void
    strokeWeight(epaisseur: number): void
    fill(...couleur: (number | string)[]): void
    background(...couleur: (number | string)[]): void
    rect(x: number, y: number, l: number, h: number, rayon?: number): void
    line(x1: number, y1: number, x2: number, y2: number): void
    ellipse(x: number, y: number, l: number, h?: number): void
    clear(): void
    noise(x: number, y?: number, z?: number): number
    noiseSeed(graine: number): void
    random(a?: number, b?: number): number
    randomSeed(graine: number): void
    noLoop(): void
    loop(): void
    isLooping(): boolean
    redraw(): void
    save(source: Graphics, nom: string): void
    remove(): void
  }
}
