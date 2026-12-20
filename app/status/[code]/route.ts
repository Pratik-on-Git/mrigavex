import { statusDocument } from "@/lib/statusDocument"
import { parseStatusCode } from "@/lib/statusPages"

// /status/503 answers with the 503 page and a real 503. A web server or CDN in front of the
// site can use these as its error pages. Codes without a page get the 404.
export async function GET(_request: Request, { params }: RouteContext<"/status/[code]">) {
    const { code } = await params
    return statusDocument(parseStatusCode(code) ?? 404)
}
