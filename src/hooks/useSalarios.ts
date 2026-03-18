import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@core/integrations/supabase/client";
import { toast } from "sonner";

export interface Salario {
  id: string;
  cargo: string;
  salario: number;
  fonte: string;
  created_at: string;
}

export const useSalarios = () => {
  const queryClient = useQueryClient();

  const { data: salarios = [], isLoading } = useQuery({
    queryKey: ["pdi_salarios"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pdi_salarios")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Salario[];
    },
  });

  const insertMutation = useMutation({
    mutationFn: async (salario: { cargo: string; salario: number; fonte: string }) => {
      const { error } = await supabase.from("pdi_salarios").insert(salario);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pdi_salarios"] });
      toast.success("Salário adicionado");
    },
    onError: () => toast.error("Erro ao adicionar salário"),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...data }: { id: string; cargo: string; salario: number; fonte: string }) => {
      const { error } = await supabase.from("pdi_salarios").update(data).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pdi_salarios"] });
      toast.success("Salário atualizado");
    },
    onError: () => toast.error("Erro ao atualizar salário"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("pdi_salarios").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pdi_salarios"] });
      toast.success("Salário excluído");
    },
    onError: () => toast.error("Erro ao excluir salário"),
  });

  const insertMany = useMutation({
    mutationFn: async (items: { cargo: string; salario: number; fonte: string }[]) => {
      const { error } = await supabase.from("pdi_salarios").insert(items);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pdi_salarios"] });
      toast.success("Salários importados");
    },
    onError: () => toast.error("Erro ao importar salários"),
  });

  return {
    salarios,
    isLoading,
    insert: insertMutation.mutateAsync,
    update: updateMutation.mutateAsync,
    remove: deleteMutation.mutateAsync,
    insertMany: insertMany.mutateAsync,
    isInserting: insertMutation.isPending,
    isUpdating: updateMutation.isPending,
  };
};
