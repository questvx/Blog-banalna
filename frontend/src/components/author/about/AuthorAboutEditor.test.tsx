import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchAdminAboutContent, saveAdminAboutContent } from '../../../api/aboutContent'
import AuthorAboutEditor from './AuthorAboutEditor'

vi.mock('../../../api/aboutContent', () => ({
  fetchAdminAboutContent: vi.fn(),
  saveAdminAboutContent: vi.fn(),
}))

const mockedFetchContent = vi.mocked(fetchAdminAboutContent)
const mockedSaveContent = vi.mocked(saveAdminAboutContent)

describe('AuthorAboutEditor', () => {
  beforeEach(() => {
    mockedFetchContent.mockReset()
    mockedSaveContent.mockReset()
  })

  it('loads and saves the about page content', async () => {
    mockedFetchContent.mockResolvedValue({ content: 'Stara treść.' })
    mockedSaveContent.mockResolvedValue({ content: 'Nowa treść.\nDrugi akapit.' })

    render(<AuthorAboutEditor />)

    const textarea = await screen.findByLabelText('Treść strony O mnie')
    expect(textarea).toHaveValue('Stara treść.')
    fireEvent.change(textarea, { target: { value: 'Nowa treść.\nDrugi akapit.' } })
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz treść O mnie' }))

    expect(await screen.findByRole('status')).toHaveTextContent('Treść strony O mnie została zapisana.')
    expect(mockedSaveContent).toHaveBeenCalledWith('Nowa treść.\nDrugi akapit.')
    expect(textarea).toHaveValue('Nowa treść.\nDrugi akapit.')
  })
})
