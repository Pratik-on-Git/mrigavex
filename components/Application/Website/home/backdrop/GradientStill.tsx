import type { Ref } from "react"

// A grid of colours (columns of "#rrggbb", spread evenly from edge to edge) as a gradient
// that runs both ways. SVG has none, so every column is a vertical gradient, and each cell
// paints its left column, then its right one through a horizontal fade. Both run on under
// the cells that follow, and edges aren't antialiased, because a cell that ended exactly
// where the next begins would show a hairline there. It stretches to its box; the pictures
// are blurs, so that doesn't show. `id` keeps two of these on one page apart.
export default function GradientStill({ id, columns, ref }: { id: string; columns: string[][]; ref?: Ref<SVGSVGElement> }) {
    const last = columns.length - 1
    return (
        <svg ref={ref} viewBox={`0 0 ${last} 1`} preserveAspectRatio="none" shapeRendering="crispEdges" className="absolute inset-0 size-full">
            <defs>
                <linearGradient id={`${id}-ramp`}>
                    <stop stopColor="#fff" stopOpacity="0" />
                    <stop offset=".5" stopColor="#fff" />
                </linearGradient>
                <mask id={`${id}-fade`} x="0" y="0" width="1" height="1" maskContentUnits="objectBoundingBox">
                    <path fill={`url(#${id}-ramp)`} d="M0 0h1v1H0z" />
                </mask>
                {columns.map((column, x) => (
                    <linearGradient key={x} id={`${id}-c${x}`} x2="0" y2="1">
                        {column.map((colour, y) => (
                            <stop key={y} offset={(y / (column.length - 1)).toFixed(4)} stopColor={colour} />
                        ))}
                    </linearGradient>
                ))}
            </defs>
            {columns.slice(0, last).map((_, x) => (
                <g key={x}>
                    <path fill={`url(#${id}-c${x})`} d={`M${x} 0H${last}V1H${x}z`} />
                    <path fill={`url(#${id}-c${x + 1})`} mask={`url(#${id}-fade)`} d={`M${x} 0h2v1h-2z`} />
                </g>
            ))}
        </svg>
    )
}
