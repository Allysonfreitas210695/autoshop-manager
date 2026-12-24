import { Button } from "@/_components/ui/button";

type Props = {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
};

export function Pagination({ page, pageCount, onChange }: Props) {
  if (pageCount <= 1) return null;

  return (
    <nav aria-label="Paginação" className="flex items-center gap-2">
      <Button
        variant="outline"
        className="h-10"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        Anterior
      </Button>
      <span className="text-label-md text-on-surface-variant px-2 font-mono">
        {page} de {pageCount}
      </span>
      <Button
        variant="outline"
        className="h-10"
        disabled={page >= pageCount}
        onClick={() => onChange(page + 1)}
      >
        Próxima
      </Button>
    </nav>
  );
}
