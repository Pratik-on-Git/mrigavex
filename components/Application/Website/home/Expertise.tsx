import IconSwap from "@/components/motion/IconSwap"
import RollLabel from "@/components/motion/RollLabel"
import { ArrowRightIcon, Link2Icon } from "lucide-react"
import { HOME_CONTENT } from "@/lib/content/home"
import ArrowCircle from "./ArrowCircle"
import CardCarousel from "./CardCarousel"
import ParticleGraphic from "./particles/ParticleGraphic"
import TopicLink from "./TopicLink"

const { expertise, practice } = HOME_CONTENT

// Light section: the three practice cards, then "Expertise that connects".
// Each card's button and each practice link sends the visitor to the contact
// form with that topic: the design has no detail pages for them to open yet.
export default function Expertise() {
    return (
        <section id="expertise" data-stack aria-labelledby="expertise-title" className="relative bg-mx-mist text-mx-navy">
            <div className="site-wrap py-16 md:py-[100px]">
                <p data-reveal="lines" className="text-xs font-medium uppercase">{expertise.eyebrow}</p>

                <div className="mt-10 flex flex-col gap-6 md:mt-[50px] lg:flex-row lg:items-end lg:justify-between">
                    <h2 id="expertise-title" data-reveal-each="lines" className="flex flex-col gap-[15.84px] text-[clamp(2.25rem,4.73vw,3.96rem)] leading-[1] tracking-[-0.025em] md:leading-[0.91]">
                        <span className="text-black">{expertise.title[0]}</span>
                        <span className="font-medium text-mx-indigo">{expertise.title[1]}</span>
                    </h2>
                    <p data-reveal="lines" className="max-w-[330px] text-xl leading-[26px]">{expertise.support}</p>
                </div>

                <CardCarousel
                    labels={expertise.cards.map((card) => card.title)}
                    reveal="card"
                    className="mt-10 md:mt-[50px]"
                    listClassName="md:grid md:gap-6 lg:grid-cols-3"
                >
                    {expertise.cards.map((card) => (
                        <li key={card.id} id={card.id} className="flex flex-col overflow-hidden rounded-2xl bg-mx-navy">
                            <div className="relative aspect-[364/286]">
                                <ParticleGraphic src={card.image.src} behaviour={card.particles} />
                            </div>
                            <div className="flex flex-1 flex-col p-6">
                                <h3 className="text-[clamp(1.75rem,2.7vw,2.25rem)] leading-none tracking-[-0.025em] text-[#F7F7F7] lg:min-h-[108px]">{card.title}</h3>
                                <p className="mt-6 mb-8 leading-[21px] text-mx-sky">{card.body}</p>
                                <TopicLink
                                    topic={card.topic}
                                    button="light"
                                    className="mt-auto flex h-14 items-center justify-between gap-2.5 rounded-lg bg-white px-6 font-medium text-mx-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                                >
                                    <RollLabel>{card.cta}</RollLabel>
                                    <ArrowCircle className="bg-mx-navy text-white" />
                                </TopicLink>
                            </div>
                        </li>
                    ))}
                </CardCarousel>

                <div id="practice" data-reveal="draw" className="mt-16 grid gap-10 border-t-2 border-mx-rule pt-16 md:mt-[75px] md:pt-[75px] lg:grid-cols-[470px_1fr] lg:gap-[99px]">
                    <div>
                        <p data-reveal="lines" className="text-xs font-medium uppercase">{practice.eyebrow}</p>
                        <h2 data-reveal="connect" className="mt-10 text-[clamp(2.25rem,3.73vw,3.125rem)] leading-[1.2] font-medium tracking-[-0.025em] md:mt-[50px]">
                            {practice.titleStart}{" "}
                            <span className="inline-flex translate-y-[-0.08em] items-center gap-2 align-middle">
                                <Link2Icon className="size-[45px] -rotate-45 text-[#318ED5]" strokeWidth={2.25} aria-hidden />
                                <a
                                    href="#contact"
                                    data-button="pill"
                                    className="flex h-14 items-center rounded-full bg-[linear-gradient(95.03deg,#318ED5_0%,#8187EA_100%)] px-[33px] text-base font-medium tracking-normal whitespace-nowrap text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mx-navy"
                                >
                                    <RollLabel>{practice.pill}</RollLabel>
                                </a>
                            </span>{" "}
                            {practice.titleEnd}
                        </h2>
                        <p data-reveal="lines" className="mt-9 max-w-[470px] text-xl leading-[26px] text-mx-cobalt">{practice.body}</p>
                    </div>

                    <ul data-reveal-each="draw" className="group/list flex flex-col justify-center">
                        {practice.links.map((link) => (
                            <li key={link.label} className="border-b border-mx-rule">
                                <TopicLink
                                    topic={link.topic}
                                    className="flex items-center justify-between gap-6 py-7 text-lg font-medium transition-[color,opacity] duration-300 group-hover/list:not-hover:opacity-40 hover:text-mx-cobalt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mx-navy"
                                >
                                    <span data-reveal="lines">{link.label}</span>
                                    <IconSwap icon={ArrowRightIcon} className="size-5" strokeWidth={1.5} />
                                </TopicLink>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </section>
    )
}
