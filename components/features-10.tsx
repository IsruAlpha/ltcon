import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ArrowUp, Globe, Play, Plus, Signature, Sparkles } from 'lucide-react'
import Image from 'next/image'

const MESCHAC_AVATAR = 'https://avatars.githubusercontent.com/u/47919550?v=4'

// Logos of underrated startups featured in our project section
const STARTUP_LOGOS = [
    { src: 'https://www.google.com/s2/favicons?domain=crisp.im&sz=128', alt: 'Crisp' },
    { src: 'https://www.google.com/s2/favicons?domain=mobbin.com&sz=128', alt: 'Mobbin' },
    { src: 'https://www.google.com/s2/favicons?domain=cosmos.so&sz=128', alt: 'Cosmos' },
    { src: 'https://www.google.com/s2/favicons?domain=saaspo.com&sz=128', alt: 'Saaspo' },
]

export default function Features() {
    return (
        <section>
            <div className="py-24">
                <div className="mx-auto w-full max-w-3xl px-6">
                    <h2 className="text-foreground text-balance text-3xl font-normal md:text-4xl">
                        A better way to discover ideas <span className="text-muted-foreground">worth building</span>
                    </h2>
                    <div className="mt-12 grid gap-12 sm:grid-cols-2 sm:items-start">
                        <div className="col-span-full space-y-4">
                            <Card
                                variant="soft"
                                className="overflow-hidden px-6 sm:col-span-2"
                            >
                                <div className="mask-b-from-75% mx-auto -mt-2 max-w-sm px-2 pt-8">
                                    <AIAssistantIllustration />
                                </div>
                            </Card>
                            <div className="max-w-md sm:col-span-3">
                                <h3 className="text-foreground text-lg font-normal">Browse our 300+ resources</h3>
                                <p className="text-muted-foreground mt-3 text-balance">Describe what you're looking for. Land searches every source so you only see what fits.</p>
                            </div>
                        </div>
                        <div className="grid grid-rows-[1fr_auto] space-y-4">
                            <Card
                                variant="soft"
                                className="h-64 overflow-hidden p-6"
                            >
                                <MeetingIllustration />
                            </Card>
                            <div>
                                <h3 className="text-foreground text-lg font-normal">Curated sources</h3>
                                <p className="text-muted-foreground mt-3 text-balance">Every major design gallery, award site, and inspiration hub in one place. Updated daily.</p>
                            </div>
                        </div>

                        <div className="grid grid-rows-[1fr_auto] space-y-4">
                            <Card
                                variant="soft"
                                className="h-64 overflow-hidden p-6"
                            >
                                <CodeReviewIllustration />
                            </Card>
                            <div>
                                <h3 className="text-foreground text-lg font-normal">Save &amp; organize</h3>
                                <p className="text-muted-foreground mt-3 text-balance">Bookmark ideas into collections, export them as moodboards, and share them with your team.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    )
}

const MeetingIllustration = () => {
    return (
        <Card
            aria-hidden
            className="p-4"
        >
            <div className="relative hidden h-fit">
                <div className="absolute -left-1.5 bottom-1.5 rounded-md border-t border-red-700 bg-red-500 px-1 py-px text-[10px] font-medium text-white shadow-md shadow-red-500/35">PDF</div>
                <div className="bg-linear-to-b h-10 w-8 rounded-md border from-zinc-100 to-zinc-200" />
            </div>
            <div className="mb-0.5 text-sm font-normal">Design gallery sync</div>
            <div className="mb-4 flex gap-2 text-sm">
                <span className="text-muted-foreground">Runs daily at 3:00 AM</span>
            </div>
            <div className="mb-2 flex -space-x-1.5">
                <div className="flex -space-x-1.5">
                    {STARTUP_LOGOS.map((logo) => (
                        <div
                            key={logo.alt}
                            className="bg-background size-7 rounded-full border p-0.5 shadow shadow-zinc-950/5"
                        >
                            <img
                                className="aspect-square rounded-full object-cover"
                                src={logo.src}
                                alt={logo.alt}
                                height="32"
                                width="32"
                            />
                        </div>
                    ))}
                </div>
            </div>
            <div className="text-muted-foreground text-sm font-normal">40+ sources indexed</div>
        </Card>
    )
}

const CodeReviewIllustration = () => {
    return (
        <div
            aria-hidden
            className="relative"
        >
            <Card className="aspect-video w-4/5 translate-y-2 p-3">
                <div className="mb-3 grid grid-cols-[auto_1fr] gap-2">
                    <div className="bg-background size-6 rounded-full border p-0.5 shadow shadow-zinc-950/5">
                        <Image
                            className="aspect-square rounded-full object-cover"
                            src={MESCHAC_AVATAR}
                            alt="M Irung"
                            height="28"
                            width="28"
                        />
                    </div>
                    <div className="flex items-center gap-1">
                        <span className="text-muted-foreground line-clamp-1 text-sm font-normal">Saved to moodboard</span>

                        <span className="text-muted-foreground/75 text-xs">2m</span>
                    </div>
                </div>

                <div className="ml-8 space-y-2">
                    <div className="bg-foreground/10 h-2 rounded-full" />
                    <div className="bg-foreground/10 h-2 w-3/5 rounded-full" />
                    <div className="bg-foreground/10 h-2 w-1/2 rounded-full" />
                </div>

                <Signature className="ml-8 mt-3 size-5" />
            </Card>
            <Card className="aspect-3/5 absolute right-0 top-4 flex w-2/5 translate-y-4 p-2 transition-transform duration-200 ease-in-out group-hover:rotate-3">
                <div className="bg-foreground/5 m-auto flex size-10 rounded-full">
                    <Play className="fill-foreground/50 stroke-foreground/50 m-auto size-4" />
                </div>
            </Card>
        </div>
    )
}

const AIAssistantIllustration = () => {
    return (
        <Card
            aria-hidden
            className="p-4 transition-transform duration-200 group-hover:translate-y-0"
        >
            <div className="max-w-3/4 ml-auto w-fit">
                <p className="border-foreground/5 bg-foreground/5 mb-2 rounded-l-2xl rounded-t-2xl rounded-br border p-4 text-sm font-normal">dark saas landing pages with bold type</p>
                <span className="text-muted-foreground block text-right text-xs">Now</span>
            </div>
            <div className="w-fit">
                <Sparkles className="size-3.5 fill-purple-300 stroke-purple-300" />
                <p className="mt-2 line-clamp-2 text-sm font-normal">Found 128 matches across Awwwards, Dribbble, and 40+ other sources. Scroll through the results below.</p>
            </div>
            <div className="bg-foreground/5 -mx-3 -mb-3 mt-3 space-y-3 rounded-lg p-3">
                <div className="text-muted-foreground text-sm">Ask AI Assistant</div>

                <div className="flex justify-between">
                    <div className="flex gap-2">
                        <Button
                            variant="outline"
                            size="icon"
                            className="size-7 rounded-2xl bg-transparent shadow-none"
                        >
                            <Plus />
                        </Button>
                        <Button
                            variant="outline"
                            size="icon"
                            className="size-7 rounded-2xl bg-transparent shadow-none"
                        >
                            <Globe />
                        </Button>
                    </div>

                    <Button
                        size="icon"
                        className="size-7 rounded-2xl bg-black"
                    >
                        <ArrowUp strokeWidth={3} />
                    </Button>
                </div>
            </div>
        </Card>
    )
}
