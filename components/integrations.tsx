import { cn } from "@/lib/utils";
import { ArrowUpRightIcon } from "lucide-react";

type Source = {
  src: string;
  name: string;
  isInvertable?: boolean;
};

const data: Source[] = [
  {
    name: "Awwwards",
    src: "https://storage.efferd.com/logo/vercel.svg",
    isInvertable: true,
  },
  {
    name: "Dribbble",
    src: "https://storage.efferd.com/logo/openai.svg",
    isInvertable: true,
  },
  {
    name: "Behance",
    src: "https://storage.efferd.com/logo/supabase.svg",
  },
  {
    name: "Typewolf",
    src: "https://storage.efferd.com/logo/github.svg",
    isInvertable: true,
  },
  {
    name: "Godly",
    src: "https://storage.efferd.com/logo/notion.svg",
  },
  {
    name: "Onepagelove",
    src: "https://storage.efferd.com/logo/gmail.svg",
  },
  {
    name: "CollectUI",
    src: "https://storage.efferd.com/logo/google-maps.svg",
  },
  {
    name: "Landingfolio",
    src: "https://storage.efferd.com/logo/neon.svg",
  },
];

export function Integrations() {
  return (
    <section id="integrations" className="flex flex-col items-center justify-center gap-6 py-24">
      <div className="max-w-xl space-y-2 px-4 text-center">
        <h2 className="font-semibold text-4xl tracking-tight">
          Find curated resources
        </h2>
        <p className="text-base text-muted-foreground md:text-lg">
          Hand-picked project ideas from the best corners of the internet
        </p>
      </div>

      <div className="flex flex-col justify-center rounded-full border bg-secondary dark:bg-secondary/10">
        <div className="mask-l-from-90 mask-r-from-90 flex items-center justify-center -space-x-4 p-1">
          {data.map((item) => (
            <div
              className="relative z-0 transition-transform hover:z-10 hover:scale-110"
              key={item.name}
            >
              <div className="flex size-12 items-center justify-center overflow-hidden rounded-full border bg-card shadow-sm md:size-16">
                <img
                  alt={item.name}
                  className={cn(
                    "pointer-events-auto size-5 select-none object-contain md:size-6",
                    item.isInvertable && "dark:invert"
                  )}
                  height="auto"
                  src={item.src}
                  width="auto"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
      <a
        href="/docs#about"
        className="inline-flex items-center gap-1 rounded-full bg-foreground px-5 py-2.5 text-sm font-medium text-background transition-opacity hover:opacity-90"
      >
        Start exploring
        <ArrowUpRightIcon className="size-4" />
      </a>
    </section>
  );
}
