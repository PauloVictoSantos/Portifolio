/** Mascote vetorial de plataforma 2D (boneco = eu), idêntico ao do design. */
export function Sprite({ width = 42, height = 48 }: { width?: number; height?: number }) {
  return (
    <svg className="pf-sprite" viewBox="0 0 28 32" width={width} height={height} aria-hidden="true">
      <g className="limb leg leg-l" style={{ transformOrigin: "11.5px 22px" }}>
        <line x1="11.5" y1="22" x2="11.5" y2="28.6" />
        <ellipse className="shoe" cx="12.5" cy="30.3" rx="2.7" ry="1.6" />
      </g>
      <g className="limb leg leg-r" style={{ transformOrigin: "16.5px 22px" }}>
        <line x1="16.5" y1="22" x2="16.5" y2="28.6" />
        <ellipse className="shoe" cx="17.5" cy="30.3" rx="2.7" ry="1.6" />
      </g>
      <g className="body-g">
        <g className="limb arm arm-b">
          <line x1="14" y1="16" x2="14" y2="21.5" />
          <circle className="hand" cx="14" cy="23" r="1.7" />
        </g>
        <rect className="torso" x="8.5" y="14" width="11" height="10.5" rx="4" />
        <rect className="pocket" x="11" y="19.6" width="6" height="1.3" rx=".65" />
        <g className="limb head">
          <circle className="face" cx="14" cy="8.6" r="6.6" />
          <path className="hair" d="M7.5 8.6C7.3 4 10.6 1.8 14.2 1.8c3.9 0 6.6 2.4 6.4 6-2.2-1.3-5.3-1.7-8.2-1.1-1.9.4-3.4 1-4.9 1.9z" />
          <circle className="eye" cx="17.4" cy="9.2" r="1" />
          <path className="lid" d="M16.2 9.2q1.2.9 2.4 0" />
          <path className="daze" d="M16.2 8l2.4 2.4M18.6 8l-2.4 2.4" />
          <path className="smile" d="M15.8 12.2q1.3 1 2.6 0" />
          <ellipse className="yawn" cx="17" cy="12.4" rx="1.1" ry="1.5" />
          <path className="shades" d="M8.2 8.2h6.6M14.6 7.6h6v1.8q0 1.6-1.6 1.6h-2.8q-1.6 0-1.6-1.6z" />
          <path className="frown" d="M15.8 12.9q1.3-1 2.6 0" />
        </g>
        <g className="limb arm arm-f">
          <line x1="14" y1="16" x2="14" y2="21.5" />
          <path className="crumple" d="M10.4 23.2l1.2-2.4 2.6.5 2.2-1 1.4 2.6-.6 2.8-2.7 1.2-2.6-.4-1.8-1.4z M12 22.6l2.2 1.3 1.8-1.7 M12.8 25.2l1.4-1.3" />
          <g className="lantern">
            <path className="beam" d="M12.6 27.6h2.8l3.4 9.4h-9.6z" />
            <rect x="12.4" y="22" width="3.2" height="5.6" rx=".8" />
          </g>
          <circle className="hand" cx="14" cy="23" r="1.7" />
        </g>
        <g className="mail">
          <rect x="4" y="-10" width="20" height="12.4" rx="1" />
          <path d="M4.4-9.4 14-2.4l9.6-7" />
        </g>
        <g className="chute">
          <path className="chute-line" d="M1-11 8 2.2M14-14v6M27-11 20 2.2" />
          <path className="chute-top" d="M-3-10Q-1-31 14-31T31-10Q26-14 20-10 14-14 8-10 2-14-3-10z" />
        </g>
        <g className="arms-up">
          <path d="M10.2 16.5Q5.2 11 8 2.8" />
          <path d="M17.8 16.5Q22.8 11 20 2.8" />
          <circle className="hand" cx="8" cy="2.2" r="1.7" />
          <circle className="hand" cx="20" cy="2.2" r="1.7" />
        </g>
      </g>
    </svg>
  );
}
