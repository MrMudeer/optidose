/**
 * Edge blur. Adapted from 21st.dev "Edge Blur" (cult-ui): stacked backdrop-blur layers with a
 * gradient mask. Positioned absolutely under the sticky top bar so content fades softly as it
 * scrolls beneath it.
 */
export function EdgeBlur({ height = 20, className = "" }: { height?: number; className?: string }) {
  const layers = [1, 2, 4, 8];
  return (
    <div className={`pointer-events-none absolute inset-x-0 top-full isolate ${className}`} style={{ height }} aria-hidden>
      {layers.map((blur) => (
        <div
          key={blur}
          className="absolute inset-0"
          style={{
            backdropFilter: `blur(${blur}px)`,
            WebkitBackdropFilter: `blur(${blur}px)`,
            maskImage: "linear-gradient(to bottom, black, transparent)",
            WebkitMaskImage: "linear-gradient(to bottom, black, transparent)",
          }}
        />
      ))}
    </div>
  );
}

export default EdgeBlur;
