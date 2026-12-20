// Stand-in letters, grouped by width, so a scrambled word is about as dense as the real one.
const NARROW = "il|!:;"
const LOWER = "abcdeghknopqsuvxyz"
const UPPER = "ABCDEFGHKNPRSTVXYZ23456789#%&"

const pick = (pool: string, random: () => number) => pool[Math.floor(random() * pool.length)]

// What to show in place of each character, or null where the real one shows. Characters settle
// from left to right as progress goes from 0 to 1. Spaces never change, so lines wrap as usual.
export function scramble(text: string, progress: number, random: () => number = Math.random): (string | null)[] {
    const characters = [...text]
    return characters.map((character, index) => {
        if (/\s/.test(character) || progress >= (index + 1) / characters.length) return null
        if (/[ijltfrI.,:;'’|!-]/.test(character)) return pick(NARROW, random)
        return pick(/[a-z]/.test(character) ? LOWER : UPPER, random)
    })
}
