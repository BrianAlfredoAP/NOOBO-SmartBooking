const activeMutations = new Set()

export function setMutationLoading(id, loading) {
  if (loading) activeMutations.add(id)
  else activeMutations.delete(id)

  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('has-mutation-loading', activeMutations.size > 0)
  }
}
