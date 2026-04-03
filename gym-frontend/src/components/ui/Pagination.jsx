import { ChevronLeft, ChevronRight } from 'lucide-react'

export default function Pagination({ currentPage, totalPages, onPageChange, totalItems, itemsPerPage }) {
  if (totalPages <= 1) return null

  const getPageNumbers = () => {
    const pages = []
    let start = Math.max(1, currentPage - 2)
    let end = Math.min(totalPages, start + 4)
    start = Math.max(1, end - 4)

    for (let i = start; i <= end; i++) {
      pages.push(i)
    }
    return pages
  }

  const pageNumbers = getPageNumbers()
  const showingFrom = (currentPage - 1) * itemsPerPage + 1
  const showingTo = Math.min(currentPage * itemsPerPage, totalItems)

  return (
    <div className="flex items-center justify-between mt-5 px-1">
      <p className="text-xs font-medium text-[#6B7280]">
        Showing <span className="font-bold text-[#000000]">{showingFrom}–{showingTo}</span> of{' '}
        <span className="font-bold text-[#000000]">{totalItems}</span>
      </p>

      <div className="flex items-center gap-1">
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all
            disabled:opacity-30 disabled:cursor-not-allowed
            text-[#6B7280] hover:bg-[#F8F9FA] hover:text-[#000000]"
        >
          <ChevronLeft size={14} /> Prev
        </button>

        {pageNumbers[0] > 1 && (
          <>
            <button
              onClick={() => onPageChange(1)}
              className="w-8 h-8 rounded-lg text-xs font-semibold text-[#6B7280] hover:bg-[#F8F9FA] transition-all"
            >
              1
            </button>
            {pageNumbers[0] > 2 && (
              <span className="text-[#9CA3AF] text-xs px-1">…</span>
            )}
          </>
        )}

        {pageNumbers.map(page => (
          <button
            key={page}
            onClick={() => onPageChange(page)}
            className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${
              page === currentPage
                ? 'bg-[#000000] text-white shadow-sm'
                : 'text-[#6B7280] hover:bg-[#F8F9FA]'
            }`}
          >
            {page}
          </button>
        ))}

        {pageNumbers[pageNumbers.length - 1] < totalPages && (
          <>
            {pageNumbers[pageNumbers.length - 1] < totalPages - 1 && (
              <span className="text-[#9CA3AF] text-xs px-1">…</span>
            )}
            <button
              onClick={() => onPageChange(totalPages)}
              className="w-8 h-8 rounded-lg text-xs font-semibold text-[#6B7280] hover:bg-[#F8F9FA] transition-all"
            >
              {totalPages}
            </button>
          </>
        )}

        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all
            disabled:opacity-30 disabled:cursor-not-allowed
            text-[#6B7280] hover:bg-[#F8F9FA] hover:text-[#000000]"
        >
          Next <ChevronRight size={14} />
        </button>
      </div>
    </div>
  )
}
