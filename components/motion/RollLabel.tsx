// A label that rolls over to a copy of itself when its link or button is hovered. At rest it's
// just the text. The movement and the copy's colour are in app/globals.css (.label-roll).
export default function RollLabel({ children }: { children: string }) {
    return (
        <span className="label-roll">
            <span data-label={children}>{children}</span>
        </span>
    )
}
