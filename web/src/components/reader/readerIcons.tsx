import type { ReactNode } from "react";

interface IconProps {
  size?: number;
  className?: string;
}

/** Íconos de trazo fino compartidos por la barra, los paneles y el menú de selección */
function Icon({ size = 16, className, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

export const IconBookmark = ({ filled, ...p }: IconProps & { filled?: boolean }) => (
  <Icon {...p}>
    <path d="M3.5 1.5h9v13L8 11.2 3.5 14.5z" fill={filled ? "currentColor" : "none"} />
  </Icon>
);

export const IconDownload = (p: IconProps) => (
  <Icon {...p}>
    <path d="M8 1.5v9M4.5 7.5 8 11l3.5-3.5M2 14h12" />
  </Icon>
);

export const IconList = (p: IconProps) => (
  <Icon {...p}>
    <path d="M2 3.5h12M2 8h12M2 12.5h7" />
  </Icon>
);

export const IconClose = (p: IconProps) => (
  <Icon {...p}>
    <path d="m3.5 3.5 9 9M12.5 3.5l-9 9" />
  </Icon>
);

export const IconGo = (p: IconProps) => (
  <Icon {...p}>
    <path d="M2 8h11M9 4l4 4-4 4" />
  </Icon>
);

export const IconCopy = (p: IconProps) => (
  <Icon {...p}>
    <rect x="5.5" y="5.5" width="8" height="8" rx="1.2" />
    <path d="M10.5 3.5v-.3A1.2 1.2 0 0 0 9.3 2H3.7A1.2 1.2 0 0 0 2.5 3.2v5.6A1.2 1.2 0 0 0 3.7 10h.3" />
  </Icon>
);

export const IconImage = (p: IconProps) => (
  <Icon {...p}>
    <rect x="2" y="2.5" width="12" height="11" rx="1.5" />
    <circle cx="5.7" cy="6" r="1" />
    <path d="m2.5 12 3.5-3.3 2.5 2.3 2-1.8 3 2.8" />
  </Icon>
);

export const IconTrash = (p: IconProps) => (
  <Icon {...p}>
    <path d="M2.5 4h11M6 4V2.5h4V4M4 4l.6 9.5h6.8L12 4M6.8 6.5v4.5M9.2 6.5v4.5" />
  </Icon>
);

export const IconHighlight = (p: IconProps) => (
  <Icon {...p}>
    <path d="m9.5 2.5 4 4-6 6H3.5v-4zM8 4l4 4M2 14.5h12" />
  </Icon>
);

export const IconQuote = (p: IconProps) => (
  <Icon {...p}>
    <path d="M3 11V8a3.5 3.5 0 0 1 3.5-3.5M9 11V8a3.5 3.5 0 0 1 3.5-3.5M3 11h3V8H3M9 11h3V8H9" />
  </Icon>
);

export const IconCheck = (p: IconProps) => (
  <Icon {...p}>
    <path d="m3 8.5 3.2 3L13 4.5" />
  </Icon>
);
