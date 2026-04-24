import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@core/integrations/supabase/client";
import { toast } from "sonner";

export interface SalarioPesquisa {
  id: string;
  cargo: string;
  fonte: string;
  ano: number | null;
  p25: number | null;
  p50: number | null;
  p75: number | null;
  tipo: string | null;
  nivel: string | null;
  outros_nomes: string | null;
  bonus_tipico: string | null;
  mercado_referencia: string | null;
  created_at: string;
}

type SalarioPesquisaInsert = Omit<SalarioPesquisa, "id" | "created_at">;

export const useSalariosPesquisa = () => {
  const queryClient = useQueryClient();

  const { data: salarios = [], isLoading } = useQuery({
    queryKey: ["pdi_salarios_pesquisa"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pdi_salarios_pesquisa")
        .select("*")
        .order("cargo", { ascending: true });
      if (error) throw error;
      return data as SalarioPesquisa[];
    },
  });

  const insertMutation = useMutation({
    mutationFn: async (item: SalarioPesquisaInsert) => {
      const { error } = await supabase.from("pdi_salarios_pesquisa").insert(item);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pdi_salarios_pesquisa"] });
      toast.success("Registro adicionado");
    },
    onError: () => toast.error("Erro ao adicionar registro"),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...data }: SalarioPesquisaInsert & { id: string }) => {
      const { error } = await supabase.from("pdi_salarios_pesquisa").update(data).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pdi_salarios_pesquisa"] });
      toast.success("Registro atualizado");
    },
    onError: () => toast.error("Erro ao atualizar registro"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("pdi_salarios_pesquisa").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pdi_salarios_pesquisa"] });
      toast.success("Registro excluído");
    },
    onError: () => toast.error("Erro ao excluir registro"),
  });

  const insertManyMutation = useMutation({
    mutationFn: async (items: SalarioPesquisaInsert[]) => {
      const { error } = await supabase.from("pdi_salarios_pesquisa").insert(items);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pdi_salarios_pesquisa"] });
      toast.success("Pesquisa importada com sucesso");
    },
    onError: () => toast.error("Erro ao importar pesquisa"),
  });

  return {
    salarios,
    isLoading,
    insert: insertMutation.mutateAsync,
    update: updateMutation.mutateAsync,
    remove: deleteMutation.mutateAsync,
    insertMany: insertManyMutation.mutateAsync,
    isInserting: insertMutation.isPending,
    isUpdating: updateMutation.isPending,
  };
};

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
