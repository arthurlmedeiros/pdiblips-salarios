import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import type { SalarioPesquisa } from "@salarios/hooks/useSalarios";

const schema = z
  .object({
    cargo: z.string().min(2, "Cargo deve ter ao menos 2 caracteres"),
    fonte: z.string().min(2, "Fonte deve ter ao menos 2 caracteres"),
    ano: z.coerce.number().int().min(2000).max(2100).nullable().optional(),
    p25: z.coerce.number().positive("Valor deve ser positivo").nullable().optional(),
    p50: z.coerce.number().positive("Valor deve ser positivo").nullable().optional(),
    p75: z.coerce.number().positive("Valor deve ser positivo").nullable().optional(),
    p90: z.coerce.number().positive("Valor deve ser positivo").nullable().optional(),
  })
  .refine(
    (d) => d.p25 != null || d.p50 != null || d.p75 != null || d.p90 != null,
    { message: "Preencha ao menos um valor de percentil", path: ["p25"] }
  );

type FormData = z.infer<typeof schema>;

type SubmitData = Omit<SalarioPesquisa, "id" | "created_at">;

interface SalarioFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: SubmitData) => Promise<void>;
  salario?: SalarioPesquisa | null;
}

const SalarioForm = ({ open, onOpenChange, onSubmit, salario }: SalarioFormProps) => {
  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { cargo: "", fonte: "", ano: new Date().getFullYear(), p25: null, p50: null, p75: null, p90: null },
  });

  useEffect(() => {
    if (open) {
      form.reset(
        salario
          ? { cargo: salario.cargo, fonte: salario.fonte, ano: salario.ano, p25: salario.p25, p50: salario.p50, p75: salario.p75, p90: salario.p90 }
          : { cargo: "", fonte: "", ano: new Date().getFullYear(), p25: null, p50: null, p75: null, p90: null }
      );
    }
  }, [salario, open, form]);

  const handleSubmit = async (data: FormData) => {
    await onSubmit({
      cargo: data.cargo,
      fonte: data.fonte,
      ano: data.ano ?? null,
      p25: data.p25 ?? null,
      p50: data.p50 ?? null,
      p75: data.p75 ?? null,
      p90: data.p90 ?? null,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{salario ? "Editar Registro" : "Adicionar Registro de Mercado"}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="cargo"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Cargo</FormLabel>
                  <FormControl><Input placeholder="Ex: Desenvolvedor Sênior" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="fonte"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Fonte</FormLabel>
                    <FormControl><Input placeholder="Ex: Robert Half" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="ano"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Ano</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder={String(new Date().getFullYear())}
                        {...field}
                        value={field.value ?? ""}
                        onChange={(e) => field.onChange(e.target.value === "" ? null : e.target.value)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <p className="text-xs text-muted-foreground">Preencha ao menos um percentil (valores em R$)</p>
            <div className="grid grid-cols-2 gap-3">
              {(["p25", "p50", "p75", "p90"] as const).map((key) => (
                <FormField
                  key={key}
                  control={form.control}
                  name={key}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {key.toUpperCase()}{key === "p50" ? " (Mediana)" : ""}
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="0"
                          step="1"
                          placeholder="R$ —"
                          {...field}
                          value={field.value ?? ""}
                          onChange={(e) => field.onChange(e.target.value === "" ? null : e.target.value)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ))}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? "Salvando..." : "Salvar"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default SalarioForm;
