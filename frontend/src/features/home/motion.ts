export const kpiVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring' as const, duration: 0.5, bounce: 0.1 },
  },
}

export const staggerContainer = {
  visible: { transition: { staggerChildren: 0.08 } },
}
