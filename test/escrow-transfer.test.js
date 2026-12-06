import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import { Transaction } from '../index.js'

const escrow = {
  from: 'alice',
  to: 'bob',
  agent: 'charlie',
  escrow_id: 0x12345678,
  json_meta: '{"order":"wire-fixture"}',
  ratification_deadline: '2030-01-03T04:05:06',
  escrow_expiration: '2030-01-08T08:09:10'
}
const transfer = ['transfer', {
  from: 'alice', to: 'bob', amount: '0.001 STEEM', memo: 'wire-fixture'
}]

const cases = [
  {
    name: 'STEEM escrow transfer',
    operations: [['escrow_transfer', {
      ...escrow, sbd_amount: '0.000 SBD', steem_amount: '0.002 STEEM', fee: '0.001 STEEM'
    }]],
    rpcHex: '7b0055f806002555dd70011b05616c69636503626f6200000000000000000353424400000000020000000000000003535445454d00007856341207636861726c6965010000000000000003535445454d0000187b226f72646572223a22776972652d66697874757265227df2b4de70a685e5700000'
  },
  {
    name: 'SBD escrow transfer batched with an ordinary transfer',
    operations: [transfer, ['escrow_transfer', {
      ...escrow, sbd_amount: '0.003 SBD', steem_amount: '0.000 STEEM', fee: '0.004 SBD'
    }]],
    rpcHex: '7b0055f806002555dd70020205616c69636503626f62010000000000000003535445454d00000c776972652d666978747572651b05616c69636503626f6203000000000000000353424400000000000000000000000003535445454d00007856341207636861726c696504000000000000000353424400000000187b226f72646572223a22776972652d66697874757265227df2b4de70a685e5700000'
  },
  {
    name: 'ordinary transfer',
    operations: [transfer],
    rpcHex: '7b0055f806002555dd70010205616c69636503626f62010000000000000003535445454d00000c776972652d666978747572650000'
  }
]

for (const { name, operations, rpcHex } of cases) {
  test(name + ' matches the Steem mainnet signing digest', () => {
    const transaction = new Transaction({
      ref_block_num: 123,
      ref_block_prefix: 456789,
      expiration: '2030-01-02T03:04:05',
      operations,
      extensions: [],
      signatures: []
    })

    // condenser_api.get_transaction_hex encodes the empty signatures array as the final byte.
    const unsigned = Buffer.from(rpcHex.slice(0, -2), 'hex')
    const expectedDigest = createHash('sha256').update(Buffer.alloc(32)).update(unsigned).digest('hex')
    const expectedId = createHash('sha256').update(unsigned).digest('hex').slice(0, 40)
    const { digest, txId } = transaction.digest()

    assert.equal(Buffer.from(digest).toString('hex'), expectedDigest)
    assert.equal(txId, expectedId)
  })
}
