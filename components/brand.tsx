import Image from "next/image";
export function Brand() {
  return (
    <>
      <Image
        src="/mantri.png"
        alt="Mantri"
        width={52}
        height={52}
        unoptimized
        priority
      />
      <span>Energia</span>
    </>
  );
}
