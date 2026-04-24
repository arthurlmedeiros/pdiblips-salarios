import { useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { SalarioPesquisa } from "@salarios/hooks/useSalarios";

const TIPOS = ["Financeiro", "Mkt & Vendas", "TI", "Operações", "FINZA"] as const;
const NIVEIS = ["Diretor", "Head/Sênior", "Gerente"] as const;

const schema = z
  .object({
    cargo: z.string().min(1, "Cargo é obrigatório"),
    fonte: z.string().min(1, "Fonte é obrigatória"),
    ano: z.coerce.number().int().min(2000).max(2100).nullable(),
    tipo: z.string().nullable(),
    nivel: z.string().nullable(),
    p25: z.coerce.number().positive().nullable(),
    p50: z.coerce.number().positive().nullable(),
    p75: z.coerce.number().positive().nullable(),
    outros_nomes: z.string().nullable(),
    bonus_tipico: z.string().nullable(),
    mercado_referencia: z.string().nullable(),
  })
  .refine((d) => d.p25 !== null || d.p50 !== null || d.p75 !== null, {
    message: "Preencha ao menos um percentil",
    path: ["p25"],
  });

type FormValues = z.infer<typeof schema>;

interface SalarioFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: Omit<SalarioPesquisa, "id" | "created_at">) => Promise<void>;
  salario?: SalarioPesquisa | null;
}

const defaultValues: FormValues = {
  cargo: "", fonte: "", ano: new Date().getFullYear(),
  tipo: null, nivel: null,
  p25: null, p50: null, p75: null,
  outros_nomes: null, bonus_tipico: null, mercado_referencia: null,
};

const SalarioForm = ({ open, onOpenChange, onSubmit, salario }: SalarioFormProps) => {
  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues });

  useEffect(() => {
    if (open) {
      reset(
        salario
          ? {
              cargo: salario.cargo, fonte: salario.fonte, ano: salario.ano,
              tipo: salario.tipo, nivel: salario.nivel,
              p25: salario.p25, p50: salario.p50, p75: salario.p75,
              outros_nomes: salario.outros_nomes, bonus_tipico: salario.bonus_tipico,
              mercado_referencia: salario.mercado_referencia,
            }
          : defaultValues
      );
    }
  }, [open, salario, reset]);

  const onValid = async (values: FormValues) => {
    await onSubmit({
      cargo: values.cargo, fonte: values.fonte, ano: values.ano,
      tipo: values.tipo, nivel: values.nivel,
      p25: values.p25, p50: values.p50, p75: values.p75,
      outros_nomes: values.outros_nomes || null,
      bonus_tipico: values.bonus_tipico || null,
      mercado_referencia: values.mercado_referencia || null,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{salario ? "Editar Salário" : "Adicionar Salário"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onValid)} className="space-y-4">
          {/* Cargo */}
          <div className="space-y-2">
            <Label htmlFor="sf-cargo">Cargo</Label>
            <Input id="sf-cargo" {...register("cargo")} />
            {errors.cargo && <p className="text-xs text-destructive">{errors.cargo.message}</p>}
          </div>

          {/* Tipo + Nível */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Tipo</Label>
              <Controller
                control={control}
                name="tipo"
                render={({ field }) => (
                  <Select value={field.value ?? ""} onValueChange={(v) => field.onChange(v || null)}>
                    <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                    <SelectContent>
                      {TIPOS.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <div className="space-y-2">
              <Label>Nível</Label>
              <Controller
                control={control}
                name="nivel"
                render={({ field }) => (
                  <Select value={field.value ?? ""} onValueChange={(v) => field.onChange(v || null)}>
                    <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                    <SelectContent>
                      {NIVEIS.map((n) => <SelectItem key={n} value={n}>{n}</SelectItem>)}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>

          {/* Fonte + Ano */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="sf-fonte">Fonte</Label>
              <Input id="sf-fonte" placeholder="Ex: Robert Half 2026" {...register("fonte")} />
              {errors.fonte && <p className="text-xs text-destructive">{errors.fonte.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="sf-ano">Ano</Label>
              <Input id="sf-ano" type="number" {...register("ano")} />
            </div>
          </div>

          {/* Percentis */}
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-2">
              <Label htmlFor="sf-p25">Mínimo (P25°)</Label>
              <Input id="sf-p25" type="number" placeholder="Ex: 5000" {...register("p25")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sf-p50">Médio (P50°)</Label>
              <Input id="sf-p50" type="number" placeholder="Ex: 7000" {...register("p50")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sf-p75">Máximo (P75°)</Label>
              <Input id="sf-p75" type="number" placeholder="Ex: 9000" {...register("p75")} />
            </div>
          </div>
          {errors.p25?.message?.includes("percentil") && (
            <p className="text-xs text-destructive">{errors.p25.message}</p>
          )}

          {/* Outros nomes */}
          <div className="space-y-2">
            <Label htmlFor="sf-outros">Outros Nomes de Mercado</Label>
            <Textarea
              id="sf-outros"
              placeholder="Ex: CFO · Chief Financial Officer · VP de Finanças"
              rows={2}
              {...register("outros_nomes")}
            />
          </div>

          {/* Bônus + Mercado */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="sf-bonus">Bônus Típico</Label>
              <Input id="sf-bonus" placeholder="Ex: 30–60%" {...register("bonus_tipico")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sf-mercado">Mercado de Referência</Label>
              <Input id="sf-mercado" placeholder="Ex: Fintech / Scale-up" {...register("mercado_referencia")} />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Salvando..." : "Salvar"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default SalarioForm;
