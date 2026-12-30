export type TechKey =
  | 'react'
  | 'vite'
  | 'typescript'
  | 'tailwind'
  | 'nextjs'
  | 'nodejs'
  | 'postgresql'
  | 'supabase'
  | 'stripe'
  | 'flutter'
  | 'figma'
  | 'vercel'
  | 'vitest'
  | 'playwright'
  | 'github'
  | 'lock'
  | 'mail'
  | 'database'
  | 'vector'
  | 'store'

const TILE_STYLE: Record<TechKey, string> = {
  react: 'bg-sky-50 text-sky-600 border-sky-200',
  vite: 'bg-violet-50 text-violet-600 border-violet-200',
  typescript: 'bg-blue-50 text-blue-700 border-blue-200',
  tailwind: 'bg-cyan-50 text-cyan-600 border-cyan-200',
  nextjs: 'bg-slate-100 text-slate-900 border-slate-300',
  nodejs: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  postgresql: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  supabase: 'bg-emerald-50 text-emerald-600 border-emerald-200',
  stripe: 'bg-indigo-50 text-[#5030e5] border-indigo-200',
  flutter: 'bg-sky-50 text-sky-700 border-sky-200',
  figma: 'bg-rose-50 text-rose-600 border-rose-200',
  vercel: 'bg-slate-100 text-slate-950 border-slate-300',
  vitest: 'bg-lime-50 text-lime-700 border-lime-200',
  playwright: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  github: 'bg-slate-100 text-slate-800 border-slate-300',
  lock: 'bg-amber-50 text-amber-700 border-amber-200',
  mail: 'bg-blue-50 text-blue-600 border-blue-200',
  database: 'bg-slate-100 text-slate-700 border-slate-300',
  vector: 'bg-purple-50 text-purple-700 border-purple-200',
  store: 'bg-amber-50 text-amber-700 border-amber-200',
}

function LogoGlyph({ techKey }: { techKey: TechKey }) {
  switch (techKey) {
    case 'react':
      return (
        <>
          <circle cx="12" cy="12" r="2" fill="currentColor" />
          <ellipse cx="12" cy="12" rx="9" ry="3.8" />
          <ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(60 12 12)" />
          <ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(120 12 12)" />
        </>
      )
    case 'vite':
      return <path d="M4 5l8 14 8-14-8 3.5L4 5z" />
    case 'typescript':
      return (
        <>
          <rect x="3.5" y="3.5" width="17" height="17" rx="3" />
          <path d="M8 10h4.5M10.25 10v6.5M14.5 16.5c1 .4 2.5.2 2.5-1 0-1.5-2.5-1-2.5-2.4 0-1 1.2-1.4 2.3-1" />
        </>
      )
    case 'tailwind':
      return (
        <path d="M4 10.5c1.5-3 3.5-4 6-3 1.8.7 2.4 2.5 4.2 3 1.6.4 3-.2 4.3-1.8-1.5 3-3.5 4-6 3-1.8-.7-2.4-2.5-4.2-3-1.6-.4-3 .2-4.3 1.8zm0 5.5c1.5-3 3.5-4 6-3 1.8.7 2.4 2.5 4.2 3 1.6.4 3-.2 4.3-1.8-1.5 3-3.5 4-6 3-1.8-.7-2.4-2.5-4.2-3-1.6-.4-3 .2-4.3 1.8z" />
      )
    case 'nextjs':
      return (
        <>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M9 15.5V8.5l7.5 9.5M15 8.5v4.5" />
        </>
      )
    case 'nodejs':
      return <path d="M12 3l7.5 4.3v9.4L12 21l-7.5-4.3V7.3L12 3zm0 5.5v7" />
    case 'postgresql':
      return (
        <>
          <ellipse cx="12" cy="6.5" rx="6.5" ry="2.8" />
          <path d="M5.5 6.5v10c0 1.6 2.9 2.8 6.5 2.8s6.5-1.2 6.5-2.8v-10M5.5 11.5c0 1.6 2.9 2.8 6.5 2.8s6.5-1.2 6.5-2.8" />
        </>
      )
    case 'supabase':
      return <path d="M13 3L5.5 13h6l-1 8L18.5 11h-6L13 3z" />
    case 'stripe':
      return (
        <>
          <rect x="3.5" y="5.5" width="17" height="13" rx="2.5" />
          <path d="M3.5 10h17M7.5 14.5h4" />
        </>
      )
    case 'flutter':
      return <path d="M13.5 3.5L5 12l2.8 2.8 11.2-11.3h-5.5zM13.5 12L9 16.5l4.5 4.5h5.5l-4.5-4.5L19 12h-5.5z" />
    case 'figma':
      return (
        <>
          <rect x="7" y="3.5" width="5" height="5" rx="2.5" />
          <rect x="12" y="3.5" width="5" height="5" rx="2.5" />
          <rect x="7" y="8.5" width="5" height="5" rx="2.5" />
          <circle cx="14.5" cy="11" r="2.5" />
          <path d="M9.5 13.5a2.5 2.5 0 1 0 2.5 2.5v-2.5H9.5z" />
        </>
      )
    case 'vercel':
      return <path d="M12 4.5L20 18.5H4L12 4.5z" />
    case 'vitest':
      return <path d="M5 6l7 12L19 6M9 6l3 5.2L15 6" />
    case 'playwright':
      return (
        <>
          <path d="M4.5 6.5c0 5 2 8.5 5 9.5 1.5-2 2-5 2-9.5H4.5zM12.5 8.5c0 4.5 1.5 7.5 4.5 8.5 1.5-1.5 2.5-4.5 2.5-8.5h-7z" />
        </>
      )
    case 'github':
      return (
        <>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M9.5 17.5v-2c-2.5.5-3-1.2-3-1.2M14.5 17.5v-2.3c0-.8-.3-1.3-.7-1.6 2.2-.2 4.2-1.1 4.2-4.6 0-1-.4-1.8-1-2.5.1-.3.4-1.2-.1-2.5 0 0-.8-.3-2.6 1a8.8 8.8 0 0 0-4.6 0c-1.8-1.3-2.6-1-2.6-1-.5 1.3-.2 2.2-.1 2.5-.6.7-1 1.5-1 2.5 0 3.5 2 4.4 4.2 4.6-.3.3-.6.8-.7 1.6" />
        </>
      )
    case 'lock':
      return (
        <>
          <rect x="5.5" y="10.5" width="13" height="9" rx="2" />
          <path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3" />
        </>
      )
    case 'mail':
      return (
        <>
          <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
          <path d="M4.5 7l7.5 5.5L19.5 7" />
        </>
      )
    case 'database':
      return (
        <>
          <ellipse cx="12" cy="6.5" rx="6.5" ry="2.5" />
          <path d="M5.5 6.5v11c0 1.4 2.9 2.5 6.5 2.5s6.5-1.1 6.5-2.5v-11" />
        </>
      )
    case 'vector':
      return (
        <>
          <path d="M4.5 19.5L12 4.5l7.5 15M7.5 14h9" />
          <circle cx="12" cy="4.5" r="1.3" fill="currentColor" />
        </>
      )
    case 'store':
      return (
        <>
          <path d="M4.5 9.5l1.5-4h12l1.5 4M5.5 9.5v9h13v-9M9.5 18.5v-4.5h5v4.5" />
        </>
      )
  }
}

export function TechLogo({
  techKey,
  className = 'h-7 w-7',
}: {
  techKey: TechKey
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-lg border ${TILE_STYLE[techKey]} ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        focusable="false"
        className="h-4 w-4"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <LogoGlyph techKey={techKey} />
      </svg>
    </span>
  )
}
