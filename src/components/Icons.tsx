interface IconProps {
  readonly className?: string;
}

export function BrandMarkIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="2" y="2" width="20" height="20" rx="4" fill="#1b365d" />
      <path
        d="M7.5 12.25L10.5 15.25L16.75 8.75"
        stroke="#ffffff"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CheckCircleIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      width="15"
      height="15"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="10" cy="10" r="8.25" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M6.75 10.25L9 12.5L13.5 7.75"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function XCircleIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      width="15"
      height="15"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="10" cy="10" r="8.25" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M7.5 7.5L12.5 12.5M12.5 7.5L7.5 12.5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ShieldLockIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      width="15"
      height="15"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M10 2.25L4 4.75V9.6C4 13.45 6.55 16.85 10 17.75C13.45 16.85 16 13.45 16 9.6V4.75L10 2.25Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <rect x="7.75" y="9.25" width="4.5" height="3.75" rx="0.75" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="M8.75 9.25V7.9C8.75 7.21 9.31 6.65 10 6.65C10.69 6.65 11.25 7.21 11.25 7.9V9.25"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function InfoIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      width="16"
      height="16"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="10" cy="10" r="8.25" stroke="currentColor" strokeWidth="1.5" />
      <path d="M10 9V14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="10" cy="6.25" r="0.95" fill="currentColor" />
    </svg>
  );
}

export function BookIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      width="15"
      height="15"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M3.25 4.75C3.25 4.2 3.7 3.75 4.25 3.75H8.5C9.33 3.75 10 4.42 10 5.25V16.25C10 15.56 9.44 15 8.75 15H4.25C3.7 15 3.25 14.55 3.25 14V4.75Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M16.75 4.75C16.75 4.2 16.3 3.75 15.75 3.75H11.5C10.67 3.75 10 4.42 10 5.25V16.25C10 15.56 10.56 15 11.25 15H15.75C16.3 15 16.75 14.55 16.75 14V4.75Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function DownloadIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      width="15"
      height="15"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M10 3.25V12.5M10 12.5L6.75 9.25M10 12.5L13.25 9.25"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M3.75 14.5V15.5C3.75 16.19 4.31 16.75 5 16.75H15C15.69 16.75 16.25 16.19 16.25 15.5V14.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function DuplicateIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      width="13"
      height="13"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="7" y="7" width="9.5" height="9.5" rx="1.5" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M13 7V5C13 4.17 12.33 3.5 11.5 3.5H5C4.17 3.5 3.5 4.17 3.5 5V11.5C3.5 12.33 4.17 13 5 13H7"
        stroke="currentColor"
        strokeWidth="1.6"
      />
    </svg>
  );
}
