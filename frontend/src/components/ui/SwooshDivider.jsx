export function SwooshDivider({ flip = false, className = '' }) {
  return (
    <div
      className={`w-full overflow-hidden leading-none select-none ${
        flip ? 'rotate-180' : ''
      } ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1440 90"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-10 sm:h-16 block"
        preserveAspectRatio="none"
      >
        <path
          d="M0 30C320 85 680 0 1440 48V90H0V30Z"
          fill="#FFC20E"
        />
        <path
          d="M0 48C380 95 780 12 1440 62V90H0V48Z"
          fill="#C30807"
        />
        <path
          d="M0 66C440 100 920 36 1440 76V90H0V66Z"
          fill="#FFFFFF"
        />
      </svg>
    </div>
  );
}
