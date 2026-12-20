// How one public page replaces another ("Color stack"). Pass one of these as a <Link>'s
// transitionTypes, or to router.push. The animations are in app/globals.css, under
// "Page transitions". Links without one, like those to sign-in and admin, switch instantly.

// The new page rises over the old one. For almost every link.
export const PAGE_FORWARD = ["page-forward"]
// The old page drops away from the new one. For links that say they go back, like "Back to insights".
export const PAGE_BACK = ["page-back"]
