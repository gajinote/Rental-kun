// status_request テーブルの想定マッピング（schema.sql の CHECK 制約順）
export const REQUEST_STATUS: Record<number, { label: string; color: 'gray' | 'blue' | 'green' | 'yellow' | 'red' }> = {
  1: { label: '申請中',     color: 'blue'   },
  2: { label: '仮押さえ中', color: 'yellow' },
  3: { label: '承認済',     color: 'green'  },
  4: { label: '貸出中',     color: 'blue'   },
  5: { label: '返却済',     color: 'gray'   },
  6: { label: '却下',       color: 'red'    },
  7: { label: '取消',       color: 'gray'   },
}

// アクティブとみなすステータス ID
export const ACTIVE_STATUS_IDS = new Set([1, 2, 3, 4])

// status_equipment テーブルの想定マッピング
export const EQUIPMENT_STATUS: Record<number, { label: string; color: 'gray' | 'blue' | 'green' | 'yellow' | 'red' }> = {
  1: { label: '利用可',   color: 'green'  },
  2: { label: '貸出中',   color: 'blue'   },
  3: { label: '故障',     color: 'red'    },
  4: { label: '修理中',   color: 'yellow' },
  5: { label: '点検中',   color: 'yellow' },
  6: { label: '廃棄',     color: 'gray'   },
}
