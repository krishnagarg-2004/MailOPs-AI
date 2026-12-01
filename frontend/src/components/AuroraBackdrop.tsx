import { motion } from 'framer-motion';

/**
 * Full-viewport aurora ambient backdrop with slowly drifting color
 * gradients and a fine film-grain overlay. Purely decorative —
 * rendered behind all app content and pointer-transparent.
 */
export const AuroraBackdrop: React.FC<{ className?: string }> = ({ className }) => {
  return (
    <div className={className} aria-hidden="true">
      <div className="aurora-canvas">
        <motion.div
          className="aurora-blob rounded-full"
          style={{
            width: "52vw",
            height: "44vh",
            left: "-12vw",
            top: "-14vh",
            background: "radial-gradient(circle, rgba(56, 189, 248, 0.32), transparent 70%)",
          }}
          animate={{ x: [0, 6, -5], y: [0, 8, 4], scale: [1, 1.12, 0.95] }}
          transition={{ duration: 26, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="aurora-blob rounded-full"
          style={{
            width: "46vw",
            height: "42vh",
            right: "-14vw",
            top: "6vh",
            background: "radial-gradient(circle, rgba(129, 140, 248, 0.3), transparent 70%)",
          }}
          animate={{ x: [0, -8, 5], y: [0, 6, -4], scale: [1, 1.15, 0.92] }}
          transition={{ duration: 34, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="aurora-blob rounded-full"
          style={{
            width: "44vw",
            height: "46vh",
            left: "22vw",
            bottom: "-22vh",
            background: "radial-gradient(circle, rgba(99, 102, 241, 0.28), transparent 70%)",
          }}
          animate={{ x: [0, 7, -6], y: [0, -8, 6], scale: [1, 1.08, 0.95] }}
          transition={{ duration: 30, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>
      <div className="grain-overlay" />
    </div>
  );
};
