"use client";

import { motion } from "framer-motion";

export default function ClinicBackground() {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-[#f5fbf6]" />

      <motion.div
        className="absolute left-1/2 top-[-12rem] h-[34rem] w-[34rem] -translate-x-1/2 rounded-full blur-[90px]"
        style={{
          background:
            "radial-gradient(circle, rgba(74,222,128,0.24) 0%, rgba(134,239,172,0.16) 45%, transparent 72%)",
        }}
        animate={{ y: [0, 18, 0], scale: [1, 1.05, 1] }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
      />

      <motion.div
        className="absolute -left-24 top-[18rem] h-[28rem] w-[28rem] rounded-full blur-[90px]"
        style={{
          background:
            "radial-gradient(circle, rgba(16,185,129,0.14) 0%, rgba(167,243,208,0.10) 45%, transparent 74%)",
        }}
        animate={{ x: [0, 20, 0], y: [0, -16, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
      />

      <motion.div
        className="absolute bottom-[-10rem] right-[-6rem] h-[30rem] w-[30rem] rounded-full blur-[100px]"
        style={{
          background:
            "radial-gradient(circle, rgba(34,197,94,0.16) 0%, rgba(220,252,231,0.2) 40%, transparent 74%)",
        }}
        animate={{ x: [0, -24, 0], y: [0, 22, 0] }}
        transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
      />

      <div
        className="absolute inset-0 opacity-[0.34]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(15,23,32,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(15,23,32,0.04) 1px, transparent 1px)",
          backgroundSize: "84px 84px",
          maskImage:
            "radial-gradient(68% 60% at 50% 18%, black 0%, transparent 78%)",
          WebkitMaskImage:
            "radial-gradient(68% 60% at 50% 18%, black 0%, transparent 78%)",
        }}
      />

      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(90% 70% at 50% 5%, rgba(255,255,255,0.92), transparent 68%), linear-gradient(180deg, rgba(255,255,255,0.45), rgba(244,250,245,0.92))",
        }}
      />
    </div>
  );
}
