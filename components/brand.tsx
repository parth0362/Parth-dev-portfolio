import type { SVGProps } from "react";

export function Monogram(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 48 37" fill="none" aria-hidden="true" {...props}>
      <path
        d="M3 5H16.5C27 5 27 19 16.5 19H5V32M25.5 5H34C45 5 45 19 34 19H25V32"
        stroke="currentColor"
        strokeWidth="4.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}
