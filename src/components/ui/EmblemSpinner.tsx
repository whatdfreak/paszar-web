// ============================================================
// PASzar — Liquid Glass Transition Overlay
// ============================================================

/**
 * Intentionally renders nothing (central emblem spinner removed per UX preference).
 */
export function EmblemSpinner() {
  return null;
}

/**
 * Full-viewport optical Liquid Glass blur overlay during navigation & transitions.
 */
export function EmblemSpinnerOverlay({
  ariaLabel,
  zIndexClass = "z-[200]",
}: {
  ariaLabel: string;
  zIndexClass?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={ariaLabel}
      className={`fixed inset-0 ${zIndexClass} bg-stone-950/[0.12] backdrop-blur-md backdrop-saturate-150 pointer-events-none animate-fade-in`}
    />
  );
}
