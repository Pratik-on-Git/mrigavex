import { cn } from "@/lib/utils"

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"]
const STAGGER_MS = 50

// A number whose digits roll into place. Every digit is a strip of 0 to 9 behind a window one
// line tall, moved by a CSS transition. It rolls up from 0 when it first appears
// (@starting-style; older browsers just show the number) and between values after that.
// Screen readers get the plain number.
export default function Odometer({ value, className }: { value: number; className?: string }) {
    const text = value.toLocaleString("en-GB")
    const characters = [...text]

    return (
        <span className={cn("inline-flex tabular-nums", className)}>
            <span className="sr-only">{text}</span>
            {characters.map((character, index) => {
                // Counted from the right, so the units stay the units when the number gets longer.
                const place = characters.length - 1 - index
                const digit = DIGITS.indexOf(character)
                if (digit < 0) {
                    return (
                        <span key={place} aria-hidden>
                            {character}
                        </span>
                    )
                }
                return (
                    <span key={place} aria-hidden className="h-[1lh] overflow-clip select-none">
                        <span
                            className="block transition-transform duration-900 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none starting:transform-none!"
                            style={{ transform: `translateY(${digit * -10}%)`, transitionDelay: `${place * STAGGER_MS}ms` }}
                        >
                            {DIGITS.map((option) => (
                                <span key={option} className="block">
                                    {option}
                                </span>
                            ))}
                        </span>
                    </span>
                )
            })}
        </span>
    )
}
