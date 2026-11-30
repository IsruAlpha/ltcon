import Image from 'next/image'

function BoltIcon() {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 48 48"
            className="inline size-4 -translate-y-0.5"
            aria-hidden="true"
        >
            <path
                fill="currentColor"
                stroke="currentColor"
                strokeLinejoin="round"
                strokeWidth="4"
                d="M19 4h18L26 18h15L17 44l5-19H8z"
            />
        </svg>
    )
}

function GalleryIcon() {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            className="inline size-4 -translate-y-0.5"
            aria-hidden="true"
        >
            <path
                fill="currentColor"
                d="M4 22q-.825 0-1.412-.587T2 20V6h2v14h14v2zm4-4q-.825 0-1.412-.587T6 16V4q0-.825.588-1.412T8 2h12q.825 0 1.413.588T22 4v12q0 .825-.587 1.413T20 18zm5-7l2.5-1.5L18 11V4h-5z"
            />
        </svg>
    )
}

export default function ContentSection() {
    return (
        <>
            {/* ── Desktop ── */}
            <section id="features" className="surface-dark overflow-hidden pt-10 pb-16 md:pb-20">
                <div className="mx-auto max-w-7xl space-y-8 px-6 md:space-y-16">
                    <div className="max-w-2xl max-lg:pr-6">
                        <h2 className="text-balance text-4xl font-medium tracking-tight md:text-5xl lg:text-6xl">Land on your next project by chatting with AI</h2>
                    </div>
                    <div className="grid items-center gap-6 lg:grid-cols-3 lg:gap-20">
                        <div className="relative lg:col-span-2">
                            <div className="relative overflow-hidden p-px">
                                <div className="surface-dark ring-foreground/6.5 before:mask-radial-at-top-left before:mask-radial-from-65% before:mask-radial-[100%_60%] before:ring-foreground before:border-foreground/10 relative rounded-2xl p-2 shadow-xl shadow-black/50 ring before:absolute before:-inset-px before:z-10 before:size-56 before:rounded-tl-2xl before:border-l before:border-t">
                                    <div className="bg-foreground/2 z-1 absolute inset-0 rounded-2xl" />
                                    <Image
                                        className="surface-dark aspect-15/8 relative rounded-2xl"
                                        src="/about-dashboard.png"
                                        alt="Land dashboard — discover, build, ship project ideas"
                                        width={1920}
                                        height={1080}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="relative space-y-4">
                            <p className="text-muted-foreground text-balance text-2xl">Land discovers the best project ideas from across the web, matches them to your skills, and helps you go from discovery to shipped product — all in one place.</p>

                            <div className="grid gap-4 pt-6 sm:grid-cols-2">
                                <p className="text-muted-foreground text-balance">
                                    <span className="text-foreground font-medium">
                                        <GalleryIcon /> Curated.
                                    </span>{' '}
                                    Hand-picked ideas from 40+ premium sources.
                                </p>

                                <p className="text-muted-foreground text-balance">
                                    <span className="text-foreground font-medium">
                                        <BoltIcon /> Fast.
                                    </span>{' '}
                                    Describe your skills and find your next build in seconds.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── Mobile ── */}
            <section className="content-mobile" id="features-mobile">
                <div className="content-mobile__container">
                    <div className="content-mobile__header">
                        <h2 className="content-mobile__title">Land on your next project by chatting with AI</h2>
                        <p className="content-mobile__subtitle">Land discovers the best project ideas from across the web, matches them to your skills, and helps you go from discovery to shipped product — all in one place.</p>
                    </div>

                    <div className="content-mobile__image">
                        <Image
                            className="content-mobile__image-img"
                            src="/about-dashboard.png"
                            alt="Land dashboard — discover, build, ship project ideas"
                            width={768}
                            height={432}
                        />
                    </div>

                    <div className="content-mobile__features">
                        <div className="content-mobile__feature">
                            <svg
                                className="content-mobile__feature-icon"
                                width="18"
                                height="18"
                                viewBox="0 0 24 24"
                                fill="currentColor"
                                aria-hidden="true"
                            >
                                <path
                                    fill="currentColor"
                                    d="M4 22q-.825 0-1.412-.587T2 20V6h2v14h14v2zm4-4q-.825 0-1.412-.587T6 16V4q0-.825.588-1.412T8 2h12q.825 0 1.413.588T22 4v12q0 .825-.587 1.413T20 18zm5-7l2.5-1.5L18 11V4h-5z"
                                />
                            </svg>
                            <span className="content-mobile__feature-text">
                                <span className="text-foreground font-medium">Curated.</span> Hand-picked ideas from 40+ premium sources.
                            </span>
                        </div>

                        <div className="content-mobile__feature">
                            <svg
                                className="content-mobile__feature-icon"
                                width="18"
                                height="18"
                                viewBox="0 0 48 48"
                                fill="currentColor"
                                aria-hidden="true"
                            >
                                <path
                                    fill="currentColor"
                                    stroke="currentColor"
                                    strokeLinejoin="round"
                                    strokeWidth="4"
                                    d="M19 4h18L26 18h15L17 44l5-19H8z"
                                />
                            </svg>
                            <span className="content-mobile__feature-text">
                                <span className="text-foreground font-medium">Fast.</span> Describe your skills and find your next build in seconds.
                            </span>
                        </div>
                    </div>
                </div>
            </section>
        </>
    )
}
