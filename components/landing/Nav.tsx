"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion, useScroll, useSpring } from "framer-motion";
import { Magnetic } from "@/components/landing/primitives";

const LINKS = [
  ["Markets", "#markets"],
  ["Live demo", "#live"],
  ["Features", "#features"],
  ["How it works", "#how"],
  ["FAQ", "#faq"],
] as const;

export function Nav() {
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 24 });
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <motion.header
      initial={{ y: -40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.2, 0.7, 0.2, 1] }}
      className={`fixed inset-x-0 top-0 z-50 border-b transition-colors duration-300 ${
        scrolled ? "border-border bg-background/70 backdrop-blur-xl" : "border-transparent"
      }`}
    >
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5">
        <Link href="/" className="flex items-center gap-2">
          <motion.span
            whileHover={{ rotate: 12, scale: 1.1 }}
            className="flex h-7 w-7 items-center justify-center rounded-md bg-gradient-to-br from-accent to-gold text-xs font-black text-black shadow-[0_0_18px_-2px_rgba(99,102,241,0.7)]"
          >
            E
          </motion.span>
          <span className="text-sm font-semibold tracking-tight">EDGEBOOK</span>
        </Link>
        <nav className="hidden items-center gap-1 md:flex">
          {LINKS.map(([label, href]) => (
            <a
              key={href}
              href={href}
              className="group relative rounded-md px-3 py-1.5 text-xs text-muted transition-colors hover:text-foreground"
            >
              {label}
              <span className="absolute inset-x-3 -bottom-px h-px origin-left scale-x-0 bg-gradient-to-r from-accent to-gold transition-transform duration-300 group-hover:scale-x-100" />
            </a>
          ))}
        </nav>
        <Magnetic strength={0.2}>
          <Link
            href="/dashboard"
            className="rounded-md bg-accent px-3.5 py-1.5 text-xs font-semibold text-accent-foreground shadow-[0_0_20px_-4px_rgba(99,102,241,0.8)] transition hover:brightness-110"
          >
            Open app →
          </Link>
        </Magnetic>
      </div>
      <motion.div style={{ scaleX: progress }} className="h-[2px] origin-left bg-gradient-to-r from-accent via-gold to-green" />
    </motion.header>
  );
}
