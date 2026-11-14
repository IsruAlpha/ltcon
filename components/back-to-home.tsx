import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { cn } from "@/lib/utils"

type BackToHomeProps = {
  className?: string
}

export function BackToHome({ className }: BackToHomeProps) {
  return (
    <Link
      href="/"
      aria-label="Back to Land home"
      className={cn(
        "group text-muted-foreground hover:text-foreground inline-flex w-fit items-center gap-1.5 text-[13px] font-medium transition-colors duration-150",
        className
      )}
    >
      <ArrowLeft
        aria-hidden="true"
        className="size-4 transition-transform duration-150 group-hover:-translate-x-0.5"
      />
      Back to home
    </Link>
  )
}
