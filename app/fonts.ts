import { Geist, Geist_Mono } from "next/font/google"

// Geist is the typeface for the whole app (public site, auth and admin);
// Geist Mono for codes, references and figures. Exposed as CSS variables and
// mapped to Tailwind's font-sans / font-mono in globals.css.
const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"], display: "swap" })
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"], display: "swap" })

// For the <html> of the root layout, and of global-error, which replaces that layout.
export const fontVariables = `${geistSans.variable} ${geistMono.variable}`
