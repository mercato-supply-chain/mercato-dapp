import { FiatTransfers } from './fiat-transfers'

export default async function RampPage({ searchParams }: {
  searchParams: Promise<{ direction?: string }>
}) {
  return <FiatTransfers cashOut={(await searchParams).direction === 'out'} />
}
