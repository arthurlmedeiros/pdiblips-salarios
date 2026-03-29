import { useState } from "react";
import { useSalariosPesquisa, SalarioPesquisa } from "@salarios/hooks/useSalarios";
import { useAuth } from "@core/contexts/AuthContext";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import SalarioForm from "@salarios/components/salarios/SalarioForm";
import ImportDocumentDialog from "@salarios/components/salarios/ImportDocumentDialog";
import { Plus, Upload, Pencil, Trash2, Search } from "lucide-react";

type SubmitData = Omit<SalarioPesquisa, "id" | "created_at">;

function formatBRL(value: number | null): string {
  if (value == null) return "—";
  return `R$ ${Number(value).toLocaleString("pt-BR", { minimumFractionDigits: 0 })}`;
}

const Salarios = () => {
  const { salarios, isLoading, insert, update, remove, insertMany } = useSalariosPesquisa();
  const { isAdmin } = useAuth();

  const [search, setSearch] = useState("");
  const [fonteFilter, setFonteFilter] = useState<string>("todas");
  const [formOpen, setFormOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editing, setEditing] = useState<SalarioPesquisa | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const fontes = [...new Set(salarios.map((s) => s.fonte))].sort();

  const filtered = salarios.filter((s) => {
    const matchSearch =
      s.cargo.toLowerCase().includes(search.toLowerCase()) ||
      s.fonte.toLowerCase().includes(search.toLowerCase());
    const matchFonte = fonteFilter === "todas" || s.fonte === fonteFilter;
    return matchSearch && matchFonte;
  });

  const handleSubmit = async (data: SubmitData) => {
    if (editing) {
      await update({ id: editing.id, ...data });
    } else {
      await insert(data);
    }
    setEditing(null);
  };

  const handleDelete = async () => {
    if (deleting) {
      await remove(deleting);
      setDeleting(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-bold text-2xl text-foreground">Pesquisas Salariais de Mercado</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Remuneração de mercado por percentil para os cargos da empresa
          </p>
        </div>
        {isAdmin && (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setImportOpen(true)}>
              <Upload className="h-4 w-4 mr-2" />Importar Pesquisa
            </Button>
            <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
              <Plus className="h-4 w-4 mr-2" />Adicionar
            </Button>
          </div>
        )}
      </div>

      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por cargo ou fonte..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        {fontes.length > 0 && (
          <Select value={fonteFilter} onValueChange={setFonteFilter}>
            <SelectTrigger className="w-[220px]">
              <SelectValue placeholder="Filtrar por fonte" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todas">Todas as fontes</SelectItem>
              {fontes.map((f) => (
                <SelectItem key={f} value={f}>{f}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Cargo</TableHead>
              <TableHead className="text-right">P25</TableHead>
              <TableHead className="text-right">P50 (Mediana)</TableHead>
              <TableHead className="text-right">P75</TableHead>
              <TableHead className="text-right">P90</TableHead>
              <TableHead>Fonte</TableHead>
              <TableHead>Ano</TableHead>
              {isAdmin && <TableHead className="w-20">Ações</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: isAdmin ? 8 : 7 }).map((__, j) => (
                    <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>
                  ))}
                </TableRow>
              ))
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={isAdmin ? 8 : 7} className="text-center py-12 text-muted-foreground">
                  {salarios.length === 0
                    ? "Nenhuma pesquisa importada ainda. Use o botão \"Importar Pesquisa\" para começar."
                    : "Nenhum resultado encontrado para os filtros aplicados."}
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="font-medium">{s.cargo}</TableCell>
                  <TableCell className="text-right tabular-nums text-sm">{formatBRL(s.p25)}</TableCell>
                  <TableCell className="text-right tabular-nums text-sm font-medium">{formatBRL(s.p50)}</TableCell>
                  <TableCell className="text-right tabular-nums text-sm">{formatBRL(s.p75)}</TableCell>
                  <TableCell className="text-right tabular-nums text-sm">{formatBRL(s.p90)}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">{s.fonte}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">{s.ano ?? "—"}</TableCell>
                  {isAdmin && (
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => { setEditing(s); setFormOpen(true); }}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeleting(s.id)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <SalarioForm
        open={formOpen}
        onOpenChange={(v) => { setFormOpen(v); if (!v) setEditing(null); }}
        onSubmit={handleSubmit}
        salario={editing}
      />

      <ImportDocumentDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        onImport={insertMany}
      />

      <AlertDialog open={!!deleting} onOpenChange={(v) => { if (!v) setDeleting(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir registro</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir este registro de pesquisa salarial? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Salarios;
