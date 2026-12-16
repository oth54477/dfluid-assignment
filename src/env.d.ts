interface ImportMetaEnv {
  /** Unsplash Access Key — 클라이언트에 노출되는 공개 키(Unsplash 가이드상 허용). .env.local 에 둔다. */
  readonly VITE_UNSPLASH_ACCESS_KEY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
