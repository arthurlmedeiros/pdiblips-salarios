import { useState } from "react";
import { useSalarios, Salario } from "@salarios/hooks/useSalarios";
import { useAuth } from "@core/contexts/AuthContext";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import SalarioForm from "@salarios/components/salarios/SalarioForm";
import ImportDocumentDialog from "@salarios/components/salarios/ImportDocumentDialog";
import { Plus, Upload, Pencil, Trash2, Search } from "lucide-react";

const Salarios = () => {
  const { salarios, isLoading, insert, update, remove, insertMany } = useSalarios();
  const { isAdmin, hasRole } = useAuth();
  const isCeo = hasRole("admin_ceo");
  const canEdit = isAdmin;

  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editing, setEditing] = useState<Salario | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const filtered = salarios.filter(s =>
    s.cargo.toLowerCase().includes(search.toLowerCase()) ||
    s.fonte.toLowerCase().includes(search.toLowerCase())
  );

  const handleSubmit = async (data: { cargo: string; salario: number; fonte: string }) => {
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
          <h1 className="font-display font-bold text-2xl text-foreground">Repositório de Salários</h1>
          <p className="text-muted-foreground text-sm mt-1">Pesquisas salariais e comparativos de mercado</p>
        </div>
        {canEdit && (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setImportOpen(true)}>
              <Upload className="h-4 w-4 mr-2" />Importar Documento
            </Button>
            <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
              <Plus className="h-4 w-4 mr-2" />Adicionar
            </Button>
          </div>
        )}
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Buscar por cargo ou fonte..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Cargo</TableHead>
              <TableHead>Salário</TableHead>
              <TableHead>Fonte</TableHead>
              <TableHead>Data</TableHead>
              {canEdit && <TableHead className="w-20">Ações</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={canEdit ? 5 : 4} className="text-center py-8 text-muted-foreground">Carregando...</TableCell></TableRow>
            ) : filtered.length === 0 ? (
              <TableRow><TableCell colSpan={canEdit ? 5 : 4} className="text-center py-8 text-muted-foreground">Nenhum salário encontrado</TableCell></TableRow>
            ) : (
              filtered.map(s => (
                <TableRow key={s.id}>
                  <TableCell className="font-medium">{s.cargo}</TableCell>
                  <TableCell>R$ {Number(s.salario).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</TableCell>
                  <TableCell>{s.fonte}</TableCell>
                  <TableCell>{new Date(s.created_at).toLocaleDateString("pt-BR")}</TableCell>
                  {canEdit && (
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

      <SalarioForm open={formOpen} onOpenChange={v => { setFormOpen(v); if (!v) setEditing(null); }} onSubmit={handleSubmit} salario={editing} />
      <ImportDocumentDialog open={importOpen} onOpenChange={setImportOpen} onImport={insertMany} />

      <AlertDialog open={!!deleting} onOpenChange={v => { if (!v) setDeleting(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir salário</AlertDialogTitle>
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
