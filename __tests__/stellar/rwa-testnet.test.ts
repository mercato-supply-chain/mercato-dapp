import { describe, test, expect } from 'bun:test'
import { Networks, StrKey, TransactionBuilder, xdr } from '@stellar/stellar-sdk'
import { scSymbolMap } from '@/lib/stellar/build-soroban-invoke'
import { eventIndexFromId, parseContributionEvent, parseSettlementEvent } from '@/lib/rwa/chain'
import { buildServicingSchedule } from '@/lib/rwa/position-servicing'
import { verifyRelease } from '@/lib/rwa/redemption'
import { assetIdForDeal } from '@/lib/rwa/bindings'
import records from './fixtures/rwa-testnet.json'

// Public XDR captured from successful Testnet transactions. See doc/rwa-testnet-evidence.md.
const registry = 'CBKD6TTXGYQQHGHIKZ6FWRIVSMGIHVUMMTAOE3B73U6RZQU7AOW5B4DY'
const pool = 'CAYIPIULB72I77SLIJAW6ZEZ357EHQTNV4P6AF6QFC3DLZAXXKHHLV47'
const escrow = 'CAOBVOTNJY5FBPRAJM36MDUDZZQYJEKTGZL5XZTCSH2ZU3ZU4PAIVNWQ'
const sac = 'CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA'
const assetId = assetIdForDeal('testnet', registry, '05845eca-c238-4230-8a45-ed4a8642162d')

function raw(record: typeof records.A) {
  const event = xdr.ContractEvent.fromXDR(record.event, 'base64')
  const contract = event.contractId()
  if (!Buffer.isBuffer(contract)) throw new Error('Missing emitting contract')
  return {
    id: `0-${record.index}`, txHash: record.hash, contractId: StrKey.encodeContract(contract),
    ledger: record.ledger, operationIndex: 0, inSuccessfulContractCall: true,
    topic: event.body().v0().topics(), value: event.body().v0().data(),
  }
}

describe('two-investor Testnet receipts', () => {
  test('orders registry symbols by name and decodes RPC event IDs', () => {
    const map = scSymbolMap(['token', 'fee_recipient', 'deadline'].map(k => [k, xdr.ScVal.scvU32(1)]))
    expect(map.map()?.map(e => e.key().sym().toString())).toEqual(['deadline', 'fee_recipient', 'token'])
    expect(eventIndexFromId('0027971970947768320-0000000001', 0)).toBe(1)
    expect(eventIndexFromId('3-2-1', 0)).toBe(1)
    expect(eventIndexFromId('unknown', 4)).toBe(4)
  })

  const a = parseContributionEvent(raw(records.A))!
  const b = parseContributionEvent(raw(records.B))!
  test('matches both positions and the one supplier settlement', () => {
    const paid = parseSettlementEvent(raw(records.settle))!
    expect([a.positionId, b.positionId]).toEqual([0, 1])
    expect(a.contributionRef === b.contributionRef).toBe(false)
    for (const event of [a, b, paid]) {
      expect(event.assetId).toBe(assetId)
      expect(event.contractId).toBe(pool)
    }
    expect(paid.principalUnits).toBe(BigInt(94000000))
    expect(paid.fundingFeeUnits).toBe(BigInt(940000))
    expect(a.principalUnits + b.principalUnits).toBe(paid.principalUnits)
    expect(a.fundingFeeUnits + b.fundingFeeUnits).toBe(paid.fundingFeeUnits)
    expect(paid.supplierAddress).toBe('GAHG5OBJIUTRPZECIVQDSEVANJSH7AGXV7W4ATB3BWDBWTC7G6T7LSMJ')
    expect(parseContributionEvent(raw(records.settle))).toBe(null)
  })

  test('matches releases by milestone, receiver and net independently of funding order', () => {
    const schedule = buildServicingSchedule({
      assetId, assetDecimals: 7, interestNumerator: BigInt(5), interestDenominator: BigInt(100),
      positions: [
        { id: '7f0af064-2433-470c-96ca-e07baefb909a', wallet: a.investorAddress, principalAtomic: a.principalUnits },
        { id: '6683f05c-2da4-4427-a253-f977dea82f83', wallet: b.investorAddress, principalAtomic: b.principalUnits },
      ],
    })
    expect(schedule.totalGrossAtomic).toBe('100000000')
    expect(schedule.totalNetAtomic).toBe('98700000')
    for (const [i, record] of [records.release0, records.release1].entries()) {
      const receipt = {
        envelopeXdr: xdr.TransactionEnvelope.fromXDR(record.envelope, 'base64'),
        events: { contractEventsXdr: [record.events.map(e => xdr.ContractEvent.fromXDR(e, 'base64'))], transactionEventsXdr: [] },
      }
      expect(TransactionBuilder.fromXDR(receipt.envelopeXdr, Networks.TESTNET).hash().toString('hex')).toBe(record.hash)
      const expected = { ...schedule.milestones[i], escrow, sac }
      expect(verifyRelease(receipt, Networks.TESTNET, expected)).toBe('transfer:2')
      for (const mismatch of [{ escrow: pool }, { sac: pool }, { milestoneIndex: 1 - i },
        { receiver: schedule.milestones[1 - i].receiver }, { netAtomic: '1' }]) {
        expect(() => verifyRelease(receipt, Networks.TESTNET, { ...expected, ...mismatch })).toThrow()
      }
    }
  })
})
