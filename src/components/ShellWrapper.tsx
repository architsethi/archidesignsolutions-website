"use client";

import { usePathname } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CustomCursor from "@/components/CustomCursor";

// See src/lib/adminPath.ts. Regenerate with: node scripts/admin-hash.mjs <name>
const ADMIN_SEGMENT_HASH = 4437621094931780;

function segmentHash(str: string): number {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}

export default function ShellWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  // The admin address is not written here: this component ships to every
  // visitor, so it only carries a hash of the admin folder name.
  const isAdmin = segmentHash(pathname.split("/")[1] || "") === ADMIN_SEGMENT_HASH;

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <>
      <CustomCursor />
      <Header />
      <main>{children}</main>
      <Footer />
    </>
  );
}
