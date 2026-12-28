export function PlanetaryVisual() {
  return (
    <div className="planetary-visual" aria-label="Ilustrasi planet dan orbit model">
      <div className="space-glow" />
      <div className="planet-orbit planet-orbit-one">
        <span className="orbit-satellite satellite-one" />
      </div>
      <div className="planet-orbit planet-orbit-two">
        <span className="orbit-satellite satellite-two" />
      </div>
      <div className="planet-orbit planet-orbit-three" />
      <svg className="planet-svg" viewBox="0 0 430 280" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id="uap-planet-surface" cx=".35" cy=".28" r=".78">
            <stop offset="0" stopColor="#d7e8f7" stopOpacity=".9" />
            <stop offset=".46" stopColor="#6684a2" stopOpacity=".9" />
            <stop offset="1" stopColor="#111c2a" />
          </radialGradient>
          <linearGradient id="uap-planet-ring" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="#d4e5f4" stopOpacity=".08" />
            <stop offset=".52" stopColor="#c1d9ee" stopOpacity=".55" />
            <stop offset="1" stopColor="#7997b6" stopOpacity=".12" />
          </linearGradient>
          <clipPath id="uap-planet-clip">
            <circle cx="215" cy="138" r="73" />
          </clipPath>
        </defs>
        <g className="planet-geometry">
          <ellipse className="planet-shadow" cx="215" cy="218" rx="96" ry="10" />
          <path className="ring-back" d="M57 143C104 98 324 91 376 139" />
          <path className="ring-back ring-back-soft" d="M57 151C119 111 311 106 376 146" />
          <circle className="planet-body" cx="215" cy="138" r="73" />
          <g clipPath="url(#uap-planet-clip)">
            <path className="planet-band band-one" d="M134 111C175 127 252 126 296 102" />
            <path className="planet-band band-two" d="M139 151C180 136 255 144 290 164" />
            <path className="planet-band band-three" d="M154 186C197 169 245 177 275 193" />
            <circle className="planet-crater" cx="182" cy="101" r="9" />
            <circle className="planet-crater crater-small" cx="257" cy="151" r="5" />
          </g>
          <circle className="planet-atmosphere" cx="215" cy="138" r="73" />
          <path className="ring-front" d="M57 150C111 205 317 210 376 146" />
          <path className="ring-front ring-front-highlight" d="M68 158C137 199 290 202 363 153" />
        </g>
      </svg>
      <span className="planet-star star-one" />
      <span className="planet-star star-two" />
      <span className="planet-star star-three" />
      <span className="planet-star star-four" />
      <span className="visual-coordinate">RESNET · VIT · FAIRFACE</span>
      <span className="visual-label visual-label-bottom">ONLINE INFERENCE ORBIT</span>
    </div>
  )
}
