'use client'

import { TrustlessWorkConfig, type baseURL } from '@trustless-work/escrow'
import React from 'react'

export const MERCATO_PLATFORM_ADDRESS =
  process.env.NEXT_PUBLIC_MERCATO_PLATFORM_ADDRESS ?? ''

/**
 * Dispute arbiter for repayment escrows. Defaults to the platform wallet.
 * Must differ from the platform address if platform needs to *open* disputes
 * (Trustless Work forbids the disputeResolver from raising disputes).
 */
export const MERCATO_DISPUTE_RESOLVER_ADDRESS =
  process.env.NEXT_PUBLIC_MERCATO_DISPUTE_RESOLVER_ADDRESS?.trim() ||
  MERCATO_PLATFORM_ADDRESS

/** All operational TW roles for repayment escrows (investor is milestone receiver only). */
export function repaymentEscrowRoles() {
  if (!MERCATO_PLATFORM_ADDRESS) {
    throw new Error('Platform address not configured')
  }
  return {
    approver: MERCATO_PLATFORM_ADDRESS,
    serviceProvider: MERCATO_PLATFORM_ADDRESS,
    platformAddress: MERCATO_PLATFORM_ADDRESS,
    releaseSigner: MERCATO_PLATFORM_ADDRESS,
    disputeResolver: MERCATO_DISPUTE_RESOLVER_ADDRESS || MERCATO_PLATFORM_ADDRESS,
  }
}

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
