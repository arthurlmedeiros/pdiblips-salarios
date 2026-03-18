import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Salario } from "@salarios/hooks/useSalarios";

interface SalarioFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: { cargo: string; salario: number; fonte: string }) => Promise<void>;
  salario?: Salario | null;
}

const SalarioForm = ({ open, onOpenChange, onSubmit, salario }: SalarioFormProps) => {
  const [cargo, setCargo] = useState("");
  const [valor, setValor] = useState("");
  const [fonte, setFonte] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (salario) {
      setCargo(salario.cargo);
      setValor(String(salario.salario));
      setFonte(salario.fonte);
    } else {
      setCargo("");
      setValor("");
      setFonte("");
    }
  }, [salario, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cargo.trim() || !valor || !fonte.trim()) return;
    setLoading(true);
    try {
      await onSubmit({ cargo: cargo.trim(), salario: Number(valor), fonte: fonte.trim() });
      onOpenChange(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{salario ? "Editar Salário" : "Adicionar Salário"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="cargo">Cargo</Label>
            <Input id="cargo" value={cargo} onChange={e => setCargo(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="salario">Salário (R$)</Label>
            <Input id="salario" type="number" step="0.01" min="0" value={valor} onChange={e => setValor(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="fonte">Fonte</Label>
            <Input id="fonte" value={fonte} onChange={e => setFonte(e.target.value)} required />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={loading}>{loading ? "Salvando..." : "Salvar"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default SalarioForm;
