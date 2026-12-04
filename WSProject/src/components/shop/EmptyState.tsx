import { MiniCar } from "@/components/motion/MiniCar";

// Shared "nothing here" block: a little car rolls in and parks on a dashed road, then a title,
// a line of explanation and the next steps (links or buttons passed as children).
export function EmptyState({
  title,
  text,
  eyebrow,
  large = false,
  children,
}: {
  title: string;
  text?: React.ReactNode;
  eyebrow?: string;
  large?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className={`flex flex-col items-start ${large ? "gap-6" : "gap-4 bg-surface px-7 py-10"}`}>
      <div aria-hidden="true" className={`relative w-full overflow-hidden ${large ? "h-20 max-w-md" : "h-14 max-w-64"}`}>
        <span className="absolute inset-x-0 bottom-1 h-0.5 bg-[repeating-linear-gradient(90deg,#cfcbc2_0_14px,transparent_14px_26px)]" />
        <span className={`car-park absolute bottom-1.5 left-[18%] block text-ink ${large ? "w-24" : "w-16"}`}>
          <MiniCar className="block w-full" />
        </span>
      </div>
      {eyebrow && <span className="text-xs tracking-[0.2em] text-muted">{eyebrow}</span>}
      {large ? (
        <h1 className="text-[clamp(32px,5vw,52px)] leading-[1.08] font-light tracking-tight">{title}</h1>
      ) : (
        <p className="text-[15px]">{title}</p>
      )}
      {text && <p className={`max-w-120 leading-relaxed text-muted ${large ? "text-[15px]" : "text-sm"}`}>{text}</p>}
      {children && <div className="flex flex-wrap gap-3 pt-1">{children}</div>}
    </div>
  );
}
