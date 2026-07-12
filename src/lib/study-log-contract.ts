export const studyLogAbi = [
  {
  type: 'function', name: 'getSessionCount', stateMutability: 'view',
  inputs: [{ name: 'student', type: 'address' }],
  outputs: [{ name: '', type: 'uint256' }],
},
{
  type: 'function', name: 'hasBadge', stateMutability: 'view',
  inputs: [{ name: 'student', type: 'address' }, { name: 'tokenId', type: 'uint256' }],
  outputs: [{ name: '', type: 'bool' }],
},
{
  type: 'event', name: 'SessionLogged',
  inputs: [
    { name: 'student',         type: 'address', indexed: true  },
    { name: 'contentHash',     type: 'bytes32', indexed: false },
    { name: 'durationMinutes', type: 'uint32',  indexed: false },
    { name: 'tasksCompleted',  type: 'uint16',  indexed: false },
    { name: 'tasksTotal',      type: 'uint16',  indexed: false },
    { name: 'streak',          type: 'uint16',  indexed: false },
    { name: 'timestamp',       type: 'uint256', indexed: false },
  ],
},
{
  type: 'event', name: 'BadgeMinted',
  inputs: [
    { name: 'student', type: 'address', indexed: true  },
    { name: 'tokenId', type: 'uint256', indexed: true  },
    { name: 'streak',  type: 'uint16',  indexed: false },
  ],
},
] as const

export const baseSepoliaContractAddress = process.env.NEXT_PUBLIC_SMART_CONTRACT_ADDRESS as `0x${string}` | undefined
