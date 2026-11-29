import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockResponse } from '../test/helpers'
import {
  fetchAdminHormoneContent,
  fetchHormoneContent,
  saveAdminHormoneContent,
  type HormoneMoodContent,
} from './adminHormones'

const fetchMock = vi.fn()

describe('hormone content API', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  it('fetches public hormone content', async () => {
    const response = { moods: [] }
    fetchMock.mockResolvedValueOnce(mockResponse(response))

    await expect(fetchHormoneContent()).resolves.toEqual(response)
    expect(fetchMock).toHaveBeenCalledWith('/api/hormones')
  })

  it('fetches author hormone content with session credentials', async () => {
    const response = { moods: [] }
    fetchMock.mockResolvedValueOnce(mockResponse(response))

    await expect(fetchAdminHormoneContent()).resolves.toEqual(response)
    expect(fetchMock).toHaveBeenCalledWith('/api/admin/hormones', { credentials: 'include' })
  })

  it('saves hormone content using a CSRF-protected request', async () => {
    const moods: HormoneMoodContent[] = [{
      id: 'zlosnica',
      name: 'ZŁOŚNICA',
      shortDescription: 'Krótki opis.',
      sections: [{ paragraphs: ['Pełny opis.'] }],
    }]
    fetchMock
      .mockResolvedValueOnce(mockResponse({ token: 'csrf-token', headerName: 'X-CSRF-TOKEN' }))
      .mockResolvedValueOnce(mockResponse({ moods }))

    await expect(saveAdminHormoneContent(moods)).resolves.toEqual({ moods })
    expect(fetchMock.mock.calls[1][0]).toBe('/api/admin/hormones')
    expect(fetchMock.mock.calls[1][1]).toEqual(expect.objectContaining({
      method: 'PUT',
      credentials: 'include',
      body: JSON.stringify({ moods }),
    }))
  })
})
