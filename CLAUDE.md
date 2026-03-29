# Salários — PDI Blips

## Visão Geral

Módulo de pesquisas salariais de mercado. Exibe como o mercado remunera os cargos cadastrados no organograma da empresa, com base em pesquisas externas (ex: Robert Half). Organizado por percentil (P25/P50/P75/P90). Suporta importação via PDF e cadastro manual por percentil.

---

## Arquivos

| Arquivo | Descrição |
|---------|-----------|
| `src/pages/Salarios.tsx` | Página principal — tabela de pesquisas com filtro por fonte e colunas de percentil |
| `src/components/salarios/SalarioForm.tsx` | Formulário (Dialog) para criar/editar registro com campos P25/P50/P75/P90 |
| `src/components/salarios/ImportDocumentDialog.tsx` | Dialog para importação via PDF — upload para Storage, extração via Edge Function |
| `src/hooks/useSalarios.ts` | Hooks: `useSalarios` (tabela legada) e `useSalariosPesquisa` (nova tabela de percentis) |

---

## Contexto Técnico

### Tabelas Envolvidas

| Tabela | Descrição |
|--------|-----------|
| `pdi_salarios_pesquisa` | Pesquisas salariais — `cargo`, `fonte`, `ano`, `p25`, `p50`, `p75`, `p90` |
| `pdi_salarios` | Tabela legada (mantida para histórico, sem novas escritas via UI) |

### Controle de Acesso

- `admin_geral` — acesso total (leitura, criação, edição, exclusão)
- `admin_ceo` — somente leitura
- Outros roles não têm acesso à rota `/app/salarios`

### Fluxo de Importação via PDF

```
1. Browser → supabase.storage.upload(PDF) → bucket "salary-documents"
2. Browser → Edge Function "parse-document" { mode: "salarios", storagePath, fonte, ano, cargos }
3. Edge Function → baixa PDF do Storage → extrai texto com pdf-parse
4. Edge Function → divide em batches (~32k chars) → Promise.all → OpenAI gpt-4o-mini
5. OpenAI retorna { cargo, p25, p50, p75, p90 } por cargo
6. Edge Function → agrega resultados → deleta arquivo do Storage
7. Retorna { salarios: [{ cargo, p25, p50, p75, p90 }] }
8. Frontend exibe preview → usuário confirma → INSERT em pdi_salarios_pesquisa
```

### Edge Function

- Nome: `parse-document` (modo `"salarios"`)
- Bucket: `salary-documents` (privado, PDFs apenas, 50MB max)
- A `cargos` list vem dos colaboradores cadastrados em `pdi_colaboradores`

---

## Imports

```ts
// No modo delegado (via orquestrador pai)
import { useSalariosPesquisa, SalarioPesquisa } from '@salarios/hooks/useSalarios'
import SalarioForm from '@salarios/components/salarios/SalarioForm'
import ImportDocumentDialog from '@salarios/components/salarios/ImportDocumentDialog'

// No modo standalone, usar alias @/ apontando para src/
```

---

## Restrições

1. **Acesso restrito**: RLS garante no banco; UI deve ocultar para roles sem permissão
2. **Não alterar `pdi_salarios`**: tabela legada — não fazer novas escritas via UI
3. **Percentis opcionais**: ao menos um percentil é obrigatório no formulário manual; nulls exibidos como "—"
4. **Arquivo temporário**: PDF é deletado do Storage após processamento pela Edge Function

---

## Modo Standalone vs Delegado

**Standalone**: clonar para trabalhar no módulo isoladamente. Requer credenciais com role `admin_geral` ou `admin_ceo`. Em standalone, substituir imports `@salarios/*` e `@core/*` por `@/` apontando para `src/`.

**Delegado**: o orquestrador injeta identidade de sub-agente em runtime. Imports `@salarios/*` e `@core/*` resolvidos pelo Vite do repositório pai.
