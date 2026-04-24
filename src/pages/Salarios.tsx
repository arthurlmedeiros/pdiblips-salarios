import { useState } from "react";
import { useSalariosPesquisa, SalarioPesquisa } from "@salarios/hooks/useSalarios";
import { useAuth } from "@core/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import SalarioForm from "@salarios/components/salarios/SalarioForm";
import ImportDocumentDialog from "@salarios/components/salarios/ImportDocumentDialog";
import { Plus, Upload, Pencil, Trash2, Search } from "lucide-react";

const formatBRL = (v: number | null) =>
  v == null ? "—" : `R$ ${Number(v).toLocaleString("pt-BR")}`;

const TIPO_COLORS: Record<string, string> = {
  "Financeiro": "bg-blue-500/10 text-blue-700 border-blue-200",
  "Mkt & Vendas": "bg-orange-500/10 text-orange-700 border-orange-200",
  "TI": "bg-violet-500/10 text-violet-700 border-violet-200",
  "Operações": "bg-emerald-500/10 text-emerald-700 border-emerald-200",
  "FINZA": "bg-amber-500/10 text-amber-700 border-amber-200",
};

const NIVEL_COLORS: Record<string, string> = {
  "Diretor": "bg-primary/10 text-primary border-primary/20",
  "Head/Sênior": "bg-purple-500/10 text-purple-700 border-purple-200",
  "Gerente": "bg-muted text-muted-foreground border-border",
};

const TIPOS = ["Financeiro", "Mkt & Vendas", "TI", "Operações", "FINZA"];
const NIVEIS = ["Diretor", "Head/Sênior", "Gerente"];

const Salarios = () => {
  const { salarios, isLoading, insert, update, remove, insertMany } = useSalariosPesquisa();
  const { isAdmin } = useAuth();

  const [tipoFilter, setTipoFilter] = useState("all");
  const [nivelFilter, setNivelFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editing, setEditing] = useState<SalarioPesquisa | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const filtered = salarios.filter(s =>
    (tipoFilter === "all" || s.tipo === tipoFilter) &&
    (nivelFilter === "all" || s.nivel === nivelFilter) &&
    (search === "" ||
      s.cargo.toLowerCase().includes(search.toLowerCase()) ||
      (s.outros_nomes?.toLowerCase().includes(search.toLowerCase())) ||
      (s.fonte?.toLowerCase().includes(search.toLowerCase())))
  );

  const handleSubmit = async (data: Omit<SalarioPesquisa, "id" | "created_at">) => {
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

  const colSpan = isAdmin ? 8 : 7;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display font-bold text-2xl text-foreground">Pesquisas Salariais de Mercado</h1>
          <p className="text-muted-foreground text-sm mt-1">Pesquisa Blips/Finza 2026 — remuneração por percentil de mercado</p>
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

      {/* Filtros */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar cargo ou equivalente..."
            className="pl-9"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <Select value={tipoFilter} onValueChange={setTipoFilter}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Tipo" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os tipos</SelectItem>
            {TIPOS.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={nivelFilter} onValueChange={setNivelFilter}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Nível" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os níveis</SelectItem>
            {NIVEIS.map(n => <SelectItem key={n} value={n}>{n}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="min-w-[200px]">Cargo</TableHead>
              <TableHead className="min-w-[120px]">Tipo / Nível</TableHead>
              <TableHead className="text-right">Mínimo (P25°)</TableHead>
              <TableHead className="text-right">Médio (P50°)</TableHead>
              <TableHead className="text-right">Máximo (P75°)</TableHead>
              <TableHead>Bônus Típico</TableHead>
              <TableHead className="min-w-[180px]">Fonte</TableHead>
              {isAdmin && <TableHead className="w-20">Ações</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: colSpan }).map((_, j) => (
                    <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>
                  ))}
                </TableRow>
              ))
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={colSpan} className="text-center py-10 text-muted-foreground">
                  {salarios.length === 0
                    ? "Nenhuma pesquisa importada ainda. Use o botão \"Adicionar\" para começar."
                    : "Nenhum resultado para os filtros selecionados."}
                </TableCell>
              </TableRow>
            ) : (
              filtered.map(s => (
                <TableRow key={s.id}>
                  <TableCell>
                    <p className="font-medium text-sm">{s.cargo}</p>
                    {s.outros_nomes && (
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <p className="text-xs text-muted-foreground truncate max-w-[220px] cursor-default">
                              {s.outros_nomes}
                            </p>
                          </TooltipTrigger>
                          <TooltipContent side="bottom" className="max-w-xs text-xs">
                            {s.outros_nomes}
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      {s.tipo && (
                        <Badge variant="outline" className={`text-xs w-fit ${TIPO_COLORS[s.tipo] ?? ""}`}>
                          {s.tipo}
                        </Badge>
                      )}
                      {s.nivel && (
                        <Badge variant="outline" className={`text-xs w-fit ${NIVEL_COLORS[s.nivel] ?? ""}`}>
                          {s.nivel}
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{formatBRL(s.p25)}</TableCell>
                  <TableCell className="text-right tabular-nums font-medium">{formatBRL(s.p50)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatBRL(s.p75)}</TableCell>
                  <TableCell className="text-sm">{s.bonus_tipico ?? "—"}</TableCell>
                  <TableCell className="text-xs text-muted-foreground max-w-[200px] truncate">{s.fonte}</TableCell>
                  {isAdmin && (
                    <TableCell>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" onClick={() => { setEditing(s); setFormOpen(true); }}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => setDeleting(s.id)}>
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
        onOpenChange={v => { setFormOpen(v); if (!v) setEditing(null); }}
        onSubmit={handleSubmit}
        salario={editing}
      />
      <ImportDocumentDialog open={importOpen} onOpenChange={setImportOpen} onImport={insertMany} />

      <AlertDialog open={!!deleting} onOpenChange={v => { if (!v) setDeleting(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir registro</AlertDialogTitle>
            <AlertDialogDescription>Tem certeza que deseja excluir este registro? Esta ação não pode ser desfeita.</AlertDialogDescription>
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
