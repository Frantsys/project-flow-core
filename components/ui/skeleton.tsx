import { cn } from "cn"

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn(
        // brilho num pseudo-elemento que só translada: compõe na GPU, sem repintar o fundo a cada quadro
        "relative overflow-hidden rounded-md bg-muted after:absolute after:inset-0 after:bg-[linear-gradient(90deg,transparent,color-mix(in_oklab,var(--foreground)_5%,transparent),transparent)] after:animate-[pf-shimmer_1.6s_ease-in-out_infinite] motion-reduce:after:animate-none",
        className
      )}
      {...props}
    />
  )
}

export { Skeleton }
