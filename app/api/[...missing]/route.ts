import { response } from "@/lib/helperFunction"

// Unknown /api/* addresses answer in the API's own format, not with the website's 404 page.
const missing = () => response(false, 404, "This endpoint doesn't exist.")

export { missing as DELETE, missing as GET, missing as PATCH, missing as POST, missing as PUT }
