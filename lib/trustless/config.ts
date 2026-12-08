'use client'

import { TrustlessWorkConfig, type baseURL } from '@trustless-work/escrow'
import React from 'react'

/**
 * Stellar account that receives the 1% fee when an investor funds an order.
 * Prefer NEXT_PUBLIC_MERCATO_FEE_ADDRESS. The older platform address is only
 * a fallback so existing deployments keep collecting the fee.
 * This address is not an escrow role.
 */
export const MERCATO_FEE_ADDRESS =
  process.env.NEXT_PUBLIC_MERCATO_FEE_ADDRESS?.trim() ||
  process.env.NEXT_PUBLIC_MERCATO_PLATFORM_ADDRESS?.trim() ||
  ''

/** @deprecated Use MERCATO_FEE_ADDRESS. Kept so existing imports keep compiling. */
export const MERCATO_PLATFORM_ADDRESS = MERCATO_FEE_ADDRESS

interface TrustlessWorkProviderProps {
  children: React.ReactNode
}

export function TrustlessWorkProvider({ children }: TrustlessWorkProviderProps): React.JSX.Element {
  return React.createElement(TrustlessWorkConfig, {
    // The SDK types list only upstream origins. Its Axios client also accepts a relative URL.
    baseURL: '/api/trustless' as baseURL,
    apiKey: '',
    children,
  })
}
