/** The garage-road drawing on the staff login: sun, gear, car. The car drives away once you are in. */
export function StaffScene({ leaving }: { leaving: boolean }) {
  return (
    <svg viewBox="0 0 390 214" preserveAspectRatio="xMidYMax slice" aria-hidden="true" className={`kx-scene absolute inset-0 h-full w-full ${leaving ? "kx-leave" : ""}`}>
      <circle className="kx-sun" cx="322" cy="62" r="80" fill="#c2410c" />
      <g transform="translate(34,150)">
        <g className="kx-gear" fill="#342e25">
          <circle r="49" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <rect key={a} x="-12" y="-60" width="24" height="19" rx="3.6" transform={`rotate(${a})`} />)}
          <circle r="20" fill="#16130e" />
        </g>
      </g>
      <rect y="180" width="390" height="34" fill="#221e17" />
      <g className="kx-road" fill="#ede8df" opacity="0.85">
        {[-60, 20, 100, 180, 260, 340, 420].map((x) => <rect key={x} x={x} y="196" width="44" height="6" rx="3" />)}
      </g>
      <g className="kx-car">
        <g transform="translate(232,120) scale(0.78)">
          <path d="M8 74V62q0-8 10-10l22-4 22-20q6-4 14-4h46q10 0 18 8l18 22 18 4q10 2 10 12v8z" fill="#faf8f4" />
          <path d="M68 33h18v15H54zM94 33h30l17 15H94z" fill="#221e17" />
          {[52, 146].map((x) => (
            <g key={x} transform={`translate(${x},76)`}>
              <g className="kx-wheel"><circle r="17" fill="#16130e" /><circle r="7" fill="#c2410c" /><path d="M0-14v28M-14 0h28" stroke="#5a5244" strokeWidth="2" /></g>
            </g>
          ))}
          <rect x="174" y="58" width="12" height="6" rx="2" fill="#ffd27a" />
        </g>
      </g>
    </svg>
  );
}
