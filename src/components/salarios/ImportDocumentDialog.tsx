import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@core/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, Upload } from "lucide-react";

interface ExtractedSalario {
  cargo: string;
  salario: number;
  selected: boolean;
}

interface ImportDocumentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImport: (items: { cargo: string; salario: number; fonte: string }[]) => Promise<void>;
}

const ImportDocumentDialog = ({ open, onOpenChange, onImport }: ImportDocumentDialogProps) => {
  const [fonte, setFonte] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [results, setResults] = useState<ExtractedSalario[]>([]);
  const [step, setStep] = useState<"upload" | "preview">("upload");

  const reset = () => {
    setFonte("");
    setFile(null);
    setResults([]);
    setStep("upload");
    setExtracting(false);
    setImporting(false);
  };

  const handleClose = (v: boolean) => {
    if (!v) reset();
    onOpenChange(v);
  };

  const handleExtract = async () => {
    if (!file || !fonte.trim()) return;
    setExtracting(true);
    try {
      // Read file as base64
      const buffer = await file.arrayBuffer();
      const base64 = btoa(String.fromCharCode(...new Uint8Array(buffer)));

      // Get unique cargos from colaboradores
      const { data: colabs } = await supabase.from("pdi_colaboradores").select("cargo");
      const cargos = [...new Set((colabs || []).map(c => c.cargo).filter(Boolean))] as string[];

      if (cargos.length === 0) {
        toast.error("Nenhum cargo cadastrado no organograma");
        return;
      }

      const { data, error } = await supabase.functions.invoke("parse-document", {
        body: { mode: "salarios", file: base64, fonte: fonte.trim(), cargos },
      });

      if (error) throw error;

      const salarios = (data?.salarios || []).map((s: { cargo: string; salario: number }) => ({
        ...s,
        selected: true,
      }));

      if (salarios.length === 0) {
        toast.info("Nenhum salário correspondente encontrado no documento");
        return;
      }

      setResults(salarios);
      setStep("preview");
    } catch (err) {
      console.error(err);
      toast.error("Erro ao processar documento");
    } finally {
      setExtracting(false);
    }
  };

  const handleImport = async () => {
    const selected = results.filter(r => r.selected);
    if (selected.length === 0) return;
    setImporting(true);
    try {
      await onImport(selected.map(s => ({ cargo: s.cargo, salario: s.salario, fonte: fonte.trim() })));
      handleClose(false);
    } finally {
      setImporting(false);
    }
  };

  const toggleItem = (idx: number) => {
    setResults(prev => prev.map((r, i) => (i === idx ? { ...r, selected: !r.selected } : r)));
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Importar Documento de Salários</DialogTitle>
        </DialogHeader>

        {step === "upload" && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="doc-fonte">Fonte</Label>
              <Input id="doc-fonte" placeholder="Ex: Pesquisa Robert Half 2025" value={fonte} onChange={e => setFonte(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="doc-file">Documento</Label>
              <Input id="doc-file" type="file" accept=".pdf,.txt,.csv,.doc,.docx" onChange={e => setFile(e.target.files?.[0] || null)} />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => handleClose(false)}>Cancelar</Button>
              <Button onClick={handleExtract} disabled={!file || !fonte.trim() || extracting}>
                {extracting ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Extraindo...</> : <><Upload className="h-4 w-4 mr-2" />Extrair Dados</>}
              </Button>
            </DialogFooter>
          </div>
        )}

        {step === "preview" && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">{results.length} salário(s) encontrado(s). Selecione os que deseja importar.</p>
            <div className="max-h-64 overflow-auto border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10"></TableHead>
                    <TableHead>Cargo</TableHead>
                    <TableHead>Salário</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {results.map((r, i) => (
                    <TableRow key={i}>
                      <TableCell>
                        <Checkbox checked={r.selected} onCheckedChange={() => toggleItem(i)} />
                      </TableCell>
                      <TableCell>{r.cargo}</TableCell>
                      <TableCell>R$ {Number(r.salario).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setStep("upload")}>Voltar</Button>
              <Button onClick={handleImport} disabled={importing || results.filter(r => r.selected).length === 0}>
                {importing ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Importando...</> : `Importar ${results.filter(r => r.selected).length} salário(s)`}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ImportDocumentDialog;
