import { useEffect, useState } from 'react'
import { searchUsers } from '../api/users'

export function useUserSearch() {
  const [search, setSearchText] = useState('')
  const [results, setResults] = useState(null)
  const isSearching = search.trim() !== ''

  useEffect(() => {
    if (!isSearching) return
    let cancelled = false
    const timer = setTimeout(() => {
      searchUsers(search)
        .then((users) => !cancelled && setResults(users))
        .catch(() => !cancelled && setResults([]))
    }, 300)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [search, isSearching])

  const setSearch = (text) => {
    setSearchText(text)
    setResults(null)
  }

  return { search, setSearch, results, isSearching }
}
