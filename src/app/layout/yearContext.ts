import { useOutletContext } from 'react-router-dom'

export type YearOutletContext = {
  selectedYear: number
}

export function useYearContext() {
  return useOutletContext<YearOutletContext>()
}
