import type { HTMLAttributes } from "react";
export default function Skeleton({
    className = "",
    ...props
}: HTMLAttributes<HTMLDivElement>) {
    return (
        <div
        aria-hidden="true"
        className={`animate-shimmer motion-reduce:animate-none bg-[length:200%_100%] bg-linear-to-r from-slate-200 via-slate-100 to-slate-200 ${className}`.trim()}
        {...props}
        />
    );
}