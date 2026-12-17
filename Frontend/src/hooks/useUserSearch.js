import { useEffect, useState } from 'react'
import { searchUsers } from '../api/users'

// A search box for people, used by the sidebar and the group screens.
// results is null while a search is still running.
export function useUserSearch() {
  const [search, setSearchText] = useState('')
  const [results, setResults] = useState(null)
  const isSearching = search.trim() !== ''

  // Search 300ms after the user stops typing, instead of on every key
  useEffect(() => {
    if (!isSearching) return
    let cancelled = false // ignore answers that arrive after the text changed again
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
    setResults(null) // hide the old results while the new search runs
  }

  return { search, setSearch, results, isSearching }
}
