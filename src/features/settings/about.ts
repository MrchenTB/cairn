import { version } from '../../../package.json'
import { BRAND_NAME, BRAND_TAGLINE } from '@/components/brand/brand'

export const APP_NAME = BRAND_NAME
export const APP_TAGLINE = BRAND_TAGLINE
/** `version` of package.json, inlined at build time (named import: nothing else is bundled). */
export const APP_VERSION: string = version
