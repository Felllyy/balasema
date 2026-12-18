import Image from "next/image";
import Link from "next/link";
import balesemaLogo from "@/public/balesema-logo.png";
import balesemaLogoLight from "@/public/balesema-logo-light.png";

export default function Brand() {
  return (
    <Link href="/" className="brand" aria-label="BALESEMA, beranda">
      <Image
        src={balesemaLogo}
        alt="BALESEMA"
        className="brand-logo brand-logo-dark"
        priority
        unoptimized
      />
      <Image
        src={balesemaLogoLight}
        alt=""
        aria-hidden="true"
        className="brand-logo brand-logo-light"
        priority
        unoptimized
      />
    </Link>
  );
}
