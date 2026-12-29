import { cn } from '@/lib/utils'

// The illustrations share a 600 × 360 artboard and the same pine ink.
const ink = '#103e35'
const paper = '#fff9e8'
const leaf = '#067357'
const mint = '#92d9b0'
const gold = '#ffc457'
const red = '#e96843'

function Parcel({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path fill="#ffcf76" d="M0 22 62 0l72 26-62 24Z" />
      <path fill="#ec9c42" d="M0 22l72 28v75L0 94Z" />
      <path fill="#ba572b" d="m72 50 62-24v73l-62 26Z" />
      <path fill={paper} d="m27 12 16-6 71 27v27l-15 6V39Z" />
      <path fill={ink} d="m9 72 25 10v5L9 77Zm0 9 17 7v4L9 85Z" />
    </g>
  )
}

function Coin({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size}) rotate(12)`}>
      <circle r="55" cx="6" cy="4" fill="#bc5a26" />
      <circle r="55" fill={gold} />
      <circle r="44" fill="none" stroke="#df8627" strokeWidth="3" />
      <path d="M16-17C10-28-16-27-16-12S16-3 16 12-10 28-17 18M0-32V32" fill="none" stroke={ink} strokeWidth="7" strokeLinecap="round" />
    </g>
  )
}

function Sprig({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path fill={leaf} d="M0 0Q-83-21-87-81-14-64 0 0ZM2-5Q-15-103 37-129 53-70 2-5Z" />
      <path fill={ink} d="M0 0Q-50-80-31-124 5-106 0 0ZM0 0Q18-72 77-75 63-17 0 0Z" />
      <path d="M0 0Q-21-41-64-68M0 0 56-64" fill="none" stroke={mint} strokeWidth="2" />
    </g>
  )
}

function Landscape() {
  return (
    <>
      <rect width="600" height="360" fill="#a4ded6" />
      <circle cx="123" cy="105" r="66" fill="#ffe69c" />
      <path fill={paper} d="M-10 102q12-14 43-13 18-41 52-5 30-2 45 18ZM385 67q21-22 52-15 26-46 68-4 27-7 58 19Z" />
      <path fill="#5aad94" d="M0 131Q85 78 229 202L453 88Q518 65 600 32V360H0Z" />
      <path fill="#247d70" d="M0 122Q126 135 203 195L600 75V360H0Z" />
      <path fill={mint} d="M0 215Q155 94 338 138T600 118V360H0Z" />
      <path fill={leaf} d="M0 174Q142 184 287 254T600 161V360H0Z" />
      <path d="M140 42q11 0 16 8 2-10 14-12M176 27q8 0 12 5 4-9 11-9M72 52q8 1 11 7 3-8 10-9" stroke={ink} strokeWidth="3" fill="none" />
      <rect y="282" width="600" height="78" fill="#f7d991" />
      <path fill="#d99f59" d="M0 282H600V291L177 320H0Z" />
    </>
  )
}

function Shop() {
  return (
    <>
      <Landscape />
      <path fill={ink} d="M201 92 418 50l111 57v174H201Z" />
      <path fill="#e09352" d="m418 58 101 52v170H418Z" />
      <path fill={paper} d="M210 94 418 58v222H210Z" />
      <path fill={red} d="M198 89 418 47l116 59v10L418 61l-220 42Z" />
      <path fill="#d2ece1" d="M245 169h130v111H245Z" />
      <path fill={ink} d="M235 168h152v112H235Z" />
      <path fill="#367d6c" d="M245 180h53v100h-53zm63 0h69v60h-69z" />
      <path fill="#80bd9e" d="m308 214 36-34h22l-58 55zM245 229l53-49v18l-53 51Z" />
      <path fill={ink} d="M447 144l48 17v64l-48-11Z" />
      <path fill="#629984" d="m453 153 16 6v52l-16-4Zm21 7 15 6v51l-15-4Z" />
      {Array.from({ length: 9 }, (_, i) => (
        <g key={i} fill={i % 2 ? paper : red}>
          <path d={`M${215 + 22 * i} ${127 - 2.7 * i}l22-2.7 ${-23 + 4 * i} ${34 + i * 1.15} -26 2Z`} />
          <path d={`M${188 + 26 * i} ${160 - 1.55 * i}l26-2v10a13 13 0 0 1-26 2Z`} />
        </g>
      ))}
      <path fill="#bd442d" d="m413 103 10 42v11l-10-8Z" />
      <path d="M312 106q-7-18 19-30 1 23-19 30zm-4-1q-15 0-21-15 17-2 21 15Z" fill={leaf} />
      <path d="M0 310Q70 275 200 299L340 322 0 346Z" fill="#c38644" />
      <Sprig x={530} y={288} scale={1.2} />
      <Truck x={-12} y={146} scale={0.89} />
      <Parcel x={339} y={227} scale={0.84} />
      <Parcel x={431} y={260} scale={0.57} />
      <Parcel x={275} y={272} scale={0.59} />
      <Sprig x={25} y={386} scale={0.87} />
      <Sprig x={610} y={394} scale={1.06} />
    </>
  )
}

function Truck({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path fill={ink} d="M9 123h308v42H9Z" />
      <rect x="4" y="15" width="195" height="137" rx="7" fill={paper} />
      <path d="M211 57q0-7 8-7h45q8 0 14 10l32 49 18 9v39H211Z" fill="#008967" />
      <path d="M226 63h36l27 45h-63Z" fill={ink} />
      <path fill="#86cbb3" d="M226 63h27l-27 29Z" />
      <path d="M223 118h15v6h-15zm91 7h14v11h-14Z" fill={paper} />
      <rect x="309" y="148" width="24" height="14" rx="3" fill={ink} />
      {[57, 263].map((cx) => <g key={cx}>
        <circle cx={cx} cy="159" r="31" fill={ink} /><circle cx={cx} cy="159" r="14" fill={paper} />
        <circle cx={cx} cy="159" r="7" fill="#8abfb1" />
      </g>)}
      <path fill={leaf} d="M70 96q0-22 15-29l46-25q0 22-15 30Zm0 25q0-16 15-24l46-25q0 16-14 24Z" />
    </g>
  )
}

function Invoice() {
  return (
    <g transform="rotate(-10 262 185)">
      <rect x="158" y="49" width="202" height="254" rx="11" fill={ink} />
      <rect x="147" y="38" width="202" height="254" rx="11" fill={paper} />
      <rect x="172" y="69" width="73" height="16" rx="3" fill={leaf} />
      <path d="M173 115H321M173 141H296M173 167H321M173 193H274M173 219H227" stroke="#95bfae" strokeWidth="8" />
      <circle cx="302" cy="241" r="27" fill={leaf} />
      <path fill="none" stroke={paper} strokeWidth="6" d="m288 240 10 11 18-22" />
    </g>
  )
}

function Vault() {
  return (
    <>
      <rect x="206" y="74" width="247" height="213" rx="22" fill={ink} />
      <rect x="154" y="74" width="238" height="213" rx="22" fill="#118761" />
      <rect x="172" y="92" width="202" height="177" rx="13" fill="#6fc3a2" />
      <path d="M166 123h22v31h-22Zm0 92h22v31h-22Z" fill={paper} />
      <circle cx="274" cy="185" r="62" fill={ink} />
      <circle cx="274" cy="178" r="58" fill={paper} />
      <circle cx="274" cy="178" r="43" fill="none" stroke={gold} strokeWidth="8" />
      <path d="M274 135v86m-43-43h86" stroke={ink} strokeWidth="10" strokeLinecap="round" />
      <circle cx="274" cy="178" r="18" fill={leaf} />
      <Coin x={435} y={254} size={0.95} />
    </>
  )
}

function StillLife({ slug }: { slug: string }) {
  switch (slug) {
    case 'how-to-showcase-your-products-to-attract-pyme-buyers':
      return <>
        <Sprig x={232} y={255} scale={1.4} />
        <Parcel x={197} y={45} scale={1.6} />
        <Parcel x={115} y={169} scale={1.16} />
        <Parcel x={311} y={190} scale={1.03} />
        <path d="M465 77h54m-27-27v54M85 127h36m-18-18v36" stroke={red} strokeWidth="6" />
      </>
    case 'what-is-a-defindex-vault':
      return <Vault />
    case 'why-vaults-earn-yield':
      return <>
        <path fill={leaf} d="M131 205h81v78h-81Zm105-51h81v129h-81Zm105-61h81v190h-81Z" />
        <path fill={ink} d="m212 205 14 12v66h-14Zm105-51 14 12v117h-14Zm105-61 14 12v178h-14Z" />
        <Sprig x={142} y={285} scale={0.86} />
        <Coin x={417} y={238} size={1.3} />
        <Coin x={208} y={106} size={0.8} />
      </>
    case 'what-does-blockchain-escrow-mean-for-your-business':
      return <>
        <Parcel x={135} y={121} scale={1.5} />
        <path fill="none" stroke={ink} strokeWidth="27" d="M326 192v-72a61 61 0 1 1 122 0v72" />
        <rect x="293" y="150" width="188" height="145" rx="22" fill={ink} />
        <rect x="279" y="150" width="183" height="145" rx="22" fill={leaf} />
        <circle cx="370" cy="209" r="23" fill={paper} />
        <path d="M370 227v30" stroke={paper} strokeWidth="15" />
      </>
    case 'how-mercato-vault-fits-your-investing':
      return <>
        <g transform="rotate(-9 300 180)">
          <rect x="171" y="86" width="235" height="144" rx="20" fill={ink} />
          <rect x="197" y="64" width="187" height="98" rx="10" fill={red} />
          <rect x="212" y="84" width="187" height="98" rx="10" fill={paper} />
          <path fill={leaf} d="M171 104Q171 126 198 126H429V280H193Q171 280 171 258Z" />
          <rect x="346" y="171" width="100" height="57" rx="24" fill={ink} />
          <circle cx="376" cy="199" r="10" fill={paper} />
        </g>
        <Coin x={405} y={86} size={0.84} />
        <Coin x={164} y={252} size={0.9} />
      </>
    case 'how-to-create-your-first-deal-on-mercato':
      return <><Invoice /><Parcel x={287} y={144} scale={1.38} /></>
    default:
      return <><Invoice /><Coin x={367} y={213} size={1.47} /><Coin x={464} y={94} size={0.65} /></>
  }
}

const backgrounds: Record<string, [string, string]> = {
  'what-is-purchase-order-financing': ['#e9e6f9', '#c2b6e8'],
  'how-to-showcase-your-products-to-attract-pyme-buyers': ['#f8e5c4', '#ffbf97'],
  'what-is-a-defindex-vault': ['#d3e7fa', '#9cc8ec'],
  'why-vaults-earn-yield': ['#fbe5c0', '#ffbc91'],
  'what-does-blockchain-escrow-mean-for-your-business': ['#cfe9f2', '#95ccd2'],
  'how-mercato-vault-fits-your-investing': ['#dce8c1', '#b2d5a7'],
}

export function GuideCover({ slug, className }: { slug: string; className?: string }) {
  const [base, shade] = backgrounds[slug] ?? ['#cef1dc', '#8fd5b6']
  return (
    <svg viewBox="0 0 600 360" preserveAspectRatio="xMidYMid slice" aria-hidden
      className={cn('block aspect-[5/3] w-full rounded-2xl', className)}>
      {slug === 'how-to-set-up-your-supplier-profile-on-mercato' ? <Shop /> :
        slug === 'how-purchase-order-deals-work-supplier-perspective' ? (
          <>
            <Landscape /><Sprig x={79} y={285} scale={1.2} />
            <Parcel x={423} y={165} scale={1.13} />
            <Truck x={68} y={94} scale={1.16} />
          </>
        ) : (
          <>
            <rect width="600" height="360" fill={base} />
            <circle cx="302" cy="182" r="150" fill={shade} />
            <path d="M0 284Q192 270 307 283T600 266V360H0Z" fill={shade} />
            <ellipse cx="305" cy="289" rx="193" ry="14" fill={ink} opacity=".18" />
            <StillLife slug={slug} />
          </>
        )}
    </svg>
  )
}
