export async function callSirangu<T>(path: string, method = 'GET', data?: unknown): Promise<T> {
  const response = await fetch(`/api/sirangu/${path}`, {
    method, cache: 'no-store',
    ...(data === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }),
  })
  const result = await response.json().catch(() => null)
  if (!response.ok || !result) throw new Error(result?.error || 'Belum bisa terhubung. Silakan coba lagi.')
  return result as T
}

export type MenuCard = { id: string; name: string; price: number; description: string; image: string; drink: boolean; available: boolean; height: number; offset?: boolean }
export type OrderLineView = { menuId: string; name: string; price: number; quantity: number; note?: string; customPrice?: number }
export type OrderView = { id: string; number: string; time: string; stage: 'verify' | 'processing' | 'finished'; method: 'cash' | 'noncash'; lines: OrderLineView[]; reviewed: boolean }
