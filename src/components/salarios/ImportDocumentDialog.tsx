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
import type { SalarioPesquisa } from "@salarios/hooks/useSalarios";

type ImportItem = Omit<SalarioPesquisa, "id" | "created_at">;

interface ExtractedSalario extends ImportItem {
  selected: boolean;
}

interface ImportDocumentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImport: (items: ImportItem[]) => Promise<void>;
}

function formatBRL(value: number | null): string {
  if (value == null) return "—";
  return `R$ ${Number(value).toLocaleString("pt-BR", { minimumFractionDigits: 0 })}`;
}

const ImportDocumentDialog = ({ open, onOpenChange, onImport }: ImportDocumentDialogProps) => {
  const [fonte, setFonte] = useState("");
  const [ano, setAno] = useState<string>(String(new Date().getFullYear()));
  const [file, setFile] = useState<File | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [results, setResults] = useState<ExtractedSalario[]>([]);
  const [step, setStep] = useState<"upload" | "preview">("upload");

  const reset = () => {
    setFonte("");
    setAno(String(new Date().getFullYear()));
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
    let storagePath: string | null = null;

    try {
      // Buscar cargos únicos do organograma
      const { data: colabs } = await supabase.from("pdi_colaboradores").select("cargo");
      const cargos = [...new Set((colabs || []).map((c: { cargo: string | null }) => c.cargo).filter(Boolean))] as string[];

      if (cargos.length === 0) {
        toast.error("Nenhum cargo cadastrado no organograma");
        return;
      }

      // Upload do PDF para o Storage (evita limite de 6MB do body da Edge Function)
      const fileName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("salary-documents")
        .upload(fileName, file, { contentType: "application/pdf" });

      if (uploadError || !uploadData) {
        throw new Error("Erro ao fazer upload do arquivo. Verifique o tamanho e tente novamente.");
      }
      storagePath = uploadData.path;

      // Chamar Edge Function com caminho no Storage (não base64)
      const { data, error } = await supabase.functions.invoke("parse-document", {
        body: {
          mode: "salarios",
          storagePath,
          fonte: fonte.trim(),
          ano: ano ? Number(ano) : null,
          cargos,
        },
      });

      if (error) throw error;

      const anoNum = ano ? Number(ano) : null;
      const salarios: ExtractedSalario[] = (data?.salarios ?? []).map(
        (s: { cargo: string; p25: number | null; p50: number | null; p75: number | null; p90: number | null }) => ({
          cargo: s.cargo,
          fonte: fonte.trim(),
          ano: anoNum,
          p25: s.p25 ?? null,
          p50: s.p50 ?? null,
          p75: s.p75 ?? null,
          p90: s.p90 ?? null,
          selected: true,
        })
      );

      if (salarios.length === 0) {
        toast.info("Nenhum cargo correspondente encontrado no documento");
        return;
      }

      setResults(salarios);
      setStep("preview");
    } catch (err) {
      console.error(err);
      toast.error(err instanceof Error ? err.message : "Erro ao processar documento");
      if (storagePath) {
        await supabase.storage.from("salary-documents").remove([storagePath]).catch(() => {});
      }
    } finally {
      setExtracting(false);
    }
  };

  const handleImport = async () => {
    const selected = results.filter((r) => r.selected);
    if (selected.length === 0) return;
    setImporting(true);
    try {
      await onImport(selected.map(({ selected: _sel, ...item }) => item));
      handleClose(false);
    } finally {
      setImporting(false);
    }
  };

  const toggleItem = (idx: number) => {
    setResults((prev) => prev.map((r, i) => (i === idx ? { ...r, selected: !r.selected } : r)));
  };

  const toggleAll = () => {
    const allSelected = results.every((r) => r.selected);
    setResults((prev) => prev.map((r) => ({ ...r, selected: !allSelected })));
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Importar Pesquisa Salarial</DialogTitle>
        </DialogHeader>

        {step === "upload" && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="doc-fonte">Fonte</Label>
                <Input
                  id="doc-fonte"
                  placeholder="Ex: Robert Half 2025"
                  value={fonte}
                  onChange={(e) => setFonte(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="doc-ano">Ano</Label>
                <Input
                  id="doc-ano"
                  type="number"
                  placeholder={String(new Date().getFullYear())}
                  value={ano}
                  onChange={(e) => setAno(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="doc-file">Documento PDF</Label>
              <Input
                id="doc-file"
                type="file"
                accept=".pdf"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
              <p className="text-xs text-muted-foreground">
                Apenas PDFs com texto selecionável (não escaneados). Tamanho máximo: 50MB.
              </p>
            </div>
            {extracting && (
              <p className="text-sm text-muted-foreground flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Extraindo texto do PDF e consultando IA... isso pode levar até 30 segundos.
              </p>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => handleClose(false)}>Cancelar</Button>
              <Button onClick={handleExtract} disabled={!file || !fonte.trim() || extracting}>
                {extracting
                  ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Processando...</>
                  : <><Upload className="h-4 w-4 mr-2" />Extrair Dados</>}
              </Button>
            </DialogFooter>
          </div>
        )}

        {step === "preview" && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {results.length} cargo(s) encontrado(s). Selecione os que deseja importar.
            </p>
            <div className="max-h-72 overflow-auto border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10">
                      <Checkbox
                        checked={results.every((r) => r.selected)}
                        onCheckedChange={toggleAll}
                      />
                    </TableHead>
                    <TableHead>Cargo</TableHead>
                    <TableHead className="text-right">P25</TableHead>
                    <TableHead className="text-right">P50</TableHead>
                    <TableHead className="text-right">P75</TableHead>
                    <TableHead className="text-right">P90</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {results.map((r, i) => (
                    <TableRow key={i}>
                      <TableCell>
                        <Checkbox checked={r.selected} onCheckedChange={() => toggleItem(i)} />
                      </TableCell>
                      <TableCell className="font-medium">{r.cargo}</TableCell>
                      <TableCell className="text-right text-sm tabular-nums">{formatBRL(r.p25)}</TableCell>
                      <TableCell className="text-right text-sm tabular-nums">{formatBRL(r.p50)}</TableCell>
                      <TableCell className="text-right text-sm tabular-nums">{formatBRL(r.p75)}</TableCell>
                      <TableCell className="text-right text-sm tabular-nums">{formatBRL(r.p90)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setStep("upload")}>Voltar</Button>
              <Button
                onClick={handleImport}
                disabled={importing || results.filter((r) => r.selected).length === 0}
              >
                {importing
                  ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Importando...</>
                  : `Importar ${results.filter((r) => r.selected).length} cargo(s)`}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ImportDocumentDialog;
