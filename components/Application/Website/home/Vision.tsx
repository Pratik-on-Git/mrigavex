import RollLabel from "@/components/motion/RollLabel"
import { HOME_CONTENT } from "@/lib/content/home"
import { ArrowCutout } from "./ArrowCircle"
import CardCarousel from "./CardCarousel"
import { COLOURS } from "./backdrop/colours"
import GradientStill from "./backdrop/GradientStill"
import { toColumns } from "./backdrop/grid"
import VisionBackdrop from "./backdrop/VisionBackdrop"
import ParticleGraphic from "./particles/ParticleGraphic"

const { vision } = HOME_CONTENT

// Dark section: "Think Clearly. Move Deliberately." and the four stages.
export default function Vision() {
    return (
        <section data-stack aria-labelledby="vision-title" className="relative isolate overflow-hidden bg-mx-night text-white">
            <VisionBackdrop>
                <GradientStill columns={toColumns(COLOURS)} />
            </VisionBackdrop>

            <div className="site-wrap py-16 md:py-[100px]">
                <div className="flex flex-wrap items-center justify-between gap-6">
                    <p data-reveal="lines" className="text-xs font-medium uppercase">{vision.eyebrow}</p>
                    <a
                        href="#contact"
                        data-reveal="rise"
                        data-button="clear"
                        className="gradient-outline-clear -m-px flex h-[58px] min-w-[236px] items-center justify-center gap-2.5 px-6 font-medium whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white [--fill:linear-gradient(97.63deg,rgba(32,36,99,0.59)_0%,rgba(56,115,160,0.59)_100%)] [--outline-gradient:linear-gradient(132.48deg,#5B5FAD_0%,#63BBFF_87%)]"
                    >
                        {/* Figma's "leading-trim": centred on the capitals, not the line box. The
                            half pixel makes up for browsers rounding the font's height. */}
                        <span className="relative -top-[0.5px] leading-5 [text-box:trim-both_cap_alphabetic]"><RollLabel>{vision.cta}</RollLabel></span>
                        <ArrowCutout />
                    </a>
                </div>

                <p data-reveal-each="lines" className="mt-10 text-[19.2px] leading-[25px] md:mt-6">
                    {vision.intro.map((line) => (
                        <span key={line} className="block">
                            {line}
                        </span>
                    ))}
                </p>

                <h2 id="vision-title" className="mt-10 flex flex-col gap-5 text-[clamp(3rem,6.72vw,5.625rem)] leading-[0.95] font-medium tracking-[-0.025em] md:mt-[50px] md:leading-[0.91]">
                    <span data-reveal="focus" className="text-[#F7F7F7]">{vision.title[0]}</span>
                    <span data-reveal="deliberate" className="text-[#BCC0FF]">{vision.title[1]}</span>
                </h2>

                <CardCarousel
                    as="ol"
                    labels={vision.steps.map((step) => step.title)}
                    reveal="slide"
                    className="mt-12 md:mt-[75px]"
                    listClassName="md:grid md:grid-cols-2 md:gap-8 lg:grid-cols-4 lg:gap-3"
                >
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
                </CardCarousel>
            </div>
        </section>
    )
}
