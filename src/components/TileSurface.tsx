import chroma from "chroma-js";
import type { CSSProperties, HTMLAttributes } from "react";
import { useMemo } from "react";
import { DEFAULT_TILE_COLOR, normalizeTileColor } from "../features/settings/tileColor";

const MARK_SIZE = 8;
const MARK_OFFSET = 6;

const cornerPaths = [
  {
    pos: { top: MARK_OFFSET, left: MARK_OFFSET },
    d: `M0,${MARK_SIZE} L0,0 L${MARK_SIZE},0`,
  },
  {
    pos: { top: MARK_OFFSET, right: MARK_OFFSET },
    d: `M0,0 L${MARK_SIZE},0 L${MARK_SIZE},${MARK_SIZE}`,
  },
  {
    pos: { bottom: MARK_OFFSET, left: MARK_OFFSET },
    d: `M0,0 L0,${MARK_SIZE} L${MARK_SIZE},${MARK_SIZE}`,
  },
  {
    pos: { bottom: MARK_OFFSET, right: MARK_OFFSET },
    d: `M${MARK_SIZE},0 L${MARK_SIZE},${MARK_SIZE} L0,${MARK_SIZE}`,
  },
];

export interface TilePalette {
  borderColor: string;
  cornerColor: string;
  titleColor: string;
  contentColor: string;
  emptyColor: string;
}

export interface TilePaletteOptions {
  readable?: boolean;
}

export function useTilePalette(color: string, options: TilePaletteOptions = {}): TilePalette {
  const tileColor = normalizeTileColor(color);
  const readable = options.readable ?? false;
  return useMemo(() => {
    const isLightBg = chroma(tileColor).luminance() > 0.18;
    const mixTarget = isLightBg ? "#1a1a18" : "#ffffff";
    const borderColor = chroma.mix(tileColor, mixTarget, 0.18).alpha(0.55).css();
    const cornerColor = chroma.mix(tileColor, mixTarget, 0.3).alpha(0.26).css();
    if (!readable) {
      return {
        borderColor,
        cornerColor,
        titleColor: chroma.mix(tileColor, mixTarget, 0.4).alpha(0.5).css(),
        contentColor: chroma.mix(tileColor, mixTarget, 0.65).alpha(0.85).css(),
        emptyColor: chroma.mix(tileColor, mixTarget, 0.25).alpha(0.4).css(),
      };
    }

    const darkContrast = chroma.contrast(tileColor, "#1a1a18");
    const lightContrast = chroma.contrast(tileColor, "#fffdf8");
    const readableTarget = darkContrast >= lightContrast ? "#1a1a18" : "#fffdf8";
    const readableMix = (ratio: number, alpha: number) =>
      chroma.mix(tileColor, readableTarget, ratio).alpha(alpha).css();
    return {
      borderColor,
      cornerColor,
      titleColor: readableMix(0.82, 0.96),
      contentColor: readableMix(0.9, 0.98),
      emptyColor: readableMix(0.8, 0.94),
    };
  }, [tileColor, readable]);
}

export function CornerMarks({ color }: { color: string }) {
  return (
    <>
      {cornerPaths.map((mark, index) => (
        <svg
          key={index}
          className="absolute pointer-events-none"
          data-tile-corner-mark="true"
          style={mark.pos as CSSProperties}
          width={MARK_SIZE}
          height={MARK_SIZE}
          viewBox={`0 0 ${MARK_SIZE} ${MARK_SIZE}`}
        >
          <path
            d={mark.d}
            stroke={color}
            strokeWidth="0.8"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ))}
    </>
  );
}

export interface TileSurfaceProps extends Omit<HTMLAttributes<HTMLDivElement>, "color" | "title"> {
  color?: string;
  width?: number | string;
  rotation?: number;
  palette?: TilePalette;
}

export function TileSurface({
  color = DEFAULT_TILE_COLOR,
  width,
  rotation = 0,
  palette,
  className = "",
  style,
  children,
  ...divProps
}: TileSurfaceProps) {
  const resolvedPalette = useTilePalette(color);
  const colors = palette ?? resolvedPalette;
  const tileColor = normalizeTileColor(color);
  const mergedStyle: CSSProperties = {
    width,
    backgroundColor: tileColor,
    borderColor: colors.borderColor,
    transition: "box-shadow 0.3s ease",
    ...(rotation ? { transform: `rotate(${rotation}deg)` } : {}),
    ...style,
  };

  return (
    <div
      {...divProps}
      className={`app-surface-frame relative border overflow-hidden select-none shadow-[0_1px_8px_rgba(26,26,24,0.04)] hover:shadow-[0_6px_24px_rgba(26,26,24,0.07)] ${className}`}
      style={mergedStyle}
    >
      {children}
      <CornerMarks color={colors.cornerColor} />
    </div>
  );
}
