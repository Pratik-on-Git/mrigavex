import test from "node:test"
import assert from "node:assert/strict"
import { STATUS_CODES } from "node:http"
import { STATUS_PAGES, parseStatusCode } from "../lib/statusPages.ts"

test("every status page is for a real error code and has its copy", () => {
    for (const [code, page] of Object.entries(STATUS_PAGES)) {
        assert.ok(Number(code) >= 400 && STATUS_CODES[code], `not an HTTP error: ${code}`)
        assert.ok(page.title && page.description, `no copy: ${code}`)
    }
})

test("only codes with a page are accepted from a URL", () => {
    assert.equal(parseStatusCode("402"), 402)
    assert.equal(parseStatusCode("503"), 503)
    for (const value of ["200", "418", "999", "", "4", "0404", "404.0", " 404", "abc", "constructor", "__proto__"]) {
        assert.equal(parseStatusCode(value), null, value)
    }
})
