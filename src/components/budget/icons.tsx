import type { ReactNode } from 'react';

export type IconName =
    | 'wallet'
    | 'plus'
    | 'edit'
    | 'trash'
    | 'settings'
    | 'refresh'
    | 'close'
    | 'eye'
    | 'eyeOff';

const paths: Record<IconName, ReactNode> = {
    wallet: (
        <>
            <rect x="3" y="5" width="18" height="15" rx="3" />
            <path d="M3 9h18M16 14h.01" />
        </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    edit: (
        <>
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
        </>
    ),
    trash: (
        <>
            <path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6" />
            <path d="M10 11v5m4-5v5" />
        </>
    ),
    settings: (
        <>
            <circle cx="12" cy="12" r="3" />
            <path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.6.9l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.6-.9l-1.7.7-1.4-2.4 1.4-1.1a7 7 0 0 1 0-1.9l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.6-.9l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.6.9l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1-.1 1.8Z" />
        </>
    ),
    refresh: (
        <path d="M20 7v5h-5M4 17v-5h5m-4.2-2a7.5 7.5 0 0 1 12.5-3L20 12M4 12l2.7 5a7.5 7.5 0 0 0 12.5-3" />
    ),
    close: <path d="m6 6 12 12M18 6 6 18" />,
    eye: (
        <>
            <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
            <circle cx="12" cy="12" r="3" />
        </>
    ),
    eyeOff: (
        <>
            <path d="m3 3 18 18" />
            <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
            <path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c6.4 0 10 7 10 7a13.6 13.6 0 0 1-3.3 4.1" />
            <path d="M6.6 6.6C3.7 8.3 2 12 2 12s3.6 7 10 7c1.4 0 2.7-.3 3.8-.8" />
        </>
    ),
};

export function Icon({
    name,
    size = 20,
}: {
    name: IconName;
    size?: number;
}) {
    return (
        <svg
            aria-hidden="true"
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            {paths[name]}
        </svg>
    );
}
