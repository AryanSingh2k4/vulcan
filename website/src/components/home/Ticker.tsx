import { SITE } from "../../content/site"

export function Ticker() {
  const items = [...SITE.tech, ...SITE.tech]
  return (
    <div className="relative border-y border-line bg-[#0d0b09] py-3.5">
      <div className="marquee">
        <div className="marquee-track">
          {items.map((item, index) => (
            <span key={`${item}-${index}`} className="marquee-item">
              {item}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
