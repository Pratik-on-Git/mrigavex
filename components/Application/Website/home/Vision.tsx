import { HOME_CONTENT } from "@/lib/content/home"
import { ArrowCutout } from "./ArrowCircle"
import VisionBackdrop from "./backdrop/VisionBackdrop"
import ParticleGraphic from "./particles/ParticleGraphic"

const { vision } = HOME_CONTENT

// The button's 1px gradient outline. It sits outside the 234×56 box, as in the design, and
// is a masked ring because the button's fill is see-through: a gradient behind the whole
// button would tint it.
const CTA_OUTLINE =
    "before:pointer-events-none before:absolute before:-inset-px before:rounded-[9px] before:bg-[linear-gradient(132.48deg,#5B5FAD_0%,#63BBFF_87%)] before:p-px before:[mask:linear-gradient(#000_0_0)_content-box_exclude,linear-gradient(#000_0_0)]"

// Dark section: "Think Clearly. Move Deliberately." and the four stages.
export default function Vision() {
    return (
        <section aria-labelledby="vision-title" className="relative isolate overflow-hidden bg-mx-night text-white">
            <VisionBackdrop />

            <div className="site-wrap py-16 md:py-[100px]">
                <div className="flex flex-wrap items-center justify-between gap-6">
                    <p className="text-xs font-medium uppercase">{vision.eyebrow}</p>
                    {/* The radius is written out because the theme's rounded-lg is 10px, not 8. */}
                    <a
                        href="#contact"
                        className={`relative flex h-14 min-w-[234px] items-center justify-center gap-2.5 rounded-[8px] bg-[linear-gradient(97.63deg,rgba(32,36,99,0.59)_0%,rgba(56,115,160,0.59)_100%)] px-6 font-medium whitespace-nowrap transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${CTA_OUTLINE}`}
                    >
                        {/* Figma's "leading-trim": centred on the capitals, not the line box. The
                            half pixel makes up for browsers rounding the font's height. */}
                        <span className="relative -top-[0.5px] leading-5 [text-box:trim-both_cap_alphabetic]">{vision.cta}</span>
                        <ArrowCutout />
                    </a>
                </div>

                <p className="mt-10 text-[19.2px] leading-[25px] md:mt-6">
                    {vision.intro.map((line) => (
                        <span key={line} className="block">
                            {line}
                        </span>
                    ))}
                </p>

                <h2 id="vision-title" className="mt-10 flex flex-col gap-5 text-[clamp(3rem,6.72vw,5.625rem)] leading-[0.95] font-medium tracking-[-0.025em] md:mt-[50px] md:leading-[0.91]">
                    <span className="text-[#F7F7F7]">{vision.title[0]}</span>
                    <span className="text-[#BCC0FF]">{vision.title[1]}</span>
                </h2>

                <ol className="mt-12 grid gap-8 sm:grid-cols-2 md:mt-[75px] lg:grid-cols-4 lg:gap-3">
                    {vision.steps.map((step) => (
                        <li key={step.title}>
                            <div className="relative isolate aspect-square overflow-hidden rounded-2xl bg-mx-navy">
                                <ParticleGraphic src={step.image.src} behaviour={step.particles} />
                                {step.tint && <div aria-hidden className="pointer-events-none absolute inset-0 mix-blend-color" style={{ backgroundColor: step.tint }} />}
                            </div>
                            <h3 className="mt-4 text-2xl leading-none font-semibold tracking-[-0.025em] text-[#F7F7F7] uppercase">{step.title}</h3>
                            <p className="mt-6 text-[19.2px] leading-[25px]">{step.body}</p>
                        </li>
                    ))}
                </ol>
            </div>
        </section>
    )
}
