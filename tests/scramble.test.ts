import assert from "node:assert/strict"
import { test } from "node:test"
import { scramble } from "../components/motion/scramble.ts"

const TEXT = "AI is moving fast."

test("every letter starts scrambled, but spaces stay", () => {
    const letters = scramble(TEXT, 0)
    assert.equal(letters.length, TEXT.length)
    letters.forEach((letter, index) => assert.equal(letter === null, TEXT[index] === " "))
})

test("letters settle from left to right and all end up real", () => {
    const half = scramble(TEXT, 0.5)
    assert.ok(half.slice(0, 9).every((letter) => letter === null))
    assert.ok(half.slice(9).some((letter) => letter !== null))
    assert.ok(scramble(TEXT, 1).every((letter) => letter === null))
})
