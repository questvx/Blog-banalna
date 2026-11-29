import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockResponse } from '../test/helpers'
import {
  fetchAboutContent,
  fetchAdminAboutContent,
  saveAdminAboutContent,
} from './aboutContent'

const fetchMock = vi.fn()

describe('about content API', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  it('fetches public about content', async () => {
    const content = { content: 'O mnie.' }
    fetchMock.mockResolvedValueOnce(mockResponse(content))

    await expect(fetchAboutContent()).resolves.toEqual(content)
    expect(fetchMock).toHaveBeenCalledWith('/api/about')
  })

  it('fetches author about content with session credentials', async () => {
    const content = { content: 'O mnie.' }
    fetchMock.mockResolvedValueOnce(mockResponse(content))

    await expect(fetchAdminAboutContent()).resolves.toEqual(content)
    expect(fetchMock).toHaveBeenCalledWith('/api/admin/about', { credentials: 'include' })
  })

  it('saves about content using a CSRF-protected request', async () => {
    const content = 'Pierwszy akapit.\nDrugi akapit.'
    fetchMock
      .mockResolvedValueOnce(mockResponse({ token: 'csrf-token', headerName: 'X-CSRF-TOKEN' }))
      .mockResolvedValueOnce(mockResponse({ content }))

    await expect(saveAdminAboutContent(content)).resolves.toEqual({ content })
    expect(fetchMock.mock.calls[1][0]).toBe('/api/admin/about')
    expect(fetchMock.mock.calls[1][1]).toEqual(expect.objectContaining({
      method: 'PUT',
      credentials: 'include',
      body: JSON.stringify({ content }),
    }))
  })
})
