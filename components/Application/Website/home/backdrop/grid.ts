// The generated files store a grid of colours as "aabbcc…" per column. This makes them
// columns of "#aabbcc".
export const toColumns = (packed: string[]) => packed.map((column) => column.match(/.{6}/g)!.map((colour) => `#${colour}`))

export function toRgb(colour: string) {
    const rgb = parseInt(colour.slice(1), 16)
    return [rgb >> 16, (rgb >> 8) & 255, rgb & 255]
}
