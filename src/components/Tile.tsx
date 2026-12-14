import type { HTMLAttributes } from "react";
import { useTranslation } from "react-i18next";
import { DEFAULT_TILE_COLOR } from "../features/settings/tileColor";
import { MarkdownPreviewLazy as MarkdownPreview } from "../features/markdown/MarkdownPreviewLazy";
import { TileSurface, useTilePalette } from "./TileSurface";

export interface TileProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "color" | "content" | "title"
> {
  title?: string;
  content: string;
  color?: string;
  width?: number | string;
  rotation?: number;
  fontSize?: number;
  renderMarkdown?: boolean;
  imageBaseDir?: string;
  onContentChange?: (content: string) => void;
}

export function Tile({
  title,
  content,
  color = DEFAULT_TILE_COLOR,
  width = 260,
  rotation = 0,
  fontSize = 14,
  renderMarkdown = false,
  imageBaseDir,
  onContentChange,
  className = "",
  style,
  children,
  ...divProps
}: TileProps) {
  const { t } = useTranslation();
  const palette = useTilePalette(color);

  return (
    <TileSurface
      {...divProps}
      color={color}
      palette={palette}
      width={width}
      rotation={rotation}
      className={className}
      style={style}
    >
      <div className="px-4 pt-4 pb-4 h-full overflow-y-auto scrollbar-hidden">
        {title && (
          <div
            className="font-display tracking-wide mb-3 leading-snug"
            style={{ color: palette.titleColor, fontSize: `${fontSize + 1}px` }}
          >
            {title}
          </div>
        )}
        {content ? (
          renderMarkdown ? (
            <div style={{ color: palette.contentColor }}>
              <MarkdownPreview
                content={content}
                fontSize={fontSize}
                renderHtml={false}
                imageBaseDir={imageBaseDir}
                onContentChange={onContentChange}
              />
            </div>
          ) : (
            <div
              className="leading-[1.8] whitespace-pre-wrap font-body"
              style={{ color: palette.contentColor, fontSize: `${fontSize}px` }}
            >
              {content}
            </div>
          )
        ) : (
          <div
            className="font-body text-center py-6"
            style={{ color: palette.emptyColor, fontSize: `${fontSize}px` }}
          >
            {t("tile.empty", { defaultValue: "空" })}
          </div>
        )}
      </div>
      {children}
    </TileSurface>
  );
}
