// Takes a piece of plain text apart so that its lines or words can move, and puts it back.
// GSAP's SplitText isn't used because it measures words as separate boxes, which was enough to
// wrap some paragraphs differently from the browser: they jumped when they were put back.
// restore() returns the very same text node, so React never notices.

type Split = { pieces: HTMLElement[]; restore: () => void }

function textOf(element: HTMLElement) {
    const node = element.firstChild
    return element.childNodes.length === 1 && node instanceof Text ? node : null
}

function replace(element: HTMLElement, node: Text, contents: Node[]) {
    element.replaceChildren(...contents)
    return () => element.replaceChildren(node)
}

// Where the browser broke the text. Looked up letter by letter, because it also breaks after
// hyphens and dashes. A space at the end of a line takes no room and is left out.
function linesOf(node: Text): string[] {
    const range = document.createRange()
    const starts: number[] = []
    let bottom = -Infinity
    for (let i = 0; i < node.length; i++) {
        range.setStart(node, i)
        range.setEnd(node, i + 1)
        const box = range.getBoundingClientRect()
        if (box.width === 0 || (box.top + box.bottom) / 2 < bottom) continue
        starts.push(i)
        bottom = box.bottom
    }
    return starts.map((start, i) => node.data.slice(start, starts[i + 1]).trim())
}

// The window a piece rises into, and the piece. Shaped by .text-slot in app/globals.css.
function slot(text: string, display: string) {
    const outer = document.createElement("span")
    const inner = document.createElement("span")
    outer.className = "text-slot"
    outer.style.display = inner.style.display = display
    inner.textContent = text
    outer.append(inner)
    return { outer, inner }
}

export function splitLines(element: HTMLElement): Split {
    const node = textOf(element)
    if (!node) return { pieces: [element], restore: () => {} }
    const slots = linesOf(node).map((line) => slot(line, "block"))
    return { pieces: slots.map(({ inner }) => inner), restore: replace(element, node, slots.map(({ outer }) => outer)) }
}

// Words with a slot each. They stay on the lines they were on.
export function splitWords(element: HTMLElement): Split {
    const node = textOf(element)
    if (!node) return { pieces: [element], restore: () => {} }
    const pieces: HTMLElement[] = []
    const lines = linesOf(node).map((line) => {
        const row = document.createElement("span")
        row.style.cssText = "display:block;white-space:nowrap"
        line.split(" ").forEach((word, i) => {
            const { outer, inner } = slot(word, "inline-block")
            if (i > 0) row.append(" ")
            row.append(outer)
            pieces.push(inner)
        })
        return row
    })
    return { pieces, restore: replace(element, node, lines) }
}

// Words that only change how they look. Plain inline spans, so the text wraps as it did, and
// goes on doing so if the window changes.
export function wrapWords(element: HTMLElement): Split {
    const node = textOf(element)
    if (!node) return { pieces: [element], restore: () => {} }
    const pieces: HTMLElement[] = []
    const contents = node.data.split(" ").flatMap((word, i) => {
        const span = document.createElement("span")
        span.textContent = word
        pieces.push(span)
        return i > 0 ? [document.createTextNode(" "), span] : [span]
    })
    return { pieces, restore: replace(element, node, contents) }
}
