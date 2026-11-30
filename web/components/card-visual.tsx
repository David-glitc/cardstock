"use client";

import dynamic from "next/dynamic";

const Card3D = dynamic(() => import("./card-3d"), {
  ssr: false,
  loading: () => <div className="skeleton h-full w-full rounded-[26px]" />,
});

export function CardVisual({
  src,
  alt,
  className = "",
}: {
  src?: string;
  alt: string;
  className?: string;
}) {
  if (!src) {
    return <div className={`relative aspect-[3/4] rounded-[26px] bg-[linear-gradient(135deg,#0052ff,#0a0c10)] ${className}`} aria-label={alt} role="img" />;
  }
  return (
    <div className={`relative aspect-[3/4] ${className}`}>
      <Card3D src={src} alt={alt} />
    </div>
  );
}