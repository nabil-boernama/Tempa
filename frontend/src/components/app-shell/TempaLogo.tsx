import Image from "next/image";

// Logo resmi dari Figma Yuki ("Tempa · Logo Utama"), latar transparan di public/brand.
export function TempaMark({ size = 32 }: { size?: number }) {
  return (
    <Image
      src="/brand/tempa-mark.png"
      alt=""
      width={Math.round((size * 206) / 128)}
      height={size}
    />
  );
}

export function TempaLogo({ height = 30, tagline = true }: { height?: number; tagline?: boolean }) {
  return (
    <span className="tempa-logo">
      <Image
        src="/brand/tempa-logo.png"
        alt="Tempa"
        width={Math.round((height * 588) / 120)}
        height={height}
        priority
      />
      {tagline && <span className="tempa-logo-tagline">Platform Pengembangan Karir</span>}
    </span>
  );
}
