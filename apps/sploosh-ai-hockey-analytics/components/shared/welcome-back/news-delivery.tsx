// The Zamboni glides in under the welcome back news, and a happy Kraken Bear turns up to chase it
import Image from 'next/image'
import { KrakenBear } from '@/components/shared/updates/kraken-bear'

/** How long the Zamboni takes to cross, in seconds */
const ZAMBONI_S = 7
/** The bear sets off once the Zamboni is about a third of the way */
const BEAR_DELAY_S = 2
/** The bear's chase, in seconds. It pulls up just after the Zamboni stops */
const BEAR_S = 6
const HOP_S = 0.5

export function NewsDelivery({ className = '' }: { className?: string }) {
  return (
    <div data-testid="news-delivery" aria-hidden="true" className={`relative h-28 w-full overflow-hidden rounded-md bg-linear-to-b from-white to-sky-100 ${className}`}>
      <style>{`
        .news-zamboni { right: 0.75rem; }
        .news-chaser { right: calc(0.75rem + 7.5rem); }
        .bear-wave { transform-origin: 86px 80px; }
        @media (prefers-reduced-motion: no-preference) {
          .news-zamboni { animation: news-drive ${ZAMBONI_S}s cubic-bezier(.35,.35,.65,1) both; }
          .news-chaser { animation: news-drive ${BEAR_S}s cubic-bezier(.35,.35,.65,1) ${BEAR_DELAY_S}s both, news-appear 1s ease-out ${BEAR_DELAY_S}s both; }
          .news-bear { animation: news-hop ${HOP_S}s ease-in-out ${BEAR_DELAY_S}s ${BEAR_S / HOP_S}, news-cheer 6s ease-in-out ${BEAR_DELAY_S + BEAR_S}s infinite; }
          .bear-wave { animation: news-wave 3s ease-in-out infinite; }
          .news-headlines li { animation: news-in 0.6s ease-out both; }
          .news-headlines li:nth-child(1) { animation-delay: 0.8s; }
          .news-headlines li:nth-child(2) { animation-delay: 1.4s; }
          .news-headlines li:nth-child(n+3) { animation-delay: 2s; }
        }
        @keyframes news-drive { from { right: 100% } }
        @keyframes news-appear { from { opacity: 0 } }
        @keyframes news-hop { 50% { transform: translateY(-7px) rotate(4deg) } }
        @keyframes news-cheer { 0%, 84%, 100% { transform: none } 89% { transform: translateY(-14px) rotate(-6deg) } 94% { transform: translateY(0) rotate(4deg) } }
        @keyframes news-wave { 0%, 35%, 100% { transform: rotate(0) } 45%, 65%, 85% { transform: rotate(16deg) } 55%, 75% { transform: rotate(-9deg) } }
        @keyframes news-in { from { opacity: 0; transform: translateX(-16px) } }
      `}</style>
      <div className="absolute inset-y-0 left-1/2 w-1 -translate-x-1/2 bg-red-300" />
      <div className="news-chaser absolute bottom-1 w-max">
        <span className="news-bear block h-24"><KrakenBear cheering /></span>
      </div>
      {/* The artwork faces left, and the Zamboni drives to the right */}
      <div className="news-zamboni absolute bottom-2 w-28">
        <Image src="/nhl-edge/nhl-edge-zamboni.png" alt="" width={112} height={56} unoptimized className="h-14 w-28 max-w-none -scale-x-100" />
      </div>
    </div>
  )
}
