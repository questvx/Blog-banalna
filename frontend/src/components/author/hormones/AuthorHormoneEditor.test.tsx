import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockResponse } from '../../../test/helpers'
import { toHormoneContent, hormoneMoods } from '../../teasers/hormone/hormoneMoods'
import AuthorHormoneEditor from './AuthorHormoneEditor'

const fetchMock = vi.fn()

describe('AuthorHormoneEditor', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  it('edits and saves the mood descriptions and full hormone text', async () => {
    const updatedMoods = toHormoneContent(hormoneMoods)
    updatedMoods[0].shortDescription = 'Nowy krótki opis.'
    updatedMoods[0].sections[0].paragraphs = ['Pierwszy akapit.', 'Drugi akapit.']
    fetchMock
      .mockResolvedValueOnce(mockResponse({ moods: [] }))
      .mockResolvedValueOnce(mockResponse({ token: 'csrf-token', headerName: 'X-CSRF-TOKEN' }))
      .mockResolvedValueOnce(mockResponse({ moods: updatedMoods }))

    render(<AuthorHormoneEditor />)

    const shortDescriptions = await screen.findAllByLabelText('Krótki opis')
    fireEvent.change(shortDescriptions[0], { target: { value: updatedMoods[0].shortDescription } })
    const fullTexts = screen.getAllByLabelText('Pełny tekst (Enter oddziela akapity)')
    fireEvent.change(fullTexts[0], { target: { value: 'Pierwszy akapit.\nDrugi akapit.' } })
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz treści hormonów' }))

    expect(await screen.findByRole('status')).toHaveTextContent('Treści hormonów zostały zapisane.')
    expect(fetchMock.mock.calls[2][0]).toBe('/api/admin/hormones')
    const requestBody = JSON.parse(String((fetchMock.mock.calls[2][1] as RequestInit).body))
    expect(requestBody.moods[0].shortDescription).toBe('Nowy krótki opis.')
    expect(requestBody.moods[0].sections[0].paragraphs).toEqual(['Pierwszy akapit.', 'Drugi akapit.'])
    expect(requestBody.moods[0]).not.toHaveProperty('image')
    expect(requestBody.moods[0]).not.toHaveProperty('date')
  })
})
